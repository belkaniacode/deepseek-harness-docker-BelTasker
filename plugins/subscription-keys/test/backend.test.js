import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, stat, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createController, fetchRoute, initialSettings, MAX_BODY_BYTES, nativeConfig, PROVIDERS, resolveSettingsPath, SettingsStore, USER_AGENT, validateSave } from '../core.js';
import { createNativeLifecycle, scopedNativeContext } from '../lifecycle.js';

const SECRET = 'sk-sp-unit-test-only-not-a-real-key';
const save = (provider = 'qwen', key = SECRET, models = ['user-model']) => ({ provider, key, region: 'intl', models });
function fixture(options = {}) {
  const values = new Map();
  const writes = [];
  const updates = [];
  let persisted = initialSettings();
  const credentials = {
    async resolve(ref) { return values.has(ref) ? { value: values.get(ref), source: 'file' } : undefined; },
    async describe(ref) { return { configured: values.has(ref), writable: true, masked: SECRET, secret: SECRET }; },
    async set(ref, key) { writes.push(['set', ref]); values.set(ref, key); },
    async unset(ref) { writes.push(['unset', ref]); values.delete(ref); },
  };
  const store = { async load() { return structuredClone(persisted); }, async write(next) { persisted = structuredClone(next); } };
  const lifecycle = { async start(raw) { updates.push(raw); }, async update(raw) { updates.push(raw); }, async stop() { updates.push('stop'); } };
  const controller = createController({ credentials, store, lifecycle, ...options });
  return { controller, credentials, store, lifecycle, values, writes, updates, persisted: () => persisted };
}

test('strict validation rejects arbitrary endpoints, providers, regions, key patterns and models without echo', () => {
  for (const payload of [
    { ...save(), baseURL: 'https://example.invalid' },
    { ...save(), provider: '__proto__' },
    { ...save(), region: 'file' },
    { ...save('glm'), region: 'cn' },
    save('qwen', 'ordinary-payg-key'),
    save('kimi', 'secret\nheader'),
    save('kimi', 'non-ascii-é'),
    save('kimi', 23),
    save('qwen', SECRET, [SECRET]),
    save('qwen', SECRET, []),
    save('qwen', SECRET, ['duplicate', 'duplicate']),
    save('qwen', SECRET, ['not a model']),
    save('qwen', SECRET, Array(33).fill('model')),
  ]) {
    assert.throws(() => validateSave(payload), error => !error.message.includes(SECRET));
  }
  assert.deepEqual(validateSave(save('kimi', '   ')).key, undefined);
  assert.equal(validateSave(save('glm', 'unknown-format-is-allowed')).key, 'unknown-format-is-allowed');
});

test('key-only Kimi and Z.ai connect registers models without manual settings', async () => {
  const f = fixture({ fetchImpl() { assert.fail('connect must not infer or probe'); } });
  await f.controller.initialize();
  for (const provider of ['kimi', 'glm']) {
    const result = await f.controller.call('save', { provider, key: 'synthetic-plan-key' });
    assert.equal(result.ok, true);
    assert.ok(result.value.providers[provider].models.length > 0);
    assert.equal(result.value.providers[provider].region, 'intl');
  }
  assert.deepEqual(f.updates.at(-1).providers['kimi-subscription'].models.map(model => model.id), ['kimi-for-coding', 'k3.1-pro', 'k3', 'k3-256k']);
  assert.deepEqual(f.updates.at(-1).providers['glm-coding'].models.map(model => model.id), ['glm-5.3', 'glm-5.3-flash']);
});

