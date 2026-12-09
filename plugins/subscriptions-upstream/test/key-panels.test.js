import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const panelSource = await readFile(new URL('../lib/client/SubscriptionKeyPanel.js', import.meta.url), 'utf8');
const sectionSource = await readFile(new URL('../lib/client/SubscriptionsSection.js', import.meta.url), 'utf8');
const element = (type, props, ...children) => ({ type, props: { ...props, ...(children.length ? { children } : {}) } });

// Execute the shipped JS with dependency-free hooks, elements and controllable timers.
// Browser layout remains a separate visual check.
function hooks() {
    const slots = [];
    let index = 0;
    let effects = [];
    const cleanups = [];
    return {
        start() { index = 0; },
        useState(initial) {
            const slot = index++;
            if (!(slot in slots)) slots[slot] = initial;
            return [slots[slot], value => { slots[slot] = typeof value === 'function' ? value(slots[slot]) : value; }];
        },
        useRef(initial) {
            const slot = index++;
            if (!(slot in slots)) slots[slot] = { current: initial };
            return slots[slot];
        },
        useEffect(effect, deps) {
            const slot = index++;
            if (!slots[slot] || deps.some((dep, i) => dep !== slots[slot][i])) {
                slots[slot] = deps;
                effects.push(() => { cleanups[slot]?.(); cleanups[slot] = effect(); });
            }
        },
        commit() { const pending = effects; effects = []; pending.forEach(effect => effect()); },
        unmount() { cleanups.forEach(cleanup => cleanup?.()); },
        snapshot() { return JSON.stringify(slots); },
    };
}
function loadPanel(state = hooks()) {
    let nextTimer = 0;
    const timers = new Map();
    const opened = [];
    const context = vm.createContext({ h: element, useState: state.useState, useRef: state.useRef, useEffect: state.useEffect,
        URL, window: { open: (...args) => { opened.push(args); return null; } },
        setTimeout: (callback, delay) => { const id = ++nextTimer; timers.set(id, { callback, delay }); return id; },
        clearTimeout: id => timers.delete(id),
    });
    const source = panelSource.replace(/^import .*;\n/gm, '').replace(/^export /gm, '');
    return { state, timers, opened, ...vm.runInContext(`${source}\n;({ SubscriptionKeyPanel, KEY_SUBSCRIPTION_PROVIDERS, callSubscriptionKeys, callSubscriptionQwen })`, context) };
}
function nodes(tree) {
    if (!tree || typeof tree !== 'object') return [];
    if (Array.isArray(tree)) return tree.flatMap(nodes);
    return [tree, ...nodes(tree.props?.children)];
}
function find(tree, type, predicate = () => true) { return nodes(tree).find(node => node.type === type && predicate(node.props)); }
function button(tree, label) { return find(tree, 'button', props => props.children.includes(label)); }
function text(tree) {
    if (Array.isArray(tree)) return tree.map(text).join(' ');
    if (tree && typeof tree === 'object') return text(tree.props?.children);
    return typeof tree === 'string' ? tree : '';
}
function plain(value) { return JSON.parse(JSON.stringify(value)); }
const tick = () => new Promise(resolve => setImmediate(resolve));
function status(provider, overrides = {}) {
    return { providers: { [provider]: { configured: false, writable: true, ...overrides } } };
}
function qwenStatus(overrides = {}) {
    return { configured: false, writable: true, state: 'idle', models: [], ...overrides };
}
async function mount(provider = 'kimi', overrides = {}, responder) {
    const mod = loadPanel();
    const calls = [];
    let view = provider === 'qwen' ? qwenStatus(overrides) : status(provider, overrides);
    const rpc = { async call(channel, endpoint, payload) {
        calls.push({ channel, endpoint, payload });
        if (responder) return responder(endpoint, payload);
        if (endpoint.endsWith('.save')) view = status(provider, { ...overrides, configured: true });
        if (endpoint.endsWith('.remove')) view = provider === 'qwen' ? qwenStatus() : status(provider);
        return { ok: true, value: view };
    } };
    const input = { value: '' };
    function render() {
        mod.state.start();
        const child = mod.SubscriptionKeyPanel({ rpc, provider });
        const tree = child.type(child.props);
        const password = find(tree, 'input', props => props.type === 'password');
        if (password) password.props.ref.current = input;
        return tree;
    }
    async function fireTimer() {
        assert.equal(mod.timers.size, 1);
        const [id, timer] = mod.timers.entries().next().value;
        mod.timers.delete(id);
        timer.callback();
        await tick();
    }
    render(); mod.state.commit(); await tick();
    return { ...mod, rpc, calls, input, render, fireTimer, tree: render() };
}
function enterKey(panel, value) {
    panel.input.value = value;
    find(panel.render(), 'input', props => props.type === 'password').props.onChange({ target: panel.input });
}

