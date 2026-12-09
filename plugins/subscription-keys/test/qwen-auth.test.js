import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createQwenController, QWEN_ACCESS_REF, QWEN_RECORD_REF, QWEN_USER_AGENT, QWEN_BASE_URL } from '../qwen-auth.js';

const ACCESS = 'synthetic-access-secret';
const REFRESH = 'synthetic-refresh-secret';
const DEVICE = 'synthetic-device-secret';
const pair = (suffix = '') => ({ access_token: `${ACCESS}${suffix}`, refresh_token: `${REFRESH}${suffix}`, token_type: 'Bearer', expires_in: 3600 });
const saved = (expiresAt = 3_700_000) => ({ version: 1, accessToken: ACCESS, refreshToken: REFRESH, expiresAt, memberType: 'plus', models: [{ id: 'real-model', context_window_tokens: 64000 }] });
const device = extra => ({ device_code: DEVICE, user_code: 'TEST-CODE', verification_uri: 'https://chat.qwen.ai/device?client=wrong&extra=private', expires_in: 600, interval: 2, ...extra });
function fixture({ initial, handler, onConfig, writable = true } = {}) {
  let time = 100_000;
  let value = initial && JSON.stringify(initial);
  let writeable = writable;
  const writes = [];
  const calls = [];
  const configs = [];
  const credentials = {
    async resolve(ref) { assert.equal(ref, QWEN_RECORD_REF); return value ? { value, source: 'file' } : undefined; },
    async describe(ref) { assert.equal(ref, QWEN_RECORD_REF); return { writable: writeable, configured: Boolean(value), secret: ACCESS }; },
    async set(ref, next) { assert.equal(ref, QWEN_RECORD_REF); writes.push(JSON.parse(next)); value = next; },
    async unset(ref) { assert.equal(ref, QWEN_RECORD_REF); value = undefined; },
  };
  const controller = createQwenController({
    credentials, now: () => time, timeoutMs: 100,
    onConfig: async config => { configs.push(config); await onConfig?.(config, controller); },
    fetchImpl: async (url, options) => {
      calls.push({ url, options });
      assert.equal(options.redirect, 'manual');
      assert.equal(options.headers['User-Agent'], QWEN_USER_AGENT);
      if (handler) return handler(url, options, calls.length);
      if (url.endsWith('/device/code')) return Response.json(device());
      if (url.endsWith('/token')) return Response.json(pair());
      if (url.endsWith('/userinfo')) return Response.json({ sub: 'synthetic-user', member_type: 'Plus', email: 'not-returned@example.invalid' });
      if (url.endsWith('/models')) return Response.json({ data: [{ id: 'model-a', context_window_tokens: 64000 }, { id: 'model-b' }, { id: 'model-a', context_window_tokens: 64000 }] });
      assert.fail('Unexpected provider request');
    },
  });
  return { controller, credentials, calls, writes, configs, advance: ms => { time += ms; }, persisted: () => value && JSON.parse(value), setWritable: value => { writeable = value; } };
}
function noSecrets(value) {
  const text = JSON.stringify(value);
  for (const secret of [ACCESS, REFRESH, DEVICE, 'not-returned@example.invalid']) assert.ok(!text.includes(secret), text);
}