test('native config has fixed endpoints, conservative models, real attribution and credential refs only', () => {
  const settings = initialSettings();
  for (const id of Object.keys(PROVIDERS)) settings[id].models = ['user/model'];
  const config = nativeConfig(settings, new Set(Object.keys(PROVIDERS)));
  assert.deepEqual(Object.keys(config.providers), ['qwen-coding', 'kimi-subscription', 'glm-coding']);
  for (const [id, provider] of Object.entries(PROVIDERS)) {
    const raw = config.providers[provider.route];
    assert.equal(raw.apiKeyEnv, provider.ref);
    assert.equal(raw.baseURL, provider.endpoints.intl);
    assert.equal(raw.headers['User-Agent'], USER_AGENT);
    assert.equal(raw.models[0].contextWindow, 128000);
    assert.equal(raw.models[0].maxTokens, 8192);
    assert.equal(raw.apiKey, undefined);
  }
  assert.deepEqual(nativeConfig(settings, new Set()), { providers: {} });
});

test('save/blank retain/remove only dedicated refs, preserve other providers and never fetch', async () => {
  const f = fixture({ fetchImpl() { assert.fail('save must not make upstream calls'); } });
  await f.controller.initialize();
  assert.equal((await f.controller.call('save', save())).ok, true);
  assert.equal((await f.controller.call('save', save('kimi', 'unit-only-kimi-key'))).ok, true);
  const retained = await f.controller.call('save', save('qwen', ' ', ['updated-model']));
  assert.equal(retained.ok, true);
  assert.equal(f.writes.filter(([action, ref]) => action === 'set' && ref === PROVIDERS.qwen.ref).length, 1);
  assert.equal(f.values.get(PROVIDERS.qwen.ref), SECRET);
  assert.deepEqual(f.updates.at(-1).providers['qwen-coding'].models.map(model => model.id), ['updated-model']);
  assert.ok(!JSON.stringify(retained).includes(SECRET));
  assert.ok(!JSON.stringify(f.persisted()).includes(SECRET));
  assert.ok(!JSON.stringify(f.updates).includes(SECRET));
  const removed = await f.controller.call('remove', { provider: 'qwen' });
  assert.equal(removed.ok, true);
  assert.equal(f.values.has(PROVIDERS.qwen.ref), false);
  assert.equal(f.values.get(PROVIDERS.kimi.ref), 'unit-only-kimi-key');
  assert.equal(f.updates.at(-1).providers['qwen-coding'], undefined);
  assert.deepEqual(removed.value.providers.qwen.models, []);
  assert.equal(removed.value.providers.kimi.configured, true);
});

test('missing key, missing seam, read-only and dependency exceptions yield sanitized failures', async () => {
  const f = fixture();
  await f.controller.initialize();
  assert.equal((await f.controller.call('save', save('qwen', ''))).error.code, 'missing-key');
  f.credentials.describe = async () => ({ writable: false });
  assert.equal((await f.controller.call('save', save())).error.code, 'read-only');
  f.credentials.describe = async () => { throw new Error(SECRET); };
  assert.ok(!JSON.stringify(await f.controller.call('status', {})).includes(SECRET));
  const absent = fixture({ credentials: undefined });
  await absent.controller.initialize();
  assert.deepEqual(absent.updates[0], { providers: {} });
  assert.equal((await absent.controller.call('status', {})).error.code, 'credentials-unavailable');
});

test('storage/native failure rolls back credentials and routes without losing previous settings', async () => {
  const f = fixture();
  await f.controller.initialize();
  await f.controller.call('save', save());
  const previous = structuredClone(f.persisted());
  f.store.write = async () => { throw new Error(`write ${SECRET}`); };
  const result = await f.controller.call('save', save('qwen', 'sk-sp-replacement-not-real', ['changed']));
  assert.equal(result.ok, false);
  assert.ok(!JSON.stringify(result).includes(SECRET));
  assert.equal(f.values.get(PROVIDERS.qwen.ref), SECRET);
  assert.deepEqual(f.persisted(), previous);
  assert.equal(f.updates.at(-1).providers['qwen-coding'].models[0].id, 'user-model');
  f.lifecycle.update = async () => { throw new Error(SECRET); };
  assert.equal((await f.controller.call('remove', { provider: 'qwen' })).ok, false);
  assert.equal(f.values.get(PROVIDERS.qwen.ref), SECRET);
});

