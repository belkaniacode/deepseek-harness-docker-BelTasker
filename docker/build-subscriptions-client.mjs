import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const plugin = resolve(root, 'plugins/subscriptions-upstream');
const result = spawnSync(process.argv[2] ?? 'esbuild', [
  resolve(plugin, 'lib/client/index.js'), '--bundle', '--format=cjs', '--platform=browser',
  '--external:react', '--external:react/*', '--external:react-dom',
  '--external:@deepseek-ai/*',
  '--banner:js=window.__ModuleLoader__.load({ id: "dsh-plugin-subscriptions", factory: (require) => { var module = { exports: {} }; var exports = module.exports;',
  '--footer:js=return module.exports; } });',
  `--outfile=${resolve(plugin, 'lib/client.js')}`,
], { cwd: root, stdio: 'inherit' });
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
