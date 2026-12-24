import { execFile } from 'child_process';
import { promisify } from 'util';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

const execFileAsync = promisify(execFile);

const scriptPath = fileURLToPath(
  new URL('../../../scripts/link-plugin-node-modules.mjs', import.meta.url),
);

describe('link-plugin-node-modules', () => {
  let root: string;

  beforeEach(async () => {
    root = await fs.mkdtemp(path.join(os.tmpdir(), 'link-plugin-'));
  });

  afterEach(async () => {
    await fs.rm(root, { recursive: true, force: true });
  });

  it('creates a link from plugin/node_modules to the app node_modules', async () => {
    const appDir = path.join(root, 'app');
    const pluginDir = path.join(root, 'plugin');
    await fs.mkdir(appDir, { recursive: true });
    await fs.mkdir(path.join(appDir, 'node_modules'));
    await fs.mkdir(pluginDir, { recursive: true });

    await execFileAsync(process.execPath, [scriptPath], {
      cwd: appDir,
    });

    const linkPath = path.join(pluginDir, 'node_modules');
    const stats = await fs.lstat(linkPath);
    expect(stats.isSymbolicLink()).toBe(true);
    const target = await fs.readlink(linkPath);
    expect(target).toBe(path.join(appDir, 'node_modules'));
  });
});
