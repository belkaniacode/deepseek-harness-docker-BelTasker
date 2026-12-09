import { createElement as h, useEffect, useRef, useState } from 'react';

// Keep these descriptor IDs separate from the existing OAuth provider registry.
export const KEY_SUBSCRIPTION_PROVIDERS = Object.freeze([
    Object.freeze({ id: 'qwen', name: 'Qwen' }),
    Object.freeze({ id: 'kimi', name: 'Kimi', console: 'https://www.kimi.com/code/console' }),
    Object.freeze({ id: 'glm', name: 'Z.ai (GLM)', console: 'https://z.ai/manage-apikey/apikey-list' }),
]);

const REQUEST_FAILED = 'Не удалось выполнить запрос. Повторите попытку.';
class PublicKeyPanelError extends Error {}

/** Only business-error messages are public; transport exceptions may contain credentials. */
async function callSubscriptionRpc(rpc, namespace, endpoint, payload) {
    let result;
    try {
        result = await rpc.call('/api', `${namespace}.${endpoint}`, payload);
    }
    catch {
        throw new PublicKeyPanelError(REQUEST_FAILED);
    }
    if (result?.ok !== true) {
        throw new PublicKeyPanelError(typeof result?.error?.message === 'string' ? result.error.message : REQUEST_FAILED);
    }
    return result.value;
}

export function callSubscriptionKeys(rpc, endpoint, payload) {
    return callSubscriptionRpc(rpc, 'subscriptions-keys', endpoint, payload);
}

export function callSubscriptionQwen(rpc, endpoint, payload = {}) {
    return callSubscriptionRpc(rpc, 'subscriptions-qwen', endpoint, payload);
}

