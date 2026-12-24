/**
 * The plugin workspaces live in ../plugin, outside this app folder. Node,
 * TypeScript, Jest and webpack look for node_modules next to the plugin source
 * files, so point plugin/node_modules at the app's node_modules.
 */
import { existsSync, rmSync, symlinkSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const appRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const modules = resolve(appRoot, 'node_modules');
const link = resolve(appRoot, '..', 'plugin', 'node_modules');

if (!existsSync(modules)) {
  process.exit(0);
}

rmSync(link, { recursive: true, force: true });
symlinkSync(modules, link, 'junction');
