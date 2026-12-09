import { createHash, randomBytes } from 'node:crypto';

export const QWEN_ACCESS_REF = 'DSH_SUBSCRIPTION_QWEN_ACCESS';
export const QWEN_RECORD_REF = 'DSH_SUBSCRIPTION_QWEN_REFRESH';
export const QWEN_BASE_URL = 'https://api.qwen.ai/compatible-mode/v1';
export const QWEN_USER_AGENT = 'DeepSeek-Harness/0.2.2-rc.5';
const AUTH = 'https://auth.qwen.ai';
// Public registration reused from the user's proxy, not a separately registered Harness
// OAuth client. An honest User-Agent does not establish third-party authorization;
// stop if Qwen disallows this registration's reuse. Never import cookies/client tokens.
const CLIENT_ID = 'qwen-code-cli';
const MAX_JSON = 256 * 1024;
const MODEL_ID = /^[A-Za-z0-9][A-Za-z0-9._:/-]{0,199}$/;
const tokenString = value => typeof value === 'string' && /^[\x21-\x7e]{1,8192}$/.test(value);
const positive = (value, max) => Number.isFinite(value) && value > 0 && value <= max;

class QwenError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}
const fail = (code, message) => { throw new QwenError(code, message); };
const checkSignal = signal => { if (signal?.aborted) fail('cancelled', 'The Qwen operation was cancelled.'); };
function validModels(rows, secrets = []) {
  if (!Array.isArray(rows) || !rows.length || rows.length > 128) fail('invalid-catalog', 'Qwen returned an invalid subscription model catalog.');
  const models = new Map();
  for (const row of rows) {
    if (!row || typeof row.id !== 'string' || !MODEL_ID.test(row.id) || secrets.some(secret => secret && row.id.includes(secret))) fail('invalid-catalog', 'Qwen returned an invalid subscription model catalog.');
    const contextWindow = Number.isSafeInteger(row.context_window_tokens) && positive(row.context_window_tokens, 10_000_000) ? row.context_window_tokens : 128000;
    models.set(row.id, { id: row.id, context_window_tokens: contextWindow });
  }
  return [...models.values()];
}
function validRecord(value) {
  if (!value || value.version !== 1 || !tokenString(value.accessToken) || !tokenString(value.refreshToken) || !Number.isSafeInteger(value.expiresAt) || value.expiresAt <= 0 || !['plus', 'pro'].includes(value.memberType)) fail('storage-unavailable', 'The saved Qwen connection is invalid. Reconnect Qwen.');
  return { version: 1, accessToken: value.accessToken, refreshToken: value.refreshToken, expiresAt: value.expiresAt, memberType: value.memberType, models: value.models?.length === 0 ? [] : validModels(value.models, [value.accessToken, value.refreshToken]) };
}

/** credentials.set must atomically replace ONE record. Use one controller per record.
 * ACCESS is virtual: native credentials.resolve must call getAccessToken(), never read it
 * from disk. onConfig receives refs only and may resolve a fresh cached ACCESS without
 * waiting on this controller's mutation queue. Multi-process writers require a host lock.
 */