test('device PKCE browser login discovers account catalog and exposes only safe refs/status', async () => {
  const f = fixture({ onConfig: async (config, controller) => {
    if (config.providers['qwen-subscription']) assert.equal(await controller.getAccessToken(), ACCESS);
  } });
  await f.controller.initialize();
  assert.equal(f.calls.length, 0);
  const start = await f.controller.call('start');
  assert.equal(start.ok, true);
  assert.equal(start.value.state, 'pending');
  assert.equal(start.value.interval, 2);
  assert.equal(start.value.verificationUrl, 'https://chat.qwen.ai/authorize?user_code=TEST-CODE&client=qwen-code-cli');
  const codeRequest = f.calls[0].options.body;
  assert.equal(codeRequest.get('scope'), 'model:invoke profile:read');
  assert.equal(codeRequest.get('code_challenge_method'), 'S256');
  assert.equal(codeRequest.get('client_id'), 'qwen-code-cli');
  assert.equal((await f.controller.call('poll')).value.state, 'pending');
  assert.equal(f.calls.length, 1, 'early polls do not hit Qwen');
  f.advance(2000);
  const result = await f.controller.call('poll');
  assert.equal(result.ok, true);
  assert.equal(result.value.state, 'connected');
  assert.deepEqual(result.value.models, ['model-a', 'model-b']);
  const tokenRequest = f.calls[1].options.body;
  const verifier = tokenRequest.get('code_verifier');
  assert.equal(createHash('sha256').update(verifier).digest('base64url'), codeRequest.get('code_challenge'));
  assert.equal(tokenRequest.get('device_code'), DEVICE);
  assert.equal(f.calls[2].url, 'https://auth.qwen.ai/api/oauth/userinfo');
  assert.equal(f.calls[3].url, `${QWEN_BASE_URL}/models`);
  assert.equal(f.persisted().refreshToken, REFRESH);
  const config = f.controller.nativeConfig().providers['qwen-subscription'];
  assert.equal(config.apiKeyEnv, QWEN_ACCESS_REF);
  assert.equal(config.api, 'openai-completions');
  assert.equal(config.baseURL, QWEN_BASE_URL);
  assert.equal(config.models[0].contextWindow, 64000);
  noSecrets([start, result, f.configs]);
  assert.ok(!JSON.stringify(start).includes(verifier));
});

test('pending and slow_down enforce provider interval; expiry/cancel clear device state', async () => {
  let polls = 0;
  const f = fixture({ handler: url => url.endsWith('/device/code') ? Response.json(device()) : Response.json({ error: ++polls === 1 ? 'authorization_pending' : 'slow_down' }, { status: 400 }) });
  await f.controller.call('start');
  f.advance(2000);
  assert.equal((await f.controller.call('poll')).value.state, 'pending');
  await f.controller.call('poll');
  assert.equal(polls, 1);
  f.advance(2000);
  assert.equal((await f.controller.call('poll')).value.interval, 7);
  f.advance(6000);
  await f.controller.call('poll');
  assert.equal(polls, 2);
  f.advance(600_000);
  assert.equal((await f.controller.call('poll')).error.code, 'authorization-expired');
  assert.equal((await f.controller.call('status')).value.state, 'idle');
  await f.controller.call('start');
  assert.equal((await f.controller.call('cancel')).value.state, 'idle');
  assert.equal((await f.controller.call('poll')).error.code, 'no-pending-login');
});

test('429 polling slows down instead of spinning; denied authorization cannot persist tokens', async () => {
  let status = 429;
  const f = fixture({ handler: url => url.endsWith('/device/code') ? Response.json(device()) : Response.json({ error: 'access_denied', secret: ACCESS }, { status }) });
  await f.controller.call('start');
  f.advance(2000);
  assert.equal((await f.controller.call('poll')).value.interval, 7);
  status = 400;
  f.advance(7000);
  const failure = await f.controller.call('poll');
  assert.equal(failure.error.code, 'reauth-required');
  assert.equal(f.writes.length, 0);
  noSecrets(failure);
});

test('unapproved membership and invalid token responses never activate subscriptions', async () => {
  for (const mode of ['free', 'invalid-token']) {
    const f = fixture({ handler: url => {
      if (url.endsWith('/device/code')) return Response.json(device());
      if (url.endsWith('/token')) return Response.json(mode === 'invalid-token' ? { ...pair(), expires_in: -1 } : pair());
      return Response.json({ sub: 'synthetic-user', member_type: 'free', secret: ACCESS });
    } });
    await f.controller.call('start');
    f.advance(2000);
    const result = await f.controller.call('poll');
    assert.equal(result.error.code, mode === 'free' ? 'subscription-required' : 'invalid-response');
    assert.equal(f.writes.length, 0);
    assert.deepEqual(f.controller.nativeConfig(), { providers: {} });
    noSecrets(result);
  }
});

test('strict verification URL allowlist rejects hostile links, credentials, ports and paths', async () => {
  for (const verification_uri of ['http://chat.qwen.ai/device', 'https://chat.qwen.ai.evil.invalid/device', 'https://chat.qwen.ai:444/device', 'https://name:password@chat.qwen.ai/device', 'https://chat.qwen.ai/arbitrary', 'https://auth.qwen.ai/device#fragment']) {
    const f = fixture({ handler: async () => Response.json(device({ verification_uri })) });
    const result = await f.controller.call('start');
    assert.equal(result.error.code, 'invalid-response');
    assert.ok(!JSON.stringify(result).includes(verification_uri));
  }
});

