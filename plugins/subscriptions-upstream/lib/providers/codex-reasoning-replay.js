// Local fix: retain provider-encrypted reasoning across successful Codex tool rounds.
// This is opaque provider state, never plaintext prompt instructions or credentials.
import { createHash } from 'node:crypto';

const KIND = 'codex-encrypted-reasoning';
const accountKey = id => createHash('sha256').update(String(id)).digest('hex');

function reasoningItem(item) {
    if (item?.type !== 'reasoning' || typeof item.encrypted_content !== 'string' || !item.encrypted_content
        || (item.status !== undefined && item.status !== 'completed')) return undefined;
    return {
        type: 'reasoning',
        ...(typeof item.id === 'string' ? { id: item.id } : {}),
        ...(Array.isArray(item.summary) ? { summary: item.summary.filter(part => part?.type === 'summary_text' && typeof part.text === 'string')
            .map(part => ({ type: 'summary_text', text: part.text })) } : {}),
        ...(item.status === 'completed' ? { status: 'completed' } : {}),
        encrypted_content: item.encrypted_content,
    };
}

function groupsFrom(output) {
    const groups = [];
    let pending = [];
    let current;
    for (const item of output) {
        const reason = reasoningItem(item);
        if (reason) pending.push(reason);
        if (item?.type !== 'function_call' || typeof item.call_id !== 'string' || !item.call_id) continue;
        if (pending.length) {
            current = { callIds: [], items: pending };
            groups.push(current);
            pending = [];
        }
        if (current) current.callIds.push(item.call_id);
    }
    return groups;
}

export function codexReplayInput(options, messages, system, accountId, translate) {
    const byCall = new Map();
    const ambiguous = new Set();
    for (const message of messages) {
        const source = message.source;
        const state = source?.replayState?.response;
        if (typeof accountId !== 'string' || !accountId || message.role !== 'assistant' || source?.provider !== options.provider || source?.model !== options.model
            || state?.kind !== KIND || state.version !== 1 || state.model !== options.model
            || state.accountKey !== accountKey(accountId) || !Array.isArray(state.groups)) continue;
        const calls = new Set(message.content.filter(block => block.type === 'tool-call').map(block => String(block.id)));
        for (const group of state.groups) {
            if (!Array.isArray(group?.callIds) || !Array.isArray(group.items) || !group.items.length) continue;
            const items = group.items.map(reasoningItem);
            if (items.some(item => item === undefined)) continue;
            // One shared array per parallel-call group: toResponsesInput deduplicates by identity.
            for (const id of group.callIds) {
                if (typeof id !== 'string' || !calls.has(id)) continue;
                if (byCall.has(id)) ambiguous.add(id);
                else byCall.set(id, items);
            }
        }
    }
    for (const id of ambiguous) byCall.delete(id);
    return translate(messages, system, id => byCall.get(id));
}

export async function* streamCodexReplay(stream, onActivity, translateStream, model, accountId) {
    const completedItems = new Map();
    let output;
    const capture = event => {
        if (event.type === 'response.output_item.done' && event.item) {
            const key = Number.isInteger(event.output_index) ? event.output_index : event.item.id;
            if (key !== undefined) completedItems.set(key, event.item);
        }
        if (event.type === 'response.completed' && Array.isArray(event.response?.output)) output = event.response.output;
        return event;
    };
    for await (const chunk of translateStream(stream, onActivity, capture)) {
        if (typeof accountId === 'string' && accountId && chunk.type === 'finish' && chunk.reason.kind === 'tool-calls') {
            const items = output ?? [...completedItems.entries()].sort(([a], [b]) => typeof a === 'number' && typeof b === 'number' ? a - b : 0).map(([, item]) => item);
            const groups = groupsFrom(items);
            if (groups.length) {
                yield { ...chunk, replayState: { response: { kind: KIND, version: 1, model, accountKey: accountKey(accountId), groups } } };
                continue;
            }
        }
        yield chunk;
    }
}
