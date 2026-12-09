import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { codexReplayInput, streamCodexReplay } from '../lib/providers/codex-reasoning-replay.js';
import { streamResponses, toResponsesInput } from '../lib/translate/responses.js';
import { streamAccountWithReplay } from '../lib/providers/replay.js';
import { CodexAdapter, codexRequestBody } from '../lib/providers/codex.js';

const options = { provider: 'codex', model: 'gpt-test', reasoningEffort: 'high', messages: [] };
const reason = { type: 'reasoning', id: 'rs_test', status: 'completed', summary: [{ type: 'summary_text', text: 'summary' }], encrypted_content: 'synthetic-encrypted-payload' };
const call = (id = 'c1') => ({ type: 'function_call', id: `fc_${id}`, call_id: id, name: 'read', arguments: '{}' });
function events(output = [reason, call()], terminalOutput = output) {
  return [...output.flatMap((item, output_index) => item.type === 'function_call' ? [
    { type: 'response.output_item.added', output_index, item },
    { type: 'response.output_item.done', output_index, item },
  ] : [{ type: 'response.output_item.done', output_index, item }]),
  { type: 'response.completed', response: { ...(terminalOutput === null ? {} : { output: terminalOutput }), usage: { input_tokens: 100, output_tokens: 20, input_tokens_details: { cached_tokens: 80 } } } }];
}
function stream(items) {
  return new ReadableStream({ start(controller) { for (const event of items) controller.enqueue(new TextEncoder().encode(`data: ${JSON.stringify(event)}\n\n`)); controller.close(); } });
}
async function capture(items = events(), account = 'account-a') {
  return Array.fromAsync(streamCodexReplay(stream(items), undefined, streamResponses, options.model, account));
}
function assistant(replayState, ids = ['c1']) {
  return { role: 'assistant', source: { kind: 'model', provider: options.provider, model: options.model, replayState }, content: ids.map(id => ({ type: 'tool-call', id, name: 'read', arguments: '{}' })) };
}
function input(message, overrides = {}, account = 'account-a') {
  return codexReplayInput({ ...options, ...overrides }, [message], undefined, account, toResponsesInput).input;
}

