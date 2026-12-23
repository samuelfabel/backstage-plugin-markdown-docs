/**
 * The plugin workspaces live in ../plugin, outside this app folder. Node,
 * TypeScript, Jest and webpack look for node_modules next to the plugin source
 * files, so point plugin/frontend/node_modules and plugin/backend/node_modules
 * at the app's node_modules.
 */
import {
  existsSync,
  lstatSync,
  readlinkSync,
  symlinkSync,
  unlinkSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const appRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const modules = resolve(appRoot, 'node_modules');

if (!existsSync(modules)) {
  process.exit(0);
}

for (const plugin of ['plugin/frontend', 'plugin/backend']) {
  const dir = resolve(appRoot, '..', plugin);
  if (!existsSync(dir)) continue;
  const link = join(dir, 'node_modules');
  let current;
  try {
    current = lstatSync(link);
  } catch {
    // Not there yet.
  }
  if (current?.isSymbolicLink?.()) {
    if (resolve(dirname(link), readlinkSync(link)) === modules) continue;
    unlinkSync(link);
  } else if (current) {
    // A real folder: leave it alone.
    continue;
  }
  symlinkSync(modules, link, 'junction');
}
