import { mkdir, open, readFile, rename, unlink, lstat } from 'node:fs/promises';
import { join, isAbsolute } from 'node:path';
import { randomUUID } from 'node:crypto';

export const USER_AGENT = 'DeepSeek-Harness/0.2.2-rc.5';
export const MAX_BODY_BYTES = 16 * 1024;
export const PROVIDERS = Object.freeze({
  qwen: Object.freeze({ label: 'Qwen ModelStudio Coding Plan', route: 'qwen-coding', ref: 'DSH_SUBSCRIPTION_KEYS_QWEN', defaultRegion: 'intl', endpoints: Object.freeze({ cn: 'https://coding.dashscope.aliyuncs.com/v1', intl: 'https://coding-intl.dashscope.aliyuncs.com/v1' }) }),
  kimi: Object.freeze({ label: 'Kimi Code', route: 'kimi-subscription', ref: 'DSH_SUBSCRIPTION_KEYS_KIMI', defaultRegion: 'intl', endpoints: Object.freeze({ intl: 'https://api.kimi.ai/coding/v1', cn: 'https://api.kimi.com/coding/v1' }) }),
  glm: Object.freeze({ label: 'GLM Coding Plan', route: 'glm-coding', ref: 'DSH_SUBSCRIPTION_KEYS_GLM', defaultRegion: 'intl', endpoints: Object.freeze({ intl: 'https://api.z.ai/api/coding/paas/v4' }) }),
});

export class SafeError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}
const bad = () => { throw new SafeError('bad-request', 'Invalid subscription settings request.'); };
const own = (value, key) => Object.hasOwn(value, key);
function object(value, fields) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).some(key => !fields.includes(key))) bad();
  return value;
}
export function providerOf(value) {
  if (typeof value !== 'string' || !own(PROVIDERS, value)) bad();
  return PROVIDERS[value];
}
function settingsOf(provider, value) {
  const definition = providerOf(provider);
  object(value, ['region', 'models']);
  if (typeof value.region !== 'string' || !own(definition.endpoints, value.region)) bad();
  if (!Array.isArray(value.models) || value.models.length > 32 || value.models.some(id => typeof id !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9._:/-]{0,199}$/.test(id)) || new Set(value.models).size !== value.models.length) bad();
  return { region: value.region, models: [...value.models] };
}
export function validateSave(value) {
  object(value, ['provider', 'key', 'region', 'models']);
  providerOf(value.provider);
  const defaults = { kimi: ['kimi-for-coding', 'k3.1-pro', 'k3', 'k3-256k'], glm: ['glm-5.3', 'glm-5.3-flash'] };
  const settings = settingsOf(value.provider, {
    region: value.region ?? PROVIDERS[value.provider].defaultRegion,
    models: value.models ?? defaults[value.provider] ?? [],
  });
  if (settings.models.length === 0) bad();
  if (value.key !== undefined && typeof value.key !== 'string') bad();
  const key = value.key?.trim() || undefined;
  if (key !== undefined) validateKey(value.provider, key);
  if (key !== undefined && settings.models.some(id => id.includes(key))) bad();
  return { provider: value.provider, key, settings };
}
export function validateKey(provider, key) {
  if (typeof key !== 'string' || !/^[\x21-\x7e]{1,4096}$/.test(key)) throw new SafeError('invalid-key', 'The key must be a non-empty, single-line ASCII credential.');
  if (provider === 'qwen' && (!key.startsWith('sk-sp-') || key.length <= 6)) throw new SafeError('coding-key-required', 'Qwen requires a Coding Plan key beginning with sk-sp-; ordinary API keys are not accepted.');
  return key;
}
export function initialSettings() {
  return Object.fromEntries(Object.entries(PROVIDERS).map(([id, definition]) => [id, { region: definition.defaultRegion, models: [] }]));
}
export function resolveSettingsPath(ctx, env = process.env) {
  const paths = typeof ctx.get === 'function' ? ctx.get('homePaths') : ctx.homePaths;
  const home = typeof paths === 'string' ? paths : paths?.dshHome ?? paths?.home ?? env.DSH_HOME;
  if (typeof home !== 'string' || !isAbsolute(home)) throw new SafeError('storage-unavailable', 'An absolute Harness home is required for subscription settings.');
  return join(home, 'plugins', 'subscription-keys', 'settings.json');
}