const pendingFlow = { ...qwenStatus({ state: 'pending' }), verificationUrl: 'https://auth.qwen.ai/authorize?user_code=TEST-CODE', userCode: 'TEST-CODE', expiresAt: 9999999999999, interval: 3 };

test('provider IDs/order stay fixed; Kimi and Z.ai link to official key consoles', () => {
    const mod = loadPanel();
    assert.deepEqual(plain(mod.KEY_SUBSCRIPTION_PROVIDERS), [
        { id: 'qwen', name: 'Qwen' },
        { id: 'kimi', name: 'Kimi', console: 'https://www.kimi.com/code/console' },
        { id: 'glm', name: 'Z.ai (GLM)', console: 'https://z.ai/manage-apikey/apikey-list' },
    ]);
    const registry = sectionSource.match(/const PROVIDERS = \[([\s\S]*?)\];/)[1];
    assert.deepEqual([...registry.matchAll(/id: '([^']+)'/g)].map(match => match[1]), ['codex', 'claude', 'grok', 'copilot', 'antigravity']);
});

test('actual Section uses the same added provider panels in embedded and modal layouts, preserving existing OAuth tabs', () => {
    const mod = loadPanel();
    for (const embedded of [false, true]) {
        const state = hooks();
        const jsx = (type, props) => element(type, props);
        const environment = { _jsx: jsx, _jsxs: jsx, _Fragment: 'fragment', ...mod,
            useState: state.useState, useRef: state.useRef, useEffect() {}, useLayoutEffect() {}, useCallback: fn => fn, useId: () => 'tabs',
            useQuotaDisplayMode() {}, useQuotaClock() {}, en: new Proxy({}, { get: (_, key) => key }),
            SubscriptionTabs: 'SubscriptionTabs', UsageBadgeDisplaySetting: 'UsageBadgeDisplaySetting', ProviderAccountManager: 'ProviderAccountManager', ProviderActionIcon: 'ProviderActionIcon', providerSettingsCss: '',
        };
        const source = sectionSource.replace(/^import .*;\n/gm, '').replace(/^export \{.*\} from .*;\n/gm, '').replace(/^export /gm, '');
        const Section = vm.runInNewContext(`${source}\n;SubscriptionsSection`, environment);
        const render = () => { state.start(); return Section({ rpc: {}, embedded }); };
        let tree = render();
        const tabs = find(tree, 'SubscriptionTabs');
        assert.equal(tabs.props.tabs.length, 8);
        assert.deepEqual(plain(tabs.props.tabs.slice(-3).map(tab => tab.id)), ['qwen', 'kimi', 'glm']);
        assert.equal(nodes(tree).filter(node => node.props?.role === 'tabpanel').length, 8);
        for (const provider of ['qwen', 'kimi', 'glm']) {
            tabs.props.onSelect(provider);
            tree = render();
            const active = nodes(tree).filter(node => node.props?.role === 'tabpanel' && !node.props.hidden);
            assert.equal(active.length, 1);
            assert.equal(active[0].props['data-subscription-provider'], provider);
            assert.equal(active[0].props.children.type, mod.SubscriptionKeyPanel);
            assert.equal(active[0].props.children.props.provider, provider);
        }
        tabs.props.onSelect('codex');
        assert.equal(nodes(render()).filter(node => node.type === mod.SubscriptionKeyPanel).length, 0);
    }
});

test('RPC wrappers keep /api RemoteResult envelopes and sanitize transport exceptions', async () => {
    const { callSubscriptionKeys, callSubscriptionQwen } = loadPanel();
    const calls = [];
    const rpc = { async call(...args) { calls.push(args); return { ok: true, value: { providers: {} } }; } };
    assert.deepEqual(plain(await callSubscriptionKeys(rpc, 'status', {})), { providers: {} });
    await callSubscriptionQwen(rpc, 'status');
    assert.deepEqual(plain(calls), [['/api', 'subscriptions-keys.status', {}], ['/api', 'subscriptions-qwen.status', {}]]);
    for (const call of [callSubscriptionKeys, callSubscriptionQwen]) {
        await assert.rejects(call({ call() { throw new Error('secret-in-transport'); } }, 'save', {}), error => !error.message.includes('secret-in-transport'));
        await assert.rejects(call({ async call() { return { ok: false, error: { message: 'Public error' } }; } }, 'save', {}), /Public error/);
        await assert.rejects(call({ async call() { return { ok: false, error: { message: { secret: 'never-render' } } }; } }, 'save', {}), error => !error.message.includes('never-render'));
    }
});

for (const provider of ['kimi', 'glm']) {
    test(`${provider}: compact password + Connect UI, no acknowledgement/regions/models/warnings`, async () => {
        const panel = await mount(provider);
        const tree = panel.render();
        assert.equal(find(tree, 'h3').props.children[0], provider === 'kimi' ? 'Kimi' : 'Z.ai (GLM)');
        assert.match(text(tree), /Не подключено/);
        assert.equal(nodes(tree).filter(node => node.type === 'input').length, 1);
        assert.equal(find(tree, 'label').props.children[0], 'Ключ подписки');
        const password = find(tree, 'input', props => props.type === 'password');
        assert.equal(password.props.autoComplete, 'off');
        assert.equal('value' in password.props, false);
        assert.equal(button(tree, 'Подключить').props.disabled, true);
        assert.equal(button(tree, 'Отключить'), undefined);
        assert.equal(nodes(tree).some(node => ['textarea', 'select', 'option'].includes(node.type) || ['note', 'alert'].includes(node.props?.role)), false);
        assert.doesNotMatch(text(tree), /Coding Plan|API|Регион|Модел|Подтверждаю|Endpoint|Маршрут|списан/);
        assert.equal(nodes(tree).filter(node => node.type === 'button').length, 1);
        const link = find(tree, 'a');
        assert.equal(link.props.href, panel.KEY_SUBSCRIPTION_PROVIDERS.find(item => item.id === provider).console);
        assert.equal(link.props.rel, 'noopener noreferrer');
        assert.equal(link.props.target, '_blank');
    });

    test(`${provider}: Connect sends only provider/key, clears password synchronously, refreshes status`, async () => {
        const panel = await mount(provider);
        button(panel.render(), 'Подключить').props.onClick();
        assert.equal(panel.calls.length, 1);
        enterKey(panel, '   ');
        assert.equal(button(panel.render(), 'Подключить').props.disabled, true);
        enterKey(panel, ' synthetic-plan-key ');
        assert.equal(button(panel.render(), 'Подключить').props.disabled, false);
        button(panel.render(), 'Подключить').props.onClick();
        assert.equal(panel.input.value, '');
        assert.equal(button(panel.render(), 'Подключить').props.disabled, true);
        button(panel.render(), 'Подключить').props.onClick();
        await tick();
        assert.deepEqual(plain(panel.calls), [
            { channel: '/api', endpoint: 'subscriptions-keys.status', payload: {} },
            { channel: '/api', endpoint: 'subscriptions-keys.save', payload: { provider, key: 'synthetic-plan-key' } },
            { channel: '/api', endpoint: 'subscriptions-keys.status', payload: {} },
        ]);
        assert.match(text(panel.render()), /Подключено/);
        assert.ok(button(panel.render(), 'Отключить'));
        assert.equal(button(panel.render(), 'Подключить').props.disabled, true);
        assert.doesNotMatch(panel.state.snapshot(), /synthetic-plan-key/);
    });
}

test('disconnect sends provider only, discards a replacement draft and refreshes the status', async () => {
    const panel = await mount('kimi', { configured: true });
    assert.equal(button(panel.render(), 'Подключить').props.disabled, true);
    enterKey(panel, 'discard-on-disconnect');
    button(panel.render(), 'Отключить').props.onClick();
    assert.equal(panel.input.value, '');
    await tick();
    assert.deepEqual(plain(panel.calls.find(call => call.endpoint.endsWith('.remove')).payload), { provider: 'kimi' });
    assert.match(text(panel.render()), /Не подключено/);
    assert.equal(button(panel.render(), 'Отключить'), undefined);
});

test('read-only key config blocks mutations without extra explanatory text', async () => {
    const panel = await mount('glm', { configured: true, writable: false });
    assert.equal(find(panel.render(), 'input').props.disabled, true);
    assert.equal(button(panel.render(), 'Подключить').props.disabled, true);
    assert.equal(button(panel.render(), 'Отключить').props.disabled, true);
    enterKey(panel, 'not-saved');
    button(panel.render(), 'Подключить').props.onClick();
    button(panel.render(), 'Отключить').props.onClick();
    assert.equal(panel.calls.length, 1);
});

test('unmount clears password and ignores pending key status/save responses', async () => {
    const panel = await mount();
    enterKey(panel, 'discard-on-tab-exit');
    panel.state.unmount();
    assert.equal(panel.input.value, '');
    let complete;
    const pending = await mount('glm', {}, () => new Promise(resolve => { complete = resolve; }));
    pending.state.unmount();
    const before = pending.state.snapshot();
    complete({ ok: true, value: status('glm', { configured: true }) });
    await tick();
    assert.equal(pending.state.snapshot(), before);
    assert.equal(button(pending.render(), 'Отключить'), undefined);

    const saving = await mount('kimi', {}, endpoint => endpoint.endsWith('.status')
        ? { ok: true, value: status('kimi') }
        : new Promise(resolve => { complete = resolve; }));
    enterKey(saving, 'discard-in-flight');
    button(saving.render(), 'Подключить').props.onClick();
    saving.state.unmount();
    complete({ ok: true, value: {} });
    await tick();
    assert.equal(saving.calls.length, 2);
});

test('failed key save clears password and renders only safe generic transport error; secret stays out of state/storage', async () => {
    const panel = await mount('kimi', {}, async endpoint => {
        if (endpoint.endsWith('.status')) return { ok: true, value: status('kimi', { key: 'server-secret-must-not-be-retained', models: ['not-shown'] }) };
        throw new Error('secret-in-transport');
    });
    assert.doesNotMatch(panel.state.snapshot(), /server-secret|not-shown/);
    enterKey(panel, 'discard-on-failure');
    button(panel.render(), 'Подключить').props.onClick();
    await tick();
    assert.equal(panel.input.value, '');
    assert.ok(find(panel.render(), 'p', props => props.role === 'alert'));
    assert.doesNotMatch(text(panel.render()), /secret-in-transport|discard-on-failure/);
    assert.doesNotMatch(panelSource, /localStorage|sessionStorage|console\./);
});

test('Qwen has browser sign-in, no key fields or manual token/model controls', async () => {
    const panel = await mount('qwen');
    const tree = panel.render();
    assert.equal(button(tree, 'Войти через браузер').props.disabled, false);
    assert.match(text(tree), /Не подключено/);
    assert.equal(nodes(tree).some(node => ['input', 'textarea', 'select'].includes(node.type)), false);
    assert.equal(button(tree, 'Отключить'), undefined);
    assert.deepEqual(plain(panel.calls), [{ channel: '/api', endpoint: 'subscriptions-qwen.status', payload: {} }]);
});

test('Qwen opens official verification URL, shows code/fallback link, polls on server interval and stops when connected', async () => {
    const panel = await mount('qwen', {}, endpoint => ({ ok: true, value: endpoint.endsWith('.status') ? qwenStatus() : endpoint.endsWith('.start') ? pendingFlow : qwenStatus({ configured: true, state: 'connected', access_token: 'never-retain-token' }) }));
    button(panel.render(), 'Войти через браузер').props.onClick();
    button(panel.render(), 'Войти через браузер').props.onClick();
    await tick();
    assert.deepEqual(plain(panel.opened), [[pendingFlow.verificationUrl, '_blank', 'noopener,noreferrer']]);
    assert.equal(panel.calls.filter(call => call.endpoint.endsWith('.start')).length, 1);
    assert.equal(panel.timers.values().next().value.delay, 3000);
    let tree = panel.render();
    assert.match(text(tree), /Ожидание входа/);
    assert.match(text(tree), /TEST-CODE/);
    assert.equal(find(tree, 'a').props.href, pendingFlow.verificationUrl);
    assert.equal(find(tree, 'a').props.rel, 'noopener noreferrer');
    assert.equal(button(tree, 'Войти через браузер').props.disabled, true);
    await panel.fireTimer();
    tree = panel.render();
    assert.match(text(tree), /Подключено/);
    assert.ok(button(tree, 'Отключить'));
    assert.equal(find(tree, 'a'), undefined);
    assert.equal(panel.timers.size, 0);
    assert.deepEqual(plain(panel.calls.map(call => [call.endpoint, call.payload])), [
        ['subscriptions-qwen.status', {}], ['subscriptions-qwen.start', {}], ['subscriptions-qwen.poll', {}],
    ]);
    assert.doesNotMatch(panel.state.snapshot(), /never-retain-token/);
});

test('Qwen rejects untrusted verification URLs without opening the browser', async () => {
    for (const url of ['http://auth.qwen.ai/verify', 'https://auth.qwen.ai.evil.invalid/verify', 'javascript:alert(1)', 'https://user:pass@auth.qwen.ai/verify', 'https://auth.qwen.ai:444/verify', 'https://evil.invalid/verify', undefined]) {
        const panel = await mount('qwen', {}, endpoint => ({ ok: true, value: endpoint.endsWith('.status') ? qwenStatus() : { ...pendingFlow, verificationUrl: url } }));
        button(panel.render(), 'Войти через браузер').props.onClick();
        await tick();
        assert.equal(panel.opened.length, 0);
        assert.equal(panel.timers.size, 0);
        assert.ok(find(panel.render(), 'p', props => props.role === 'alert'));
        assert.equal(find(panel.render(), 'a'), undefined);
    }
});

test('Qwen resumes a server-owned pending flow and polls only until expiry', async () => {
    let polls = 0;
    const panel = await mount('qwen', {}, endpoint => ({ ok: true, value: endpoint.endsWith('.status') ? qwenStatus({ state: 'pending' }) : qwenStatus({ state: ++polls === 1 ? 'pending' : 'expired' }) }));
    assert.equal(panel.timers.values().next().value.delay, 5000);
    await panel.fireTimer();
    assert.equal(panel.timers.size, 1);
    await panel.fireTimer();
    assert.equal(panel.timers.size, 0);
    assert.match(text(panel.render()), /Время входа истекло/);
    assert.equal(button(panel.render(), 'Войти через браузер').props.disabled, false);
    assert.equal(panel.opened.length, 0);
});

test('Qwen cancel and disconnect use dedicated envelopes and stop polling', async () => {
    const panel = await mount('qwen', {}, endpoint => ({ ok: true, value: endpoint.endsWith('.status') ? qwenStatus({ configured: true, state: 'connected' }) : endpoint.endsWith('.start') ? pendingFlow : qwenStatus() }));
    button(panel.render(), 'Войти через браузер').props.onClick();
    await tick();
    assert.equal(panel.timers.size, 1);
    button(panel.render(), 'Отмена').props.onClick();
    await tick();
    assert.equal(panel.timers.size, 0);
    assert.equal(find(panel.render(), 'a'), undefined);
    assert.deepEqual(plain(panel.calls.find(call => call.endpoint.endsWith('.cancel')).payload), {});

    const connected = await mount('qwen', { configured: true, state: 'connected' });
    button(connected.render(), 'Отключить').props.onClick();
    await tick();
    assert.deepEqual(plain(connected.calls.find(call => call.endpoint.endsWith('.remove')).payload), {});
    assert.match(text(connected.render()), /Не подключено/);
    assert.equal(button(connected.render(), 'Отключить'), undefined);
});

test('Qwen read-only status blocks sign-in/disconnect', async () => {
    const panel = await mount('qwen', { configured: true, state: 'connected', writable: false });
    assert.equal(button(panel.render(), 'Войти через браузер').props.disabled, true);
    assert.equal(button(panel.render(), 'Отключить').props.disabled, true);
    button(panel.render(), 'Войти через браузер').props.onClick();
    button(panel.render(), 'Отключить').props.onClick();
    assert.equal(panel.calls.length, 1);
});

test('Qwen unmount clears timers, leaves pending flow on server, and ignores a pending start response', async () => {
    const panel = await mount('qwen', { state: 'pending' });
    assert.equal(panel.timers.size, 1);
    panel.state.unmount();
    assert.equal(panel.timers.size, 0);
    assert.equal(panel.calls.length, 1);

    let complete;
    const starting = await mount('qwen', {}, endpoint => endpoint.endsWith('.status') ? { ok: true, value: qwenStatus() } : new Promise(resolve => { complete = resolve; }));
    button(starting.render(), 'Войти через браузер').props.onClick();
    starting.state.unmount();
    complete({ ok: true, value: pendingFlow });
    await tick();
    assert.equal(starting.opened.length, 0);
    assert.equal(starting.timers.size, 0);
});

test('Qwen cancellation ignores an older in-flight poll result', async () => {
    let complete;
    const panel = await mount('qwen', {}, endpoint => endpoint.endsWith('.poll') ? new Promise(resolve => { complete = resolve; }) : { ok: true, value: endpoint.endsWith('.status') ? qwenStatus({ state: 'pending' }) : qwenStatus() });
    await panel.fireTimer();
    button(panel.render(), 'Отмена').props.onClick();
    await tick();
    complete({ ok: true, value: qwenStatus({ configured: true, state: 'connected' }) });
    await tick();
    assert.match(text(panel.render()), /Не подключено/);
    assert.equal(panel.timers.size, 0);
});

test('Qwen failed poll displays only sanitized feedback and does not continue polling', async () => {
    const panel = await mount('qwen', {}, endpoint => {
        if (endpoint.endsWith('.status')) return { ok: true, value: qwenStatus({ state: 'pending' }) };
        throw new Error('secret-in-transport');
    });
    await panel.fireTimer();
    assert.equal(panel.timers.size, 0);
    assert.ok(find(panel.render(), 'p', props => props.role === 'alert'));
    assert.doesNotMatch(text(panel.render()), /secret-in-transport/);
});
