/**
 * The plugin workspaces live in ../plugin, outside this app folder. Node,
 * TypeScript, Jest and webpack look for node_modules next to the plugin source
 * files, so point plugin/node_modules at the app's node_modules.
 */
import { rmSync, symlinkSync } from 'node:fs';
import { resolve } from 'node:path';

const appRoot = process.cwd();
const modules = resolve(appRoot, 'node_modules');
const link = resolve(appRoot, '..', 'plugin', 'node_modules');

rmSync(link, { recursive: true, force: true });
symlinkSync(modules, link, 'junction');
