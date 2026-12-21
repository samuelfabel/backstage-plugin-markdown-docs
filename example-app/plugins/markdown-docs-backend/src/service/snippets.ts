import fs from 'fs/promises';
import path from 'path';

/** Maximum size of one included file. Larger files show an error instead. */
export const MAX_SNIPPET_BYTES = 256 * 1024;

const TOO_LARGE_ERROR = `File is too large (limit ${
  MAX_SNIPPET_BYTES / 1024
} KB).`;

export type SnippetResult = { content: string } | { error: string };
export type SnippetReader = (requestedPath: string) => Promise<SnippetResult>;

export type TreeFile = {
  path: string;
  content: () => Promise<Buffer>;
};

type SnippetSpec = {
  path: string;
  lines?: { start: number; end: number };
  section?: string;
};

/** Splits `path:start:end` or `path:section` into the path and selection. */
function parseSnippetSpec(raw: string): SnippetSpec | { error: string } {
  const spec = raw.trim();
  const range = /^(.*):(\d+):(\d+)$/.exec(spec);
  if (range) {
    const start = Number(range[2]);
    const end = Number(range[3]);
    if (start < 1 || end < 1) return { error: 'Snippet lines start at 1.' };
    if (end < start) return { error: 'Snippet line end is before start.' };
    return { path: range[1], lines: { start, end } };
  }

  const section = /^(.*):([A-Za-z][A-Za-z0-9_-]*)$/.exec(spec);
  if (section) return { path: section[1], section: section[2] };

  return { path: spec };
}

/**
 * Resolves a snippet path to a path relative to the documentation source root.
 *
 * Paths without a leading `/` resolve from the folder of `docPath`.
 * Paths with a leading `/` resolve from the documentation source root.
 * Any `..` that leaves the source root is an error.
 */
function resolveSnippetPath(
  docPath: string,
  snippetPath: string,
): { path: string } | { error: string } {
  const raw = snippetPath.trim().replace(/\\/g, '/');
  if (!raw || raw.includes('\0')) return { error: 'Invalid snippet path.' };
  if (/^[a-z][a-z0-9+.-]*:/i.test(raw)) {
    return { error: 'Use a path inside the documentation source, not a URL.' };
  }

  const doc = docPath.replace(/\\/g, '/').replace(/^\/+/, '');
  const segments = raw.startsWith('/')
    ? []
    : doc.split('/').slice(0, -1).filter(Boolean);

  for (const part of raw.split('/')) {
    if (!part || part === '.') continue;
    if (part === '..') {
      if (segments.length === 0) {
        return { error: 'Path leaves the documentation source.' };
      }
      segments.pop();
      continue;
    }
    segments.push(part);
  }

  if (segments.length === 0) {
    return { error: 'Snippet path points to a folder.' };
  }
  return { path: segments.join('/') };
}

const LANGUAGE_BY_EXTENSION: Record<string, string> = {
  js: 'js',
  mjs: 'js',
  cjs: 'js',
  jsx: 'jsx',
  ts: 'ts',
  mts: 'ts',
  cts: 'ts',
  tsx: 'tsx',
  py: 'python',
  py3: 'python',
  html: 'html',
  htm: 'html',
  xhtml: 'html',
  xml: 'xml',
  svg: 'svg',
  vue: 'vue',
  css: 'css',
  scss: 'scss',
  sass: 'sass',
  less: 'less',
  json: 'json',
  jsonc: 'json',
  json5: 'json',
  yaml: 'yaml',
  yml: 'yaml',
  sql: 'sql',
  java: 'java',
  c: 'c',
  h: 'c',
  cpp: 'cpp',
  cc: 'cpp',
  hpp: 'cpp',
  cs: 'cs',
  go: 'go',
  rs: 'rust',
  swift: 'swift',
  kt: 'kotlin',
  kts: 'kotlin',
  php: 'php',
  scala: 'scala',
  dart: 'dart',
  groovy: 'groovy',
  r: 'r',
  jl: 'julia',
  julia: 'julia',
  m: 'matlab',
  sh: 'bash',
  bash: 'bash',
  zsh: 'zsh',
  diff: 'diff',
  patch: 'diff',
  md: 'markdown',
  mdx: 'markdown',
  markdown: 'markdown',
};