export class SettingsStore {
  constructor(file) { this.file = file; }
  async load() {
    try {
      const metadata = await lstat(this.file);
      if (!metadata.isFile() || metadata.size > MAX_BODY_BYTES) throw new Error();
      const parsed = JSON.parse(await readFile(this.file, 'utf8'));
      object(parsed, Object.keys(PROVIDERS));
      const settings = initialSettings();
      for (const id of Object.keys(parsed)) settings[id] = settingsOf(id, parsed[id]);
      return settings;
    } catch (error) {
      if (error?.code === 'ENOENT') return initialSettings();
      throw new SafeError('storage-unavailable', 'Subscription settings could not be read. Repair the companion settings file before saving.');
    }
  }
  async write(settings) {
    // Rebuild the document from the nonsecret allowlist, never from an RPC payload.
    const clean = Object.fromEntries(Object.keys(PROVIDERS).map(id => [id, settingsOf(id, settings[id])]));
    const directory = join(this.file, '..');
    const temporary = join(directory, `.settings-${randomUUID()}.tmp`);
    let handle;
    try {
      await mkdir(directory, { recursive: true, mode: 0o700 });
      if (!(await lstat(directory)).isDirectory()) throw new Error();
      handle = await open(temporary, 'wx', 0o600);
      await handle.writeFile(`${JSON.stringify(clean)}\n`, 'utf8');
      await handle.sync();
      await handle.close();
      handle = undefined;
      await rename(temporary, this.file);
    } catch {
      throw new SafeError('storage-unavailable', 'Subscription settings could not be saved.');
    } finally {
      await handle?.close().catch(() => {});
      await unlink(temporary).catch(() => {});
    }
  }
}

export function nativeConfig(settings, enabled) {
  const providers = {};
  for (const [id, definition] of Object.entries(PROVIDERS)) {
    const setting = settings[id];
    if (!enabled.has(id) || setting.models.length === 0) continue;
    providers[definition.route] = {
      displayName: definition.label,
      apiKeyEnv: definition.ref,
      api: 'openai-completions',
      baseURL: definition.endpoints[setting.region],
      headers: { 'User-Agent': USER_AGENT },
      models: setting.models.map(id => ({ id, contextWindow: 128000, maxTokens: 8192, input: ['text'] })),
      defaultContextWindow: 128000,
      defaultMaxTokens: 8192,
      timeoutMs: 120000,
    };
  }
  return { providers };
}

export function createController({ credentials, store, lifecycle, fetchImpl = globalThis.fetch, timeoutMs = 10000 }) {
  let settings;
  let chain = Promise.resolve();
  const serialized = task => {
    const result = chain.then(task);
    chain = result.catch(() => {});
    return result;
  };
  const seam = () => {
    const value = typeof credentials === 'function' ? credentials() : credentials;
    if (!value) throw new SafeError('credentials-unavailable', 'The Harness credentials service is unavailable.');
    return value;
  };
  async function enabledFor(snapshot) {
    const enabled = new Set();
    for (const [id, definition] of Object.entries(PROVIDERS)) {
      const hit = await seam().resolve(definition.ref);
      if (hit?.value) {
        try { validateKey(id, hit.value); enabled.add(id); } catch { /* Invalid ambient keys must not activate a route. */ }
      }
    }
    return nativeConfig(snapshot, enabled);
  }
  async function status() {
    const providers = {};
    for (const [id, definition] of Object.entries(PROVIDERS)) {
      const info = await seam().describe(definition.ref);
      const setting = settings[id];
      providers[id] = { configured: info.configured === true, writable: info.writable === true, ...setting, models: [...setting.models], label: definition.label, endpoint: definition.endpoints[setting.region], route: definition.route };
    }
    return { providers };
  }
  async function commit(next, changeCredential, rollbackCredential) {
    const previous = settings;
    let changed = false;
    try {
      await changeCredential();
      changed = true;
      await lifecycle.update(await enabledFor(next));
      await store.write(next);
      settings = next;
    } catch (error) {
      let restored = true;
      if (changed) {
        try { await rollbackCredential(); } catch { restored = false; }
      }
      // A failed rollback must fail closed instead of leaving an unintended credential active.
      try { await lifecycle.update(restored ? await enabledFor(previous) : { providers: {} }); } catch { await lifecycle.stop?.(); }
      if (!restored) throw new SafeError('rollback-failed', 'The change failed and the previous credential could not be restored. Remove or re-save the key before use.');
      throw error;
    }
  }
  async function dispatch(action, payload, signal) {
    if (action === 'status') { object(payload, []); return status(); }
    if (action === 'save') {
      const input = validateSave(payload);
      const definition = PROVIDERS[input.provider];
      const info = await seam().describe(definition.ref);
      if (!info.writable) throw new SafeError('read-only', 'This credential store is read-only.');
      const previous = await seam().resolve(definition.ref);
      if (input.key === undefined && !previous?.value) throw new SafeError('missing-key', 'Enter a Coding Plan key before saving.');
      validateKey(input.provider, input.key ?? previous.value);
      if (input.settings.models.some(id => id.includes(input.key ?? previous.value))) bad();
      const next = { ...settings, [input.provider]: input.settings };
      await commit(next,
        async () => { if (input.key !== undefined) await seam().set(definition.ref, input.key); },
        async () => { if (input.key !== undefined) { if (previous?.value && previous.source === 'file') await seam().set(definition.ref, previous.value); else await seam().unset(definition.ref); } });
      return status();
    }
    object(payload, ['provider']);
    const definition = providerOf(payload.provider);
    if (action === 'remove') {
      const info = await seam().describe(definition.ref);
      if (!info.writable) throw new SafeError('read-only', 'This credential store is read-only.');
      const previous = await seam().resolve(definition.ref);
      const next = { ...settings, [payload.provider]: { ...settings[payload.provider], models: [] } };
      await commit(next, () => seam().unset(definition.ref), async () => { if (previous?.value && previous.source === 'file') await seam().set(definition.ref, previous.value); });
      return status();
    }
    if (action !== 'test') bad();
    const credential = await seam().resolve(definition.ref);
    if (!credential?.value) throw new SafeError('missing-key', 'No Coding Plan key is configured.');
    const key = validateKey(payload.provider, credential.value);
    const setting = settings[payload.provider];
    const timeout = AbortSignal.timeout(timeoutMs);
    const requestSignal = signal ? AbortSignal.any([signal, timeout]) : timeout;
    let response;
    try {
      response = await fetchImpl(`${definition.endpoints[setting.region]}/models`, {
        method: 'GET', redirect: 'manual', signal: requestSignal,
        headers: { Authorization: `Bearer ${key}`, 'User-Agent': USER_AGENT, Accept: 'application/json' },
      });
      const status = response.status;
      if (status === 401) throw new SafeError('unauthorized', 'The provider rejected the credential (401). No inference was performed.');
      if (status === 403) throw new SafeError('forbidden', 'The provider denied access (403). No inference was performed.');
      if (status === 429) throw new SafeError('rate-limited', 'The provider rate-limited the check (429). No inference was performed.');
      if ([404, 405, 501].includes(status)) return { status: 'unverified', inferencePerformed: false, message: 'This endpoint does not expose model listing. The credential and model access remain unverified; no inference was performed.' };
      if (status >= 300 && status < 400) throw new SafeError('redirect-refused', 'The provider returned a redirect, which was not followed. No inference was performed.');
      if (!response.ok) throw new SafeError('upstream-unavailable', 'The provider could not complete the model-listing check. No inference was performed.');
      return { status: 'reachable', inferencePerformed: false, message: 'The model-listing endpoint accepted the request. This does not verify model access or plan coverage; no inference was performed.' };
    } catch (error) {
      if (error instanceof SafeError) throw error;
      if (timeout.aborted) throw new SafeError('timeout', 'The model-listing check timed out. No inference was performed.');
      if (signal?.aborted) throw new SafeError('cancelled', 'The model-listing check was cancelled. No inference was performed.');
      throw new SafeError('upstream-unavailable', 'The model-listing check failed. No inference was performed.');
    } finally {
      // The response body is neither parsed nor displayed, including on upstream errors.
      try { await response?.body?.cancel(); } catch { /* Body cleanup cannot expose upstream diagnostics. */ }
    }
  }
  return {
    async initialize() {
      settings = await store.load();
      // Missing optional credentials leaves the companion dormant rather than using ambient PAYG keys.
      const current = typeof credentials === 'function' ? credentials() : credentials;
      await lifecycle.start(current ? await enabledFor(settings) : { providers: {} });
    },
    async call(action, payload, signal) {
      try { return { ok: true, value: await serialized(() => dispatch(action, payload, signal)) }; }
      catch (error) {
        return { ok: false, error: error instanceof SafeError ? { code: error.code, message: error.message } : { code: 'operation-failed', message: 'The subscription operation failed. No credential details are available.' } };
      }
    },
  };
}