const styles = {
    card: { padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0, border: '0.5px solid var(--dsw-alias-settings-card-stroke, var(--dsw-alias-border-l4))', borderRadius: 'var(--dsw-radius-xl, 20px)', background: 'var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-2))', color: 'var(--dsw-alias-label-primary)' },
    header: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
    dot: { width: 8, height: 8, borderRadius: '50%', flexShrink: 0 },
    title: { margin: 0, fontSize: 14, fontWeight: 500, lineHeight: '22px' },
    hint: { margin: 0, fontSize: 12, lineHeight: '18px', color: 'var(--dsw-alias-label-tertiary)', overflowWrap: 'anywhere' },
    field: { display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13, lineHeight: '20px', minWidth: 0 },
    control: { width: '100%', boxSizing: 'border-box', minWidth: 0 },
    actions: { display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' },
};

export function SubscriptionKeyPanel({ rpc, provider }) {
    return provider === 'qwen' ? h(QwenSubscriptionPanel, { rpc }) : h(KeySubscriptionPanel, { rpc, provider });
}

/** Mounted only inside the selected tab; no password is kept in React state or storage. */
function KeySubscriptionPanel({ rpc, provider }) {
    const metadata = KEY_SUBSCRIPTION_PROVIDERS.find(item => item.id === provider);
    const [status, setStatus] = useState();
    const [hasKey, setHasKey] = useState(false);
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [feedback, setFeedback] = useState();
    const keyInput = useRef(null);
    const generation = useRef(0);
    const inflight = useRef(false);

    function applyStatus(view) {
        const next = view?.providers?.[provider];
        if (!next)
            throw new PublicKeyPanelError('Статус недоступен.');
        // Never retain credentials or unused server fields in React state.
        setStatus({ configured: next.configured === true, writable: next.writable === true });
    }

    useEffect(() => {
        const current = ++generation.current;
        const input = keyInput.current;
        setLoading(true);
        setStatus(undefined);
        setFeedback(undefined);
        setHasKey(false);
        setBusy(false);
        inflight.current = false;
        if (input)
            input.value = '';
        void callSubscriptionKeys(rpc, 'status', {}).then(view => {
            if (generation.current === current)
                applyStatus(view);
        }).catch(error => {
            if (generation.current === current)
                setFeedback({ ok: false, message: error instanceof PublicKeyPanelError ? error.message : REQUEST_FAILED });
        }).finally(() => {
            if (generation.current === current)
                setLoading(false);
        });
        return () => {
            ++generation.current;
            if (input)
                input.value = '';
        };
    }, [rpc, provider]);

    async function run(action) {
        if (inflight.current || loading || !status?.writable || (action === 'save' && !keyInput.current?.value.trim()))
            return;
        const current = generation.current;
        inflight.current = true;
        setBusy(true);
        setFeedback(undefined);
        const payload = action === 'save' ? { provider, key: keyInput.current.value.trim() } : { provider };
        // Clear before awaiting the transport, including its failure path.
        if (keyInput.current)
            keyInput.current.value = '';
        setHasKey(false);
        try {
            await callSubscriptionKeys(rpc, action, payload);
            if (generation.current !== current)
                return;
            const view = await callSubscriptionKeys(rpc, 'status', {});
            if (generation.current === current)
                applyStatus(view);
        }
        catch (error) {
            if (generation.current === current)
                setFeedback({ ok: false, message: error instanceof PublicKeyPanelError ? error.message : REQUEST_FAILED });
        }
        finally {
            if (generation.current === current) {
                inflight.current = false;
                setBusy(false);
            }
        }
    }

    const disabled = loading || busy || !status?.writable;
    return h('div', { className: 'dsh-subscription-settings-card dsh-subscription-key-panel', style: styles.card },
        h('div', { style: styles.header },
            h('span', { 'aria-hidden': true, style: { ...styles.dot, background: status?.configured ? 'var(--dsw-alias-state-success-primary)' : 'var(--dsw-alias-label-dimmed)' } }),
            h('h3', { style: styles.title }, metadata.name),
            h('span', { style: styles.hint, role: 'status' }, loading ? 'Проверка статуса…' : status ? status.configured ? 'Подключено' : 'Не подключено' : 'Статус недоступен')),
        h('label', { style: styles.field }, 'Ключ подписки',
            h('input', { ref: keyInput, type: 'password', autoComplete: 'off', spellCheck: false, autoCapitalize: 'none', disabled, style: styles.control, onChange: event => setHasKey(event.target.value.trim() !== '') })),
        h('div', { style: styles.actions },
            h('button', { type: 'button', className: 'dsh-subscription-primary', disabled: disabled || !hasKey, onClick: () => { void run('save'); } }, 'Подключить'),
            status?.configured && h('button', { type: 'button', disabled, onClick: () => { void run('remove'); } }, 'Отключить'),
            metadata.console && h('a', { href: metadata.console, target: '_blank', rel: 'noopener noreferrer', style: { ...styles.hint, color: 'var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary))' } }, 'Получить ключ')),
        feedback && h('p', { role: 'alert', style: { ...styles.hint, color: 'var(--dsw-alias-state-error-primary)' } }, feedback.message));
}

function verificationUrl(value) {
    try {
        const url = new URL(value);
        if (url.protocol === 'https:' && ['auth.qwen.ai', 'chat.qwen.ai'].includes(url.hostname) && !url.username && !url.password && !url.port)
            return url.href;
    }
    catch {}
    throw new PublicKeyPanelError('Не удалось открыть страницу входа Qwen.');
}

function QwenSubscriptionPanel({ rpc }) {
    const [status, setStatus] = useState();
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [flow, setFlow] = useState();
    const [feedback, setFeedback] = useState();
    const generation = useRef(0);
    const timer = useRef();
    const interval = useRef(5);
    const inflight = useRef(false);

    function stopPolling() {
        clearTimeout(timer.current);
        timer.current = undefined;
    }

    function applyStatus(view, current) {
        if (!view || typeof view.configured !== 'boolean' || !['idle', 'pending', 'connected', 'expired'].includes(view.state))
            throw new PublicKeyPanelError('Статус недоступен.');
        setStatus({ configured: view.configured, writable: view.writable === true, state: view.state });
        if (view.state === 'pending') {
            if (Number.isFinite(view.interval) && view.interval > 0)
                interval.current = Math.max(1, view.interval);
            stopPolling();
            timer.current = setTimeout(() => { void poll(current); }, interval.current * 1000);
        }
        else {
            stopPolling();
            setFlow(undefined);
            if (view.state === 'expired')
                setFeedback('Время входа истекло. Попробуйте снова.');
        }
    }

    async function poll(current) {
        try {
            const view = await callSubscriptionQwen(rpc, 'poll');
            if (generation.current === current)
                applyStatus(view, current);
        }
        catch (error) {
            if (generation.current === current) {
                stopPolling();
                setFeedback(error instanceof PublicKeyPanelError ? error.message : REQUEST_FAILED);
            }
        }
    }

    useEffect(() => {
        const current = ++generation.current;
        setStatus(undefined);
        setFlow(undefined);
        setFeedback(undefined);
        setLoading(true);
        setBusy(false);
        inflight.current = false;
        interval.current = 5;
        void callSubscriptionQwen(rpc, 'status').then(view => {
            if (generation.current === current)
                applyStatus(view, current);
        }).catch(error => {
            if (generation.current === current)
                setFeedback(error instanceof PublicKeyPanelError ? error.message : REQUEST_FAILED);
        }).finally(() => {
            if (generation.current === current)
                setLoading(false);
        });
        return () => {
            ++generation.current;
            stopPolling();
        };
    }, [rpc]);

    async function run(action) {
        if (inflight.current || loading || !status?.writable)
            return;
        const current = ++generation.current;
        inflight.current = true;
        stopPolling();
        setBusy(true);
        setFeedback(undefined);
        try {
            const view = await callSubscriptionQwen(rpc, action);
            if (generation.current !== current)
                return;
            if (action === 'start') {
                const url = verificationUrl(view.verificationUrl);
                setFlow({ url, code: typeof view.userCode === 'string' ? view.userCode : '' });
                window.open(url, '_blank', 'noopener,noreferrer');
            }
            applyStatus(view, current);
        }
        catch (error) {
            if (generation.current === current)
                setFeedback(error instanceof PublicKeyPanelError ? error.message : REQUEST_FAILED);
        }
        finally {
            if (generation.current === current) {
                inflight.current = false;
                setBusy(false);
            }
        }
    }

    const pending = status?.state === 'pending';
    const disabled = loading || busy || !status?.writable;
    return h('div', { className: 'dsh-subscription-settings-card dsh-subscription-qwen-panel', style: styles.card },
        h('div', { style: styles.header },
            h('span', { 'aria-hidden': true, style: { ...styles.dot, background: status?.configured ? 'var(--dsw-alias-state-success-primary)' : 'var(--dsw-alias-label-dimmed)' } }),
            h('h3', { style: styles.title }, 'Qwen'),
            h('span', { role: 'status', style: styles.hint }, loading ? 'Проверка статуса…' : pending ? 'Ожидание входа…' : status ? status.configured ? 'Подключено' : 'Не подключено' : 'Статус недоступен')),
        flow && h('div', { style: styles.actions },
            flow.code && h('span', { style: styles.hint }, 'Код: ', h('strong', null, flow.code)),
            h('a', { href: flow.url, target: '_blank', rel: 'noopener noreferrer', style: styles.hint }, 'Открыть страницу входа')),
        h('div', { style: styles.actions },
            h('button', { type: 'button', className: 'dsh-subscription-primary', disabled: disabled || pending, onClick: () => { void run('start'); } }, 'Войти через браузер'),
            pending && h('button', { type: 'button', disabled, onClick: () => { void run('cancel'); } }, 'Отмена'),
            status?.configured && h('button', { type: 'button', disabled, onClick: () => { void run('remove'); } }, 'Отключить')),
        feedback && h('p', { role: 'alert', style: { ...styles.hint, color: 'var(--dsw-alias-state-error-primary)' } }, feedback));
}
