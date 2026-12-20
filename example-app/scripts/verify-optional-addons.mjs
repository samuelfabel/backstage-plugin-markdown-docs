/**
 * Proves that the optional addon libraries work when one of them is missing.
 *
 * The script moves `katex` out of `node_modules`, runs the typecheck, the
 * frontend build and the optional-addons test, then puts `katex` back.
 *
 * The test checks that a math block shows install guidance and that DBML,
 * whose library remains installed, still renders.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, renameSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const appRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const yarn = join(appRoot, '.yarn/releases/yarn-4.13.0.cjs');
const katexDir = join(appRoot, 'node_modules', 'katex');
const holdRoot = join(appRoot, 'node_modules', '.markdown-docs-verify');
const holdDir = join(holdRoot, 'katex');
const PACKAGE = 'katex';

function runYarn(args, env = {}) {
  console.log(`\n[verify-optional-addons] yarn ${args.join(' ')}`);
  const result = spawnSync(process.execPath, [yarn, ...args], {
    cwd: appRoot,
    env: { ...process.env, ...env },
    stdio: 'inherit',
  });
  if (result.status !== 0) {
    throw new Error(`yarn ${args.join(' ')} failed with code ${result.status}`);
  }
}

if (!existsSync(join(katexDir, 'package.json'))) {
  throw new Error(
    'katex is not installed. Run "yarn install" in example-app before this check.',
  );
}

mkdirSync(holdRoot, { recursive: true });
renameSync(katexDir, holdDir);

let failure;
try {
  if (existsSync(katexDir)) {
    throw new Error(`could not remove ${PACKAGE} from node_modules`);
  }
  console.log(
    `[verify-optional-addons] ${PACKAGE} is absent from node_modules`,
  );

  // CI=false keeps the build from treating the expected weak-import warning
  // for the missing package as an error.
  runYarn(['tsc']);
  runYarn(['workspace', 'app', 'build'], { CI: 'false' });
  runYarn(['workspace', 'app', 'test', 'optional-addons', '--runInBand'], {
    CI: 'true',
  });

  console.log(
    `[verify-optional-addons] PASS: built and tested without ${PACKAGE}; installed addons still render`,
  );
} catch (error) {
  failure = error;
} finally {
  if (existsSync(holdDir)) {
    renameSync(holdDir, katexDir);
  }
  rmSync(holdRoot, { recursive: true, force: true });
}

if (failure) {
  console.error(`[verify-optional-addons] FAIL: ${failure.message}`);
  process.exit(1);
}