/** Chooses the fence language for a file from its extension. */
function languageForPath(filePath: string): string {
  const parsed = parseSnippetSpec(filePath);
  const base = path.posix
    .basename('error' in parsed ? filePath : parsed.path)
    .toLowerCase();
  const dot = base.lastIndexOf('.');
  if (dot < 0) return 'text';
  return LANGUAGE_BY_EXTENSION[base.slice(dot + 1)] ?? 'text';
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fenceFor(content: string): string {
  let longest = 0;
  const runs = content.match(/`+/g) ?? [];
  for (const run of runs) longest = Math.max(longest, run.length);
  return '`'.repeat(Math.max(3, longest + 1));
}

function errorBlock(requestedPath: string, message: string): string {
  return [
    '',
    `<div class="markdown-docs-snippet-error"><strong>Snippet not included:</strong> <code>${escapeHtml(
      requestedPath,
    )}</code> - ${escapeHtml(message)}</div>`,
    '',
  ].join('\n');
}

const DIRECTIVE = /^\s*--8<--\s+(["'])(.+?)\1\s*$/;

/**
 * Replaces `--8<-- "path"` lines with fenced code blocks.
 *
 * The included text always becomes a code block, so Markdown files and snippet
 * directives inside an included file never run. Directives inside existing
 * fenced code blocks are ignored.
 */
export async function expandSnippets(
  markdown: string,
  read: SnippetReader,
): Promise<string> {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  const out: string[] = [];
  let fence: { char: string; len: number } | null = null;

  for (const line of lines) {
    if (fence) {
      out.push(line);
      if (new RegExp(`^\\s*${fence.char}{${fence.len},}\\s*$`).test(line)) {
        fence = null;
      }
      continue;
    }

    const open = /^\s*(`{3,}|~{3,})/.exec(line);
    if (open) {
      fence = { char: open[1][0], len: open[1].length };
      out.push(line);
      continue;
    }

    const directive = DIRECTIVE.exec(line);
    if (!directive) {
      out.push(line);
      continue;
    }

    const requestedPath = directive[2];
    const result = await read(requestedPath);
    if ('error' in result) {
      out.push(errorBlock(requestedPath, result.error));
      continue;
    }

    const content = result.content.replace(/\r\n?/g, '\n');
    const body = content.endsWith('\n') ? content.slice(0, -1) : content;
    const marker = fenceFor(content);
    out.push(`${marker}${languageForPath(requestedPath)}`, body, marker);
  }

  return out.join('\n');
}

function decodeSnippet(buf: Buffer): SnippetResult {
  if (buf.length > MAX_SNIPPET_BYTES) return { error: TOO_LARGE_ERROR };
  if (buf.includes(0)) {
    return { error: 'File looks binary. Only text files can be included.' };
  }
  return { content: buf.toString('utf8') };
}

const SECTION_MARKER = /--8<--\s+\[(?:start|end):[A-Za-z][A-Za-z0-9_-]*\]/i;

function selectSection(lines: string[], section: string): SnippetResult {
  const startMarker = new RegExp(`--8<--\\s+\\[start:${section}\\]`, 'i');
  const endMarker = new RegExp(`--8<--\\s+\\[end:${section}\\]`, 'i');
  const start = lines.findIndex(line => startMarker.test(line));
  if (start === -1) return { error: `Section "${section}" not found.` };
  const end = lines.findIndex(
    (line, index) => index > start && endMarker.test(line),
  );
  if (end === -1) {
    return { error: `Section "${section}" has no end marker.` };
  }
  return {
    content: lines
      .slice(start + 1, end)
      .filter(line => !SECTION_MARKER.test(line))
      .join('\n'),
  };
}

function applySelection(content: string, spec: SnippetSpec): SnippetResult {
  if (!spec.lines && !spec.section) return { content };

  const lines = content.replace(/\r\n?/g, '\n').split('\n');
  if (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();

  if (spec.section) return selectSection(lines, spec.section);
  if (!spec.lines) return { content };

  const { start, end } = spec.lines;
  if (start > lines.length) {
    return { error: 'Snippet line range is outside the file.' };
  }
  return {
    content: lines
      .slice(start - 1, Math.min(end, lines.length))
      .join('\n'),
  };
}

function createSnippetReader(
  docPath: string,
  readFile: (relativePath: string) => Promise<SnippetResult>,
): SnippetReader {
  return async requestedPath => {
    const spec = parseSnippetSpec(requestedPath);
    if ('error' in spec) return spec;
    const resolved = resolveSnippetPath(docPath, spec.path);
    if ('error' in resolved) return resolved;
    const raw = await readFile(resolved.path);
    if ('error' in raw) return raw;
    return applySelection(raw.content, spec);
  };
}

async function readLocalFile(
  root: string,
  relativePath: string,
): Promise<SnippetResult> {
  try {
    const realRoot = await fs.realpath(root);
    const target = await fs.realpath(path.resolve(root, relativePath));
    if (!target.startsWith(realRoot + path.sep)) {
      return { error: 'Path leaves the documentation source.' };
    }
    const info = await fs.stat(target);
    if (!info.isFile()) return { error: 'Path is not a file.' };
    if (info.size > MAX_SNIPPET_BYTES) return { error: TOO_LARGE_ERROR };
    return decodeSnippet(await fs.readFile(target));
  } catch (err: any) {
    if (err?.code === 'ENOENT' || err?.code === 'ENOTDIR') {
      return { error: 'File not found.' };
    }
    return { error: 'Could not read the file.' };
  }
}

/** Reads snippets from a local documentation source folder. */
export function createLocalSnippetReader(
  root: string,
  docPath: string,
): SnippetReader {
  return createSnippetReader(docPath, relativePath =>
    readLocalFile(root, relativePath),
  );
}

/** Reads snippets from a remote source file tree. */
export function createTreeSnippetReader(
  files: TreeFile[],
  docPath: string,
): SnippetReader {
  const byPath = new Map(
    files.map(file => [file.path.replace(/^\/+/, ''), file]),
  );
  return createSnippetReader(docPath, async relativePath => {
    const file = byPath.get(relativePath);
    if (!file) return { error: 'File not found.' };
    try {
      return decodeSnippet(await file.content());
    } catch {
      return { error: 'Could not read the file.' };
    }
  });
}

/** Reader used when the source is a single remote Markdown file. */
export const unsupportedSnippetReader: SnippetReader = async () => ({
  error:
    'Snippets are not available for a single remote Markdown file. Use a documentation folder or file tree.',
});
