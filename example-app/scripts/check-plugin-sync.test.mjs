import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { differences, listFiles, mirror, read } from './check-plugin-sync.mjs';

function makeTree(files) {
  const root = mkdtempSync(join(tmpdir(), 'check-plugin-sync-'));
  for (const [path, content] of Object.entries(files)) {
    const full = join(root, path);
    mkdirSync(join(full, '..'), { recursive: true });
    writeFileSync(full, content);
  }
  return root;
}

function remove(root) {
  rmSync(root, { recursive: true, force: true });
}

test('listFiles skips node_modules, dist and package-lock.json', t => {
  const root = makeTree({
    'node_modules/dep/index.js': 'x',
    'dist/bundle.js': 'x',
    'package-lock.json': '{}',
    'src/a.ts': 'x',
    'src/nested/b.ts': 'x',
  });
  t.after(() => remove(root));
  assert.deepEqual(listFiles(root), ['src/a.ts', 'src/nested/b.ts']);
});

test('read compares JSON by value', t => {
  const root = makeTree({
    'one.json': '{"b": 1, "a": 2}',
    'two.json': '{"a": 2, "b": 1}',
  });
  t.after(() => remove(root));
  assert.equal(read(join(root, 'one.json')), read(join(root, 'two.json')));
});

test('differences lists missing, extra and changed files', t => {
  const source = makeTree({
    'src/changed.ts': 'old',
    'src/good.ts': 'same',
    'src/gone.ts': 'old',
  });
  const target = makeTree({
    'src/changed.ts': 'new',
    'src/extra.ts': 'extra',
    'src/good.ts': 'same',
  });
  t.after(() => {
    remove(source);
    remove(target);
  });
  assert.deepEqual(differences(source, target), [
    'different content: src/changed.ts',
    'missing in the app: src/gone.ts',
    'only in the app: src/extra.ts',
  ]);
});

test('mirror copies files and removes files only in the target', t => {
  const source = makeTree({ 'src/a.ts': 'new', 'src/sub/b.ts': 'nested' });
  const target = makeTree({
    'src/a.ts': 'old',
    'src/old.ts': 'old',
  });
  t.after(() => {
    remove(source);
    remove(target);
  });
  mirror(source, target);
  assert.equal(read(join(target, 'src/a.ts')), 'new');
  assert.equal(read(join(target, 'src/sub/b.ts')), 'nested');
  assert.equal(listFiles(target).includes('src/old.ts'), false);
});