export function createQwenController({ credentials, onConfig = async () => {}, fetchImpl = globalThis.fetch, now = Date.now, timeoutMs = 10000 } = {}) {
  let record;
  let pending;
  let loaded = false;
  let chain = Promise.resolve();
  let notifying = false;
  let refreshJob;
  async function notify(config) {
    notifying = true;
    try { await onConfig(config); } finally { notifying = false; }
  }
  const serialized = task => {
    const result = chain.then(task);
    chain = result.catch(() => {});
    return result;
  };
  function seam() {
    const service = typeof credentials === 'function' ? credentials() : credentials;
    if (!service) fail('credentials-unavailable', 'The Harness credentials service is unavailable.');
    return service;
  }
  async function load() {
    if (loaded) return;
    const hit = await seam().resolve(QWEN_RECORD_REF);
    if (hit?.value) {
      if (typeof hit.value !== 'string' || Buffer.byteLength(hit.value) > MAX_JSON) fail('storage-unavailable', 'The saved Qwen connection is invalid. Reconnect Qwen.');
      try { record = validRecord(JSON.parse(hit.value)); }
      catch { fail('storage-unavailable', 'The saved Qwen connection is invalid. Reconnect Qwen.'); }
    }
    loaded = true;
  }
  async function writable() {
    const info = await seam().describe(QWEN_RECORD_REF);
    return info?.writable === true;
  }
  async function requireWritable() {
    if (!await writable()) fail('read-only', 'The Qwen credential store is read-only.');
  }
  async function save(next) {
    await requireWritable();
    // The pair and metadata are one atomic credential value, never two partial writes.
    await seam().set(QWEN_RECORD_REF, JSON.stringify(next));
    record = next;
  }
  function nativeConfig() {
    if (!record?.models.length) return { providers: {} };
    return { providers: { 'qwen-subscription': {
      displayName: 'Qwen Plus / Pro', api: 'openai-completions',
      baseURL: QWEN_BASE_URL, apiKeyEnv: QWEN_ACCESS_REF,
      headers: { 'User-Agent': QWEN_USER_AGENT },
      models: record.models.map(row => ({ id: row.id, contextWindow: row.context_window_tokens, maxTokens: Math.min(8192, Math.floor(row.context_window_tokens / 2)), input: ['text'] })),
      defaultContextWindow: 128000, defaultMaxTokens: 8192, timeoutMs: 120000,
    } } };
  }
  async function status() {
    if (pending && pending.expiresAt <= now()) pending = undefined;
    return {
      configured: Boolean(record), writable: await writable(),
      state: pending ? 'pending' : !record ? 'idle' : record.expiresAt <= now() ? 'expired' : 'connected',
      models: record?.models.map(row => row.id) || [],
      ...(pending ? { verificationUrl: pending.verificationUrl, userCode: pending.userCode, expiresAt: pending.expiresAt, interval: pending.interval } : record ? { expiresAt: record.expiresAt } : {}),
    };
  }
  async function boundedJSON(response, signal) {
    const length = response.headers.get('content-length');
    if (length !== null && (!/^\d+$/.test(length) || Number(length) > MAX_JSON)) fail('invalid-response', 'Qwen returned an invalid response.');
    if (!response.body) fail('invalid-response', 'Qwen returned an invalid response.');
    const reader = response.body.getReader();
    const chunks = [];
    let size = 0;
    const abort = () => { void reader.cancel().catch(() => {}); };
    signal.addEventListener('abort', abort, { once: true });
    try {
      while (true) {
        checkSignal(signal);
        const { done, value } = await reader.read();
        checkSignal(signal);
        if (done) break;
        size += value.byteLength;
        if (size > MAX_JSON) fail('invalid-response', 'Qwen returned an invalid response.');
        chunks.push(Buffer.from(value));
      }
      try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); }
      catch { fail('invalid-response', 'Qwen returned an invalid response.'); }
    } finally {
      signal.removeEventListener('abort', abort);
      await reader.cancel().catch(() => {});
      reader.releaseLock();
    }
  }
  async function request(url, options, signal, oauth = false) {
    checkSignal(signal);
    const timeout = AbortSignal.timeout(timeoutMs);
    const combined = signal ? AbortSignal.any([signal, timeout]) : timeout;
    let response;
    try {
      response = await fetchImpl(url, { ...options, signal: combined, redirect: 'manual', headers: { 'User-Agent': QWEN_USER_AGENT, Accept: 'application/json', ...options.headers } });
      if (response.status >= 300 && response.status < 400) fail('redirect-refused', 'Qwen returned a redirect, which was not followed.');
      if (response.status === 429) {
        const raw = response.headers.get('retry-after');
        const retryAfter = raw && /^\d{1,5}$/.test(raw) ? Number(raw) : raw ? Math.ceil((Date.parse(raw) - now()) / 1000) : 0;
        return { httpStatus: 429, data: {}, retryAfter: positive(retryAfter, 86400) ? retryAfter : 0 };
      }
      if (response.status === 403) fail('forbidden', 'Qwen denied this application or subscription access.');
      if (response.status === 402) fail('quota-exhausted', 'Qwen subscription quota or payment is required. No paid-API fallback is used.');
      if (response.status === 401 && !oauth) return { httpStatus: 401, data: {} };
      if (!response.ok && !(oauth && [400, 401].includes(response.status))) fail('upstream-unavailable', 'Qwen could not complete the request.');
      return { httpStatus: response.status, data: await boundedJSON(response, combined) };
    } catch (error) {
      if (signal?.aborted) fail('cancelled', 'The Qwen operation was cancelled.');
      if (timeout.aborted) fail('timeout', 'The Qwen request timed out.');
      if (error instanceof QwenError) throw error;
      fail('upstream-unavailable', 'The Qwen request failed.');
    } finally { try { await response?.body?.cancel(); } catch { /* No upstream diagnostics escape. */ } }
  }
  const oauth = (path, values, signal) => request(`${AUTH}/api/oauth/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(values) }, signal, true);
  function accepted(result) {
    if (result.httpStatus === 429) fail('rate-limited', 'Qwen rate-limited the request. Try again later.');
    if (result.httpStatus < 200 || result.httpStatus >= 300 || result.data?.error) fail('reauth-required', 'Qwen authorization failed. Reconnect Qwen.');
    return result.data;
  }
  function tokens(data, previous) {
    const refreshToken = data?.refresh_token ?? previous?.refreshToken;
    if (!tokenString(data?.access_token) || !tokenString(refreshToken) || typeof data.token_type !== 'string' || data.token_type.toLowerCase() !== 'bearer' || !positive(data.expires_in, 30 * 86400)) fail('invalid-response', 'Qwen returned an invalid token response.');
    return { accessToken: data.access_token, refreshToken, expiresAt: Math.floor(now() + data.expires_in * 1000) };
  }
  async function access(signal, rejected) {
    if (!record) fail('not-connected', 'Connect Qwen Plus / Pro first.');
    if (rejected && record.accessToken !== rejected) return record.accessToken;
    if (!rejected && record.expiresAt > now() + 60000) return record.accessToken;
    await requireWritable();
    const data = accepted(await oauth('token', { grant_type: 'refresh_token', client_id: CLIENT_ID, refresh_token: record.refreshToken }, signal));
    await save({ ...record, ...tokens(data, record) });
    return record.accessToken;
  }
  async function catalog(signal) {
    let token = await access(signal);
    const send = current => request(`${QWEN_BASE_URL}/models`, { method: 'GET', headers: { Authorization: `Bearer ${current}` } }, signal);
    let result = await send(token);
    if (result.httpStatus === 401) { token = await access(signal, token); result = await send(token); }
    const data = accepted(result);
    if (data.has_more === true || data.next_page || data.next_cursor) fail('invalid-catalog', 'Qwen returned an unsupported paginated model catalog.');
    const models = validModels(data.data, [record.accessToken, record.refreshToken]);
    await save({ ...record, models });
    await notify(nativeConfig());
  }
  async function start(signal) {
    await requireWritable();
    pending = undefined;
    const verifier = randomBytes(32).toString('base64url');
    const challenge = createHash('sha256').update(verifier).digest('base64url');
    const data = accepted(await oauth('device/code', { client_id: CLIENT_ID, scope: 'model:invoke profile:read', code_challenge: challenge, code_challenge_method: 'S256' }, signal));
    if (!tokenString(data.device_code) || typeof data.user_code !== 'string' || !/^[A-Za-z0-9-]{1,128}$/.test(data.user_code) || !positive(data.expires_in, 3600) || !positive(data.interval, 60)) fail('invalid-response', 'Qwen returned invalid device authorization information.');
    let url;
    try { url = new URL(data.verification_uri_complete || data.verification_uri); }
    catch { fail('invalid-response', 'Qwen returned an invalid verification URL.'); }
    if (url.protocol !== 'https:' || !['chat.qwen.ai', 'auth.qwen.ai'].includes(url.hostname) || url.port || url.username || url.password || !['/device', '/authorize'].includes(url.pathname) || url.hash) fail('invalid-response', 'Qwen returned an unexpected verification URL.');
    // Rebuild rather than echoing provider-controlled query parameters into the UI.
    const safeURL = new URL('/authorize', url.origin);
    safeURL.searchParams.set('user_code', data.user_code);
    safeURL.searchParams.set('client', CLIENT_ID);
    pending = { verifier, deviceCode: data.device_code, userCode: data.user_code, verificationUrl: safeURL.href, expiresAt: now() + data.expires_in * 1000, interval: Math.max(1, Math.ceil(data.interval)), nextPollAt: now() + Math.max(1, Math.ceil(data.interval)) * 1000 };
  }
  async function poll(signal) {
    if (!pending) fail('no-pending-login', 'Start Qwen browser authorization first.');
    if (pending.expiresAt <= now()) { pending = undefined; fail('authorization-expired', 'Qwen browser authorization expired. Start again.'); }
    if (pending.nextPollAt > now()) return;
    await requireWritable();
    pending.nextPollAt = now() + pending.interval * 1000;
    const result = await oauth('token', { grant_type: 'urn:ietf:params:oauth:grant-type:device_code', client_id: CLIENT_ID, device_code: pending.deviceCode, code_verifier: pending.verifier }, signal);
    if (pending.expiresAt <= now()) { pending = undefined; fail('authorization-expired', 'Qwen browser authorization expired. Start again.'); }
    if (result.httpStatus === 429 || result.data?.error === 'slow_down') {
      pending.interval = Math.max(Math.min(300, pending.interval + 5), result.retryAfter || 0);
      pending.nextPollAt = now() + pending.interval * 1000;
      return;
    }
    if (result.data?.error === 'authorization_pending') return;
    if (result.data?.error || result.httpStatus < 200 || result.httpStatus >= 300) {
      pending = undefined;
      fail('reauth-required', 'Qwen browser authorization failed. Start again.');
    }
    const pair = tokens(result.data);
    pending = undefined;
    const user = accepted(await request(`${AUTH}/api/oauth/userinfo`, { method: 'GET', headers: { Authorization: `Bearer ${pair.accessToken}` } }, signal));
    if (typeof user?.sub !== 'string' || !user.sub || typeof user.member_type !== 'string' || !['plus', 'pro'].includes(user.member_type.toLowerCase())) fail('subscription-required', 'Qwen requires an active Plus / Pro subscription. No API-billing fallback is used.');
    await save({ version: 1, ...pair, memberType: user.member_type.toLowerCase(), models: [] });
    // Disable the previous catalog before discovery; a failed catalog must not use it.
    await notify(nativeConfig());
    await catalog(signal);
  }
  return {
    async initialize() { return serialized(async () => { await load(); await notify(nativeConfig()); }); },
    nativeConfig,
    async getAccessToken(signal) {
      checkSignal(signal);
      // Native activation may resolve ACCESS from onConfig inside the mutation queue.
      if (loaded && record?.expiresAt > now() + 60000) return record.accessToken;
      if (notifying) {
        refreshJob ??= access(signal).finally(() => { refreshJob = undefined; });
        return refreshJob;
      }
      return serialized(async () => { await load(); return access(signal); });
    },
    async call(action, payload = {}, signal) {
      try {
        return await serialized(async () => {
          checkSignal(signal);
          if (!payload || typeof payload !== 'object' || Array.isArray(payload) || Object.keys(payload).length) fail('bad-request', 'Invalid Qwen request.');
          await load();
          if (action === 'start') await start(signal);
          else if (action === 'poll') await poll(signal);
          else if (action === 'cancel') pending = undefined;
          else if (action === 'models') await catalog(signal);
          else if (action === 'remove') {
            await requireWritable();
            // Disable inference before deleting its credential.
            await notify({ providers: {} });
            await seam().unset(QWEN_RECORD_REF);
            record = undefined;
            pending = undefined;
          } else if (action !== 'status') fail('bad-request', 'Invalid Qwen request.');
          return { ok: true, value: await status() };
        });
      } catch (error) {
        return { ok: false, error: error instanceof QwenError ? { code: error.code, message: error.message } : { code: 'operation-failed', message: 'The Qwen operation failed. Credential details are withheld.' } };
      }
    },
  };
}