test('startup uses cached catalog without network and concurrent refresh rotates atomically once', async () => {
  let refreshed = 0;
  const f = fixture({ initial: saved(99_000), handler: (url, options) => {
    assert.equal(url, 'https://auth.qwen.ai/api/oauth/token');
    assert.equal(options.body.get('grant_type'), 'refresh_token');
    assert.equal(options.body.get('refresh_token'), REFRESH);
    refreshed++;
    return Response.json(pair('-rotated'));
  } });
  await f.controller.initialize();
  assert.equal(f.calls.length, 0);
  assert.equal((await f.controller.call('status')).value.state, 'expired');
  const values = await Promise.all([f.controller.getAccessToken(), f.controller.getAccessToken(), f.controller.getAccessToken()]);
  assert.deepEqual(values, [ACCESS + '-rotated', ACCESS + '-rotated', ACCESS + '-rotated']);
  assert.equal(refreshed, 1);
  assert.equal(f.writes.length, 1);
  assert.equal(f.persisted().accessToken, ACCESS + '-rotated');
  assert.equal(f.persisted().refreshToken, REFRESH + '-rotated');
  noSecrets(f.configs);
});

test('activation can resolve an expired ACCESS without callback queue deadlock', async () => {
  const f = fixture({ initial: saved(99_000), onConfig: async (config, controller) => {
    if (config.providers['qwen-subscription']) assert.equal(await controller.getAccessToken(), ACCESS);
  } });
  await f.controller.initialize();
  assert.equal(f.writes.length, 1);
});

test('refresh preserves prior refresh token if not rotated; malformed responses keep old record', async () => {
  for (const malformed of [false, true]) {
    const f = fixture({ initial: saved(99_000), handler: () => Response.json(malformed ? { ...pair(), access_token: 'bad\nheader' } : { access_token: ACCESS + '-new', token_type: 'Bearer', expires_in: 3600 }) });
    if (malformed) {
      await assert.rejects(f.controller.getAccessToken(), error => error.code === 'invalid-response');
      assert.equal(f.writes.length, 0);
      assert.equal(f.persisted().accessToken, ACCESS);
    } else {
      assert.equal(await f.controller.getAccessToken(), ACCESS + '-new');
      assert.equal(f.persisted().refreshToken, REFRESH);
    }
  }
});

test('catalog retries one 401 with refresh, never refreshes 403 or 429 and never infers', async () => {
  let models = 0;
  const f = fixture({ initial: saved(), handler: url => {
    if (url.endsWith('/token')) return Response.json(pair('-new'));
    assert.equal(url, `${QWEN_BASE_URL}/models`);
    return ++models === 1 ? new Response(null, { status: 401 }) : Response.json({ data: [{ id: 'new-model' }] });
  } });
  assert.equal((await f.controller.call('models')).ok, true);
  assert.equal(models, 2);
  assert.equal(f.writes[0].refreshToken, REFRESH + '-new');
  for (const httpStatus of [403, 429]) {
    const f = fixture({ initial: saved(), handler: () => new Response(null, { status: httpStatus }) });
    const result = await f.controller.call('models');
    assert.equal(result.error.code, httpStatus === 403 ? 'forbidden' : 'rate-limited');
    assert.equal(f.calls.length, 1);
    assert.equal(f.writes.length, 0);
  }
});

test('model catalogs are bounded, sanitized and pagination is not silently discarded', async () => {
  for (const catalog of [{ data: [] }, { data: [{ id: ACCESS }] }, { data: [{ id: 'bad model' }] }, { data: Array(129).fill({ id: 'model' }) }, { data: [{ id: 'model' }], has_more: true }]) {
    const f = fixture({ initial: saved(), handler: () => Response.json(catalog) });
    const result = await f.controller.call('models');
    assert.equal(result.error.code, 'invalid-catalog');
    assert.equal(f.writes.length, 0);
    noSecrets(result);
  }
});