test('successful SSE stores opaque replay durably and next request reinserts it before call', async () => {
  const chunks = await capture();
  const finish = chunks.at(-1);
  assert.equal(finish.reason.kind, 'tool-calls');
  assert.ok(finish.replayState);
  const saved = JSON.parse(JSON.stringify(finish.replayState)); // process restart / persistence boundary
  const wire = input(assistant(saved));
  assert.deepEqual(wire.map(item => item.type), ['reasoning', 'function_call']);
  assert.equal(wire[0].encrypted_content, reason.encrypted_content);
  assert.equal(wire[0].status, 'completed');
  assert.equal(JSON.stringify(saved).includes('account-a'), false);
  assert.equal(chunks.find(c => c.type === 'usage').usage.cacheReadTokens, 80);
});
test('parallel tool calls share one reasoning item rather than duplicating payload', async () => {
  const chunks = await capture(events([reason, call(), call('c2')]));
  const wire = input(assistant(chunks.at(-1).replayState, ['c1', 'c2']));
  assert.deepEqual(wire.map(item => item.type), ['reasoning', 'function_call', 'function_call']);
});
test('multiple reasoning groups preserve placement', async () => {
  const second = { ...reason, id: 'rs_second', encrypted_content: 'second' };
  const chunks = await capture(events([reason, call(), second, call('c2')]));
  assert.deepEqual(input(assistant(chunks.at(-1).replayState, ['c1', 'c2'])).map(x => x.type), ['reasoning', 'function_call', 'reasoning', 'function_call']);
});
test('completed item fallback works if terminal output omitted; authoritative terminal wins', async () => {
  assert.ok((await capture(events([reason, call()], null))).at(-1).replayState);
  assert.equal((await capture(events([reason, call()], [call()]))).at(-1).replayState, undefined);
});
test('never replays across provider, model, or concrete account changes', async () => {
  const finish = (await capture()).at(-1);
  const message = assistant(finish.replayState);
  for (const overrides of [{ provider: 'other' }, { model: 'other' }]) assert.equal(input(message, overrides).some(x => x.type === 'reasoning'), false);
  assert.equal(input(message, {}, 'account-b').some(x => x.type === 'reasoning'), false);
});
test('plaintext, incomplete, malformed, missing and orphan state are ignored', async () => {
  for (const item of [{ ...reason, encrypted_content: undefined }, { ...reason, status: 'in_progress' }, { type: 'reasoning', summary: reason.summary }]) {
    assert.equal((await capture(events([item, call()]))).at(-1).replayState, undefined);
  }
  assert.equal(input(assistant(undefined)).some(x => x.type === 'reasoning'), false);
  const state = structuredClone((await capture()).at(-1).replayState);
  state.response.groups[0].items[0].encrypted_content = 42;
  assert.equal(input(assistant(state)).some(x => x.type === 'reasoning'), false);
  const valid = (await capture()).at(-1).replayState;
  assert.equal(input(assistant(valid, ['unrelated'])).some(x => x.type === 'reasoning'), false);
});
test('failed/truncated streams never publish replay', async () => {
  await assert.rejects(capture(events().slice(0, -1)), /ended before/);
  await assert.rejects(capture([{ type: 'response.failed', response: { error: { code: 'server_error', message: 'synthetic failure' } } }]), /synthetic failure/);
  const malformed = await capture([{ type: 'response.output_item.done', item: reason }, { type: 'response.completed', response: { output: [reason, call()] } }]);
  assert.equal(malformed.at(-1).reason.kind, 'error');
  assert.equal(malformed.at(-1).replayState, undefined);
});
test('account replay wrapper unwraps same route, strips switched account, preserves usage', async () => {
  const saved = (await capture()).at(-1);
  const rawAdapter = { async *streamAccount() { yield { type: 'usage', usage: { inputTokens: 1, outputTokens: 2 } }; yield saved; } };
  const wrapped = await Array.fromAsync(streamAccountWithReplay(rawAdapter, options, 'a'));
  const message = assistant(wrapped.at(-1).replayState);
  let received;
  const next = { async *streamAccount(opts) { received = opts; yield { type: 'finish', reason: { kind: 'stop' } }; } };
  await Array.fromAsync(streamAccountWithReplay(next, { ...options, messages: [message] }, 'a'));
  assert.equal(input(received.messages[0]).filter(x => x.type === 'reasoning').length, 1);
  await Array.fromAsync(streamAccountWithReplay(next, { ...options, messages: [message] }, 'b'));
  assert.equal(received.messages[0].source.replayState, undefined);
});
test('real Codex streamCore path emits replay and captures refreshed concrete account', async () => {
  const adapter = new CodexAdapter({ models: [], discovery: false, tokens: { session: async () => ({ accountId: 'account-a' }) }, streamIdleTimeoutMs: 1000 });
  adapter.request = async () => new Response(stream(events())); // no network or credentials
  const chunks = await Array.fromAsync(adapter.streamCore(options));
  assert.equal(input(assistant(chunks.at(-1).replayState))[0].type, 'reasoning');
});
test('actual bundled entry and modular adapter are both wired; High/speed/body unchanged', async () => {
  for (const path of ['../lib/index.js', '../lib/providers/codex.js']) {
    const text = await readFile(new URL(path, import.meta.url), 'utf8');
    assert.ok(text.includes('codexReplayInput(options, messages, options.system, session.accountId, toResponsesInput)'));
    assert.ok(text.includes('}, streamResponses, options.model, session.accountId)'));
  }
  const body = codexRequestBody(options, { input: [] }, false);
  assert.equal(body.reasoning.effort, 'high');
  assert.equal(body.service_tier, undefined);
  assert.equal(body.max_output_tokens, undefined);
});