test('failed credential rollback fails closed', async () => {
  const f = fixture();
  await f.controller.initialize();
  f.store.write = async () => { throw new Error('disk failure'); };
  f.credentials.unset = async () => { throw new Error(SECRET); };
  assert.equal((await f.controller.call('save', save())).error.code, 'rollback-failed');
  assert.deepEqual(f.updates.at(-1), { providers: {} });
});

test('parallel saves serialize and preserve both provider settings', async () => {
  const f = fixture();
  await f.controller.initialize();
  const results = await Promise.all([f.controller.call('save', save()), f.controller.call('save', save('glm', 'test-glm'))]);
  assert.ok(results.every(result => result.ok));
  assert.deepEqual(f.persisted().qwen.models, ['user-model']);
  assert.deepEqual(f.persisted().glm.models, ['user-model']);
});

test('test performs GET models only; sanitizes statuses, rejects redirects and never reads body', async () => {
  for (const [httpStatus, code] of [[401, 'unauthorized'], [403, 'forbidden'], [429, 'rate-limited'], [302, 'redirect-refused'], [500, 'upstream-unavailable'], [404, null], [405, null], [501, null], [200, null]]) {
    let called = 0;
    let cancelled = 0;
    const f = fixture({ fetchImpl: async (url, options) => {
      called++;
      assert.equal(url, `${PROVIDERS.qwen.endpoints.intl}/models`);
      assert.equal(options.method, 'GET');
      assert.equal(options.redirect, 'manual');
      assert.equal(options.headers.Authorization, `Bearer ${SECRET}`);
      assert.equal(options.headers['User-Agent'], USER_AGENT);
      return { status: httpStatus, ok: httpStatus === 200, body: { async cancel() { cancelled++; } }, async json() { assert.fail('never read provider bodies'); }, async text() { assert.fail('never read provider bodies'); } };
    } });
    await f.controller.initialize();
    await f.controller.call('save', save());
    const result = await f.controller.call('test', { provider: 'qwen' });
    assert.equal(called, 1);
    assert.equal(cancelled, 1);
    assert.ok(!JSON.stringify(result).includes(SECRET));
    if (code) assert.equal(result.error.code, code);
    else {
      assert.equal(result.value.inferencePerformed, false);
      assert.equal(result.value.status, httpStatus === 200 ? 'reachable' : 'unverified');
      assert.match(result.value.message, /no inference was performed/);
    }
  }
});

test('network and timeout exceptions are sanitized', async () => {
  const f = fixture({ fetchImpl: async () => { throw new Error(SECRET); } });
  await f.controller.initialize();
  await f.controller.call('save', save());
  assert.ok(!JSON.stringify(await f.controller.call('test', { provider: 'qwen' })).includes(SECRET));
  const timeout = fixture({ timeoutMs: 1, fetchImpl: async (url, options) => {
    await new Promise(resolve => setTimeout(resolve, 10));
    throw options.signal.reason;
  } });
  await timeout.controller.initialize();
  await timeout.controller.call('save', save());
  assert.equal((await timeout.controller.call('test', { provider: 'qwen' })).error.code, 'timeout');
});