async function boundedJson(request) {
  if (request.headers.get('content-type')?.split(';', 1)[0].trim().toLowerCase() !== 'application/json') bad();
  const length = request.headers.get('content-length');
  if (length !== null && (!/^\d+$/.test(length) || Number(length) > MAX_BODY_BYTES)) throw new SafeError('request-too-large', 'Subscription requests are limited to 16 KiB.');
  if (!request.body) bad();
  const reader = request.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY_BYTES) { await reader.cancel(); throw new SafeError('request-too-large', 'Subscription requests are limited to 16 KiB.'); }
      chunks.push(Buffer.from(value));
    }
  } finally { reader.releaseLock(); }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { bad(); }
}

export function fetchRoute(action, controller, namespace = 'subscriptions-keys') {
  const method = `${namespace}.${action}`;
  return {
    path: `/api/${method}`, methods: ['POST'], requestBody: 'streaming',
    async fetch(request) {
      let rpcId = 'invalid-request';
      let result;
      try {
        const body = await boundedJson(request);
        object(body, ['type', 'rpcId', 'method', 'payload']);
        if (body.type !== 'client-request' || typeof body.rpcId !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(body.rpcId)) bad();
        if (typeof body.payload?.key === 'string' && body.payload.key.trim() && body.rpcId.includes(body.payload.key.trim())) bad();
        rpcId = body.rpcId;
        if (body.method !== method) bad();
        result = await controller.call(action, body.payload, request.signal);
      } catch (error) {
        result = { ok: false, error: error instanceof SafeError ? { code: error.code, message: error.message } : { code: 'bad-request', message: 'Invalid subscription request.' } };
      }
      return Response.json({ type: 'server-response', rpcId, result }, { headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
    },
  };
}
