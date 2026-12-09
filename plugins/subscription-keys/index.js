import * as native from '@deepseek-ai/dsh-llm-pi-ai';
import { createController, fetchRoute, resolveSettingsPath, SettingsStore } from './core.js';
import { createNativeLifecycle } from './lifecycle.js';
import { createQwenController } from './qwen-auth.js';

export const name = 'subscription-keys';
export const inject = ['llm', 'credentials'];

export async function apply(ctx) {
  let qwen;
  const lifecycle = createNativeLifecycle(ctx, native, {
    resolveQwenAccess: () => qwen.getAccessToken(),
  });
  let keyConfig = { providers: {} };
  let qwenConfig = { providers: {} };
  let updates = Promise.resolve();
  const update = (kind, config) => {
    const pending = updates.then(async () => {
      const nextKeys = kind === 'keys' ? config : keyConfig;
      const nextQwen = kind === 'qwen' ? config : qwenConfig;
      await lifecycle.update({ providers: { ...nextKeys.providers, ...nextQwen.providers } });
      keyConfig = nextKeys;
      qwenConfig = nextQwen;
    });
    updates = pending.catch(() => {});
    return pending;
  };
  await lifecycle.start({ providers: {} });
  qwen = createQwenController({
    credentials: () => ctx.get('credentials'),
    onConfig: config => update('qwen', config),
  });
  const controller = createController({
    credentials: () => ctx.get('credentials'),
    store: new SettingsStore(resolveSettingsPath(ctx)),
    lifecycle: { start: config => update('keys', config), update: config => update('keys', config), stop: () => lifecycle.stop() },
  });
  await controller.initialize();
  await qwen.initialize();
  ctx.inject(['connection'], child => {
    const connection = child.get('connection');
    for (const action of ['status', 'save', 'remove', 'test']) {
      child.effect(() => connection.fetch.register(fetchRoute(action, controller)), `subscription-keys: ${action}`);
    }
    for (const action of ['status', 'start', 'poll', 'cancel', 'models', 'remove']) {
      child.effect(() => connection.fetch.register(fetchRoute(action, qwen, 'subscriptions-qwen')), `subscription-qwen: ${action}`);
    }
  });
}
