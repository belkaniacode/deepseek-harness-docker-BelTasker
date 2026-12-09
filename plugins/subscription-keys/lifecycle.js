import { PROVIDERS, SafeError, validateKey } from './core.js';

const ROUTES = new Set([...Object.values(PROVIDERS).map(provider => provider.route), 'qwen-subscription']);
const REFS = new Map(Object.entries(PROVIDERS).map(([id, provider]) => [provider.ref, id]));
const FAILURE_CODES = new Set(['AUTH', 'RATE_LIMIT', 'QUOTA_EXCEEDED', 'TIMEOUT', 'ABORTED', 'SERVER', 'TRANSPORT', 'INVALID_REQUEST', 'MISSING_CREDENTIAL', 'CONTEXT_WINDOW_EXCEEDED']);
const safeFailure = failure => ({ code: FAILURE_CODES.has(failure?.code) ? failure.code : 'PI_AI_ERROR', message: 'The Coding Plan request failed. Provider diagnostic details are withheld to protect credentials.' });

// Native owns all protocol/stream translation; this only removes public upstream diagnostics.
async function* safeChunks(getChunks) {
  try {
    for await (const chunk of getChunks()) {
      if (chunk.type === 'finish' && chunk.reason?.failure) {
        yield { ...chunk, reason: { ...chunk.reason, failure: safeFailure(chunk.reason.failure) } };
      } else yield chunk;
    }
  } catch (error) {
    const failure = safeFailure(error);
    throw Object.assign(new Error(failure.message), { code: failure.code });
  }
}
function safeAdapter(adapter) {
  return new Proxy(adapter, {
    get(target, property) {
      if (property === 'stream') return options => safeChunks(() => target.stream(options));
      if (property === 'prepareCall') return async (...args) => {
        try {
          const prepared = await target.prepareCall(...args);
          return { ...prepared, stream: options => safeChunks(() => prepared.stream(options)) };
        } catch (error) {
          const failure = safeFailure(error);
          throw Object.assign(new Error(failure.message), { code: failure.code });
        }
      };
      const value = Reflect.get(target, property);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
}

/** Scope native's optional settings/catalog/auth surfaces without implementing an adapter. */
export function scopedNativeContext(ctx, configuredRoutes = () => ROUTES, resolveQwenAccess) {
  const llm = ctx.llm;
  let directory;
  const handle = () => {};
  const replaceDirectory = entries => {
    const configured = configuredRoutes();
    const own = entries.filter(entry => ROUTES.has(entry.provider) && configured.has(entry.provider));
    if (directory) directory.replace(own);
    else if (own.length) directory = llm.registerConfigurableProviders(own);
  };
  handle.replace = replaceDirectory;
  const facade = new Proxy(llm, {
    get(target, property) {
      if (property === 'registerAdapter') return (routes, adapter) => target.registerAdapter(routes, safeAdapter(adapter));
      if (property === 'registerConfigurableProviders') return entries => { replaceDirectory(entries); return handle; };
      // The companion's fixed-endpoint RPC is the only discovery entry point.
      if (property === 'registerModelDiscovery') return () => () => {};
      const value = Reflect.get(target, property);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
  const credentials = {
    async resolve(ref) {
      if (ref === 'DSH_SUBSCRIPTION_QWEN_ACCESS' && resolveQwenAccess) {
        const value = await resolveQwenAccess();
        return value ? { value, source: 'file' } : undefined;
      }
      const id = REFS.get(ref);
      if (id === undefined) return undefined;
      const store = ctx.get('credentials');
      if (!store) throw new SafeError('credentials-unavailable', 'The Harness credentials service is unavailable.');
      const hit = await store.resolve(ref);
      if (!hit?.value) return undefined;
      validateKey(id, hit.value);
      return hit;
    },
    async readRecord() { return undefined; },
    async listRecords() { return []; },
  };
  const logger = {};
  for (const level of ['debug', 'info', 'warn', 'error']) {
    logger[level] = () => ctx.logger[level]('subscription-keys: native adapter diagnostic (details withheld)');
  }
  return ctx.extend({
    llm: facade,
    logger,
    get(key, ...args) {
      if (key === 'credentials') return credentials;
      return ctx.get(key, ...args);
    },
    inject(names, callback) {
      // Do not register native OAuth flows or its editable settings namespace.
      if (names.includes('authorization') || names.includes('settings')) return;
      return ctx.inject(names, callback);
    },
  });
}

export function createNativeLifecycle(ctx, native, { resolveQwenAccess } = {}) {
  let fiber;
  let owned = new Set();
  function preflight(raw) {
    const requested = Object.keys(raw.providers);
    if (requested.some(route => !ROUTES.has(route))) throw new SafeError('invalid-route', 'Only dedicated Coding Plan routes are permitted.');
    const occupied = new Set([
      ...ctx.llm.listProviders().map(entry => entry.id),
      ...ctx.llm.listConfigurableProviders().map(entry => entry.provider),
    ]);
    if (requested.some(route => occupied.has(route) && !owned.has(route))) throw new SafeError('route-conflict', 'A dedicated Coding Plan route is already configured by another plugin; the existing route was not changed.');
  }
  // Cordis keys plugin identity by apply, not by the object or display name.
  const plugin = {
    name: 'subscription-keys-native',
    Config: native.Config,
    inject: native.inject,
    apply(child, config) { return native.apply(scopedNativeContext(child, () => new Set(Object.keys(config.providers.get())), resolveQwenAccess), config); },
  };
  return {
    async start(raw) {
      preflight(raw);
      const candidate = ctx.plugin(plugin, raw);
      try { await candidate; fiber = candidate; owned = new Set(Object.keys(raw.providers)); }
      catch {
        await candidate.dispose().catch(() => {});
        throw new SafeError('native-unavailable', 'The native Coding Plan adapter could not be activated.');
      }
    },
    async update(raw) {
      preflight(raw);
      if (!fiber) throw new SafeError('native-unavailable', 'The native Coding Plan adapter is unavailable.');
      // noSave: the companion atomically persists only its own nonsecret settings.
      await fiber.update(raw, true);
      owned = new Set(Object.keys(raw.providers));
    },
    async stop() { if (fiber) await fiber.dispose(); fiber = undefined; owned.clear(); },
  };
}