test('bounded response reading, redirects, failures and dependency errors do not echo secrets', async () => {
  for (const response of [
    () => new Response(ACCESS, { status: 302, headers: { Location: 'https://evil.invalid' } }),
    () => new Response(ACCESS, { status: 500 }),
    () => new Response('x'.repeat(256 * 1024 + 1)),
    () => new Response('{}', { headers: { 'Content-Length': '99999999' } }),
    () => new Response(ACCESS),
    () => { throw new Error(REFRESH); },
  ]) {
    const f = fixture({ handler: response });
    const result = await f.controller.call('start');
    assert.equal(result.ok, false);
    noSecrets(result);
  }
  const f = fixture();
  f.credentials.describe = async () => { throw new Error(REFRESH); };
  noSecrets(await f.controller.call('status'));
});

test('read-only, missing service, invalid payload, cancellation and remove stay safe', async () => {
  const readOnly = fixture({ writable: false });
  assert.equal((await readOnly.controller.call('start')).error.code, 'read-only');
  assert.equal(readOnly.calls.length, 0);
  const missing = createQwenController({ credentials: undefined });
  assert.equal((await missing.call('status')).error.code, 'credentials-unavailable');
  const f = fixture({ initial: saved() });
  assert.equal((await f.controller.call('start', { key: ACCESS })).error.code, 'bad-request');
  assert.equal((await f.controller.call('unknown')).error.code, 'bad-request');
  assert.equal((await f.controller.call('start', {}, AbortSignal.abort())).error.code, 'cancelled');
  assert.equal(f.calls.length, 0);
  const removed = await f.controller.call('remove');
  assert.equal(removed.value.configured, false);
  assert.equal(removed.value.state, 'idle');
  assert.deepEqual(f.configs.at(-1), { providers: {} });
  assert.equal(f.persisted(), undefined);
  await assert.rejects(f.controller.getAccessToken(), error => error.code === 'not-connected');
});

test('failed atomic writes preserve the old pair and never activate an unpersisted token', async () => {
  const f = fixture({ initial: saved(99_000) });
  f.credentials.set = async () => { throw new Error(REFRESH); };
  const result = await f.controller.call('models');
  assert.equal(result.ok, false);
  assert.equal(f.persisted().accessToken, ACCESS);
  assert.equal(f.persisted().refreshToken, REFRESH);
  assert.equal(f.configs.length, 0);
  noSecrets(result);
});

test('provider Retry-After controls device polling and public state contains only allowlisted fields', async () => {
  const f = fixture({ handler: url => url.endsWith('/device/code') ? Response.json(device()) : new Response(null, { status: 429, headers: { 'Retry-After': '120' } }) });
  await f.controller.call('start');
  f.advance(2000);
  const result = await f.controller.call('poll');
  assert.equal(result.value.interval, 120);
  f.advance(119000);
  await f.controller.call('poll');
  assert.equal(f.calls.length, 2);
  noSecrets(result);
});

test('failed post-login catalog leaves saved authorization recoverable without a stale model route', async () => {
  let rejectCatalog = true;
  const f = fixture({ handler: url => {
    if (url.endsWith('/device/code')) return Response.json(device());
    if (url.endsWith('/token')) return Response.json(pair());
    if (url.endsWith('/userinfo')) return Response.json({ sub: 'synthetic-user', member_type: 'pro' });
    return rejectCatalog ? new Response(null, { status: 500 }) : Response.json({ data: [{ id: 'recovered-model' }] });
  } });
  await f.controller.call('start');
  f.advance(2000);
  assert.equal((await f.controller.call('poll')).ok, false);
  assert.equal((await f.controller.call('status')).value.configured, true);
  assert.deepEqual(f.controller.nativeConfig(), { providers: {} });
  rejectCatalog = false;
  assert.deepEqual((await f.controller.call('models')).value.models, ['recovered-model']);
});

test('a hanging body is aborted by the request timeout without leaking provider text', async () => {
  const f = fixture({ handler: () => new Response(new ReadableStream({ start(controller) { controller.enqueue(new TextEncoder().encode('{"secret":"')); } })) });
  // Keep the process alive while AbortSignal.timeout (an unref timer) expires.
  const keepAlive = setInterval(() => {}, 1000);
  try { assert.equal((await f.controller.call('start')).error.code, 'timeout'); }
  finally { clearInterval(keepAlive); }
});
