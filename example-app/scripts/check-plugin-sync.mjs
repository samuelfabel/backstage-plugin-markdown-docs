/**
 * The app runs copies of the plugin packages in this repository, so the copies
 * can go stale. This compares them.
 *
 *   node scripts/check-plugin-sync.mjs         exit 1 when a copy differs
 *   node scripts/check-plugin-sync.mjs --fix   copy the repo plugin into the app
 */
import {
  copyFileSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
} from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const appRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const fix = process.argv.includes('--fix');

// Repo plugin folder -> the app copy of it.
const pairs = [
  ['../plugin/frontend', 'plugins/markdown-docs'],
  ['../plugin/backend', 'plugins/markdown-docs-backend'],
  ['../plugin/addons/drawio', 'plugins/markdown-docs-drawio'],
  ['../plugin/addons/likec4', 'plugins/markdown-docs-likec4'],
];

// Not plugin source: install and build output.
const skipped = new Set(['node_modules', 'dist', 'package-lock.json']);

export function listFiles(root) {
  const files = [];
  const walk = current => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      if (skipped.has(entry.name)) continue;
      const path = join(current, entry.name);
      if (entry.isDirectory()) walk(path);
      else files.push(relative(root, path));
    }
  };
  walk(root);
  return files.sort();
}

// Yarn writes the workspace package.json again on install, with another key
// order. Compare JSON by value, so that alone is not a difference.
export function read(path) {
  const text = readFileSync(path, 'utf8');
  if (!path.endsWith('.json')) return text;
  try {
    return JSON.stringify(sortKeys(JSON.parse(text)));
  } catch {
    return text;
  }
}

export function sortKeys(value) {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map(key => [key, sortKeys(value[key])]),
    );
  }
  return value;
}

export function differences(source, target) {
  const targetFiles = new Set(listFiles(target));
  const problems = [];

  for (const file of listFiles(source)) {
    if (!targetFiles.delete(file)) problems.push(`missing in the app: ${file}`);
    else if (read(join(source, file)) !== read(join(target, file))) {
      problems.push(`different content: ${file}`);
    }
  }
  for (const extra of targetFiles) problems.push(`only in the app: ${extra}`);
  return problems;
}

export function mirror(source, target) {
  mkdirSync(target, { recursive: true });
  const keep = new Set(listFiles(source));
  for (const file of listFiles(target)) {
    if (!keep.has(file)) rmSync(join(target, file));
  }
  for (const file of keep) {
    mkdirSync(dirname(join(target, file)), { recursive: true });
    copyFileSync(join(source, file), join(target, file));
  }
}

function run() {
  let failed = false;

  for (const [sourcePath, targetPath] of pairs) {
    const source = resolve(appRoot, sourcePath);
    const target = resolve(appRoot, targetPath);
    if (fix) mirror(source, target);

    const problems = differences(source, target);
    if (problems.length === 0) {
      if (fix) console.log(`[markdown-docs] synced ${targetPath}`);
      continue;
    }

    failed = true;
    console.error(
      `[markdown-docs] ${targetPath} ${
        fix ? 'did not sync from' : 'is out of date with'
      } ${sourcePath}:`,
    );
    for (const problem of problems) {
      console.error(`  - ${problem}`);
    }
  }

  if (failed) {
    if (!fix) {
      console.error(
        '[markdown-docs] Run "yarn sync:plugins" to copy the repo plugin into the app.',
      );
    }
    process.exit(1);
  }

  if (!fix) {
    console.log('[markdown-docs] app plugin copies match the repo plugin');
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  run();
}
