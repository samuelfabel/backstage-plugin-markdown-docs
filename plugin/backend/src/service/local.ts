import fs from 'fs/promises';
import path from 'path';

export type LocalSource = { root: string; file?: string };

function isMarkdown(file: string): boolean {
  return /\.(md|mdx|ipynb)$/i.test(file);
}

/**
 * Reads a local source: a directory, or a single Markdown or notebook file.
 * Returns undefined when `source` is a URL for a remote reader.
 */
export function localSource(source: string): LocalSource | undefined {
  const target = source.startsWith('file://')
    ? decodeURIComponent(source.slice('file://'.length))
    : source;
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(target)) return undefined;
  return isMarkdown(target)
    ? { root: path.dirname(target), file: path.basename(target) }
    : { root: target };
}

/** Lists the Markdown and notebook files under `root`, as paths relative to `root`. */
export async function listMarkdownFiles(root: string): Promise<string[]> {
  const found: string[] = [];

  async function walk(dir: string, prefix: string): Promise<void> {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
      const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        await walk(path.join(dir, entry.name), relative);
      } else if (isMarkdown(entry.name)) {
        found.push(relative);
      }
    }
  }

  await walk(root, '');
  return found.sort();
}

/**
 * Reads one source file from `root`. Returns undefined when the path escapes
 * `root` or the file is missing. This also reads non-Markdown files such as
 * images.
 */
export async function readSourceFile(
  root: string,
  relativePath: string,
): Promise<Buffer | undefined> {
  const target = path.resolve(root, relativePath);
  const base = path.resolve(root);
  if (target !== base && !target.startsWith(base + path.sep)) return undefined;
  try {
    return await fs.readFile(target);
  } catch (err: any) {
    if (err?.code === 'ENOENT') return undefined;
    throw err;
  }
}