function request(method, payload, extra = {}) {
  return new Request(`http://localhost/api/${method}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ type: 'client-request', rpcId: '00000000-0000-0000-0000-000000000001', method, payload, ...extra }) });
}

test('RPC existing wrapper result, strict method and 16KiB streaming bound with no secret reflection', async () => {
  const f = fixture();
  await f.controller.initialize();
  const route = fetchRoute('save', f.controller);
  assert.equal(route.path, '/api/subscriptions-keys.save');
  assert.equal(route.requestBody, 'streaming');
  const response = await route.fetch(request('subscriptions-keys.save', save()));
  assert.equal(response.headers.get('cache-control'), 'no-store');
  const body = await response.json();
  assert.equal(body.type, 'server-response');
  assert.equal(body.rpcId, '00000000-0000-0000-0000-000000000001');
  assert.equal(body.result.ok, true);
  assert.ok(!JSON.stringify(body).includes(SECRET));
  const wrong = await (await route.fetch(request('wrong-method', save()))).json();
  assert.equal(wrong.result.error.code, 'bad-request');
  const injected = await (await route.fetch(request('subscriptions-keys.save', save(), { rpcId: SECRET }))).json();
  assert.equal(injected.rpcId, 'invalid-request');
  assert.ok(!JSON.stringify(injected).includes(SECRET));
  for (const headers of [{ 'content-type': 'application/json' }, { 'content-type': 'application/json', 'content-length': String(MAX_BODY_BYTES + 1) }]) {
    const oversized = new Request('http://localhost/', { method: 'POST', headers, body: JSON.stringify({ key: SECRET, padding: 'x'.repeat(MAX_BODY_BYTES) }) });
    assert.equal((await (await route.fetch(oversized)).json()).result.error.code, 'request-too-large');
  }
});

test('settings store atomically writes only allowlisted nonsecret fields with mode 0600', async () => {
  const home = await mkdtemp(join(tmpdir(), 'subscription-keys-unit-'));
  try {
    const file = resolveSettingsPath({ get() { return undefined; } }, { DSH_HOME: home });
    const store = new SettingsStore(file);
    assert.deepEqual(await store.load(), initialSettings());
    const settings = initialSettings();
    settings.qwen.models = ['user-model'];
    await store.write(settings);
    assert.equal((await stat(file)).mode & 0o777, 0o600);
    assert.deepEqual(await store.load(), settings);
    assert.ok(!(await readFile(file, 'utf8')).includes(SECRET));
    await assert.rejects(() => store.write({ ...settings, qwen: { ...settings.qwen, key: SECRET } }));
    assert.deepEqual(await store.load(), settings);
    await writeFile(file, '{invalid');
    await assert.rejects(() => store.load(), error => error.code === 'storage-unavailable' && !error.message.includes(home));
    assert.throws(() => resolveSettingsPath({ get() {} }, { DSH_HOME: 'relative' }));
  } finally { await rm(home, { recursive: true, force: true }); }
});

test('mocked native lifecycle uses Config, inject, distinct identity, fiber update and conflict guard', async () => {
  const calls = [];
  let occupied = [];
  const native = { Config: {}, inject: ['llm'], apply() {} };
  const fiber = { async update(...args) { calls.push(['update', ...args]); }, async dispose() { calls.push(['dispose']); } };
  const ctx = {
    llm: { listProviders() { return occupied; }, listConfigurableProviders() { return []; } },
    plugin(plugin, raw) {
      calls.push(['plugin', plugin, raw]);
      return Object.assign(Promise.resolve(fiber), fiber);
    },
  };
  const lifecycle = createNativeLifecycle(ctx, native);
  await lifecycle.start({ providers: {} });
  assert.equal(calls[0][1].Config, native.Config);
  assert.equal(calls[0][1].inject, native.inject);
  assert.notEqual(calls[0][1].apply, native.apply);
  occupied = [{ id: 'qwen-coding' }];
  await assert.rejects(() => lifecycle.update({ providers: { 'qwen-coding': {} } }), error => error.code === 'route-conflict');
  occupied = [];
  await lifecycle.update({ providers: { 'qwen-coding': {} } });
  assert.deepEqual(calls.at(-1), ['update', { providers: { 'qwen-coding': {} } }, true]);
  occupied = [{ id: 'qwen-coding' }];
  await lifecycle.update({ providers: { 'qwen-coding': {} } });
  await lifecycle.stop();
  assert.deepEqual(calls.at(-1), ['dispose']);
});

test('scoped native lifecycle excludes unrelated catalog, OAuth, settings, discovery and credential records', async () => {
  const directories = [];
  const logs = [];
  let registered;
  const ctx = {
    llm: {
      registerConfigurableProviders(entries) { directories.push(entries); return { replace(next) { directories.push(next); } }; },
      registerAdapter(routes, adapter) { registered = adapter; return () => {}; },
    },
    logger: Object.fromEntries(['debug', 'info', 'warn', 'error'].map(level => [level, message => logs.push(message)])),
    get(key) { if (key === 'credentials') return { async resolve() { return { value: SECRET }; } }; },
    extend(meta) { return Object.assign(Object.create(this), meta); },
    inject() { assert.fail('optional native surfaces must not be registered'); },
  };
  const scoped = scopedNativeContext(ctx);
  scoped.inject(['authorization'], () => {});
  scoped.inject(['settings'], () => {});
  scoped.llm.registerModelDiscovery('llm-pi-ai', () => assert.fail('no generic discovery'));
  const handle = scoped.llm.registerConfigurableProviders([{ provider: 'openai' }, { provider: 'qwen-coding' }]);
  assert.deepEqual(directories[0], [{ provider: 'qwen-coding' }]);
  handle.replace([{ provider: 'kimi-subscription' }]);
  assert.deepEqual(directories[1], [{ provider: 'kimi-subscription' }]);
  assert.equal(await scoped.get('credentials').resolve('OPENAI_API_KEY'), undefined);
  const qwenScope = scopedNativeContext(ctx, () => new Set(['qwen-subscription']), async () => 'synthetic-access');
  assert.deepEqual(await qwenScope.get('credentials').resolve('DSH_SUBSCRIPTION_QWEN_ACCESS'), { value: 'synthetic-access', source: 'file' });
  assert.equal(await qwenScope.get('credentials').resolve('DSH_SUBSCRIPTION_QWEN_REFRESH'), undefined);
  assert.equal(await scoped.get('credentials').readRecord('llm-pi-ai/openai'), undefined);
  assert.deepEqual(await scoped.get('credentials').listRecords(), []);
  scoped.logger.error(SECRET);
  assert.ok(!JSON.stringify(logs).includes(SECRET));
  scoped.llm.registerAdapter(['qwen-coding'], {
    async *stream() { yield { type: 'finish', reason: { kind: 'error', failure: { code: 'AUTH', message: SECRET, raw: SECRET } } }; },
    async prepareCall() { return { model: { id: 'user-model' }, stream: () => { throw new Error(SECRET); } }; },
  });
  const chunks = [];
  for await (const chunk of registered.stream({})) chunks.push(chunk);
  assert.equal(chunks[0].reason.failure.code, 'AUTH');
  assert.ok(!JSON.stringify(chunks).includes(SECRET));
  const prepared = await registered.prepareCall();
  await assert.rejects(async () => { for await (const chunk of prepared.stream({})) void chunk; }, error => !error.message.includes(SECRET));
});

test('native shipped kimi-subscription catalog is excluded until explicitly configured', () => {
  const directories = [];
  let configured = new Set();
  const ctx = {
    llm: { registerConfigurableProviders(entries) { directories.push(entries); return { replace(next) { directories.push(next); } }; } },
    extend(meta) { return Object.assign(Object.create(this), meta); },
  };
  const scoped = scopedNativeContext(ctx, () => configured);
  const handle = scoped.llm.registerConfigurableProviders([{ provider: 'kimi-subscription' }, { provider: 'openai' }]);
  assert.deepEqual(directories, []);
  configured = new Set(['qwen-coding']);
  handle.replace([{ provider: 'kimi-subscription' }, { provider: 'qwen-coding' }]);
  assert.deepEqual(directories[0], [{ provider: 'qwen-coding' }]);
  configured.clear();
  handle.replace([{ provider: 'kimi-subscription' }]);
  assert.deepEqual(directories[1], []);
});
