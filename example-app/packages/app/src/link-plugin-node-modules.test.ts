import fs from 'fs/promises';
import os from 'os';
import path from 'path';

describe('link-plugin-node-modules', () => {
  let root: string;

  beforeAll(async () => {
    root = await fs.mkdtemp(path.join(os.tmpdir(), 'link-plugin-'));
  });

  afterAll(async () => {
    await fs.rm(root, { recursive: true, force: true });
  });

  it('creates a link from plugin/node_modules to the app node_modules', async () => {
    const appDir = path.join(root, 'app');
    const pluginDir = path.join(root, 'plugin');
    await fs.mkdir(appDir, { recursive: true });
    await fs.mkdir(path.join(appDir, 'node_modules'));
    await fs.mkdir(pluginDir, { recursive: true });

    const prevCwd = process.cwd();
    process.chdir(appDir);
    await import('../../../scripts/link-plugin-node-modules.mjs');
    process.chdir(prevCwd);

    const linkPath = path.join(pluginDir, 'node_modules');
    const stats = await fs.lstat(linkPath);
    expect(stats.isSymbolicLink()).toBe(true);
    const target = await fs.readlink(linkPath);
    expect(target).toBe(path.join(appDir, 'node_modules'));
  });
});
