import fs from 'fs/promises';
import path from 'path';

/** Maximum size of one included file. Larger files show an error instead. */
export const MAX_SNIPPET_BYTES = 256 * 1024;

/** Maximum nesting depth for Markdown transclusion. */
export const MAX_SNIPPET_DEPTH = 8;

const TOO_LARGE_ERROR = `File is too large (limit ${
  MAX_SNIPPET_BYTES / 1024
} KB).`;

export type SnippetResult = { content: string; path?: string } | { error: string };
export type SnippetReader = (
  requestedPath: string,
  docPath?: string,
) => Promise<SnippetResult>;

export type BinaryResult = { data: Buffer } | { error: string };
export type BinaryReader = (relativePath: string) => Promise<BinaryResult>;

export type TreeFile = {
  path: string;
  content: () => Promise<Buffer>;
};

export type ExpandSnippetsOptions = {
  /** Path of the host document, relative to the documentation source. */
  docPath?: string;
  /** Reads binary files such as images. Used by the `b64` filter. */
  readBinary?: BinaryReader;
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

function errorBlock(
  requestedPath: string,
  message: string,
  label = 'Snippet not included',
): string {
  return [
    '',
    `<div class="markdown-docs-snippet-error"><strong>${escapeHtml(
      label,
    )}:</strong> <code>${escapeHtml(
      requestedPath,
    )}</code> - ${escapeHtml(message)}</div>`,
    '',
  ].join('\n');
}

const DIAGRAM_FILE_LANGUAGES = new Set(['drawio', 'likec4']);

type FenceFileOption = { info: string; path: string };

/** Reads a `file="path"` option from a fenced block info string. */
function parseFenceFileOption(info: string): FenceFileOption | null {
  const match = /(?:^|\s)file=(?:"([^"]+)"|'([^']+)'|([^\s]+))/.exec(info);
  if (!match) return null;
  const filePath = (match[1] ?? match[2] ?? match[3] ?? '').trim();
  if (!filePath) return null;
  const rest = `${info.slice(0, match.index)} ${info.slice(
    match.index + match[0].length,
  )}`
    .replace(/\s+/g, ' ')
    .trim();
  return { info: rest, path: filePath };
}

const DIRECTIVE = /^\s*--8<--\s+(["'])(.+?)\1\s*(?:\|(.*))?$/;
const KNOWN_FILTERS = new Set(['markdown', 'b64', 'striphtml']);

type SnippetDirective = { requestedPath: string; filters: string[] };

function parseDirective(line: string): SnippetDirective | null {
  const match = DIRECTIVE.exec(line);
  if (!match) return null;
  return {
    requestedPath: match[2],
    filters: (match[3] ?? '')
      .split('|')
      .map(part => part.trim().toLowerCase())
      .filter(Boolean),
  };
}

function splitUrlSuffix(value: string): { target: string; rest: string } {
  const hash = value.indexOf('#');
  const query = value.indexOf('?');
  let cut = -1;
  if (hash !== -1) cut = hash;
  if (query !== -1 && (cut === -1 || query < cut)) cut = query;
  if (cut === -1) return { target: value, rest: '' };
  return { target: value.slice(0, cut), rest: value.slice(cut) };
}

function dirnamePosix(value: string): string {
  const normalized = value.replace(/\\/g, '/').replace(/^\/+/, '');
  const index = normalized.lastIndexOf('/');
  return index === -1 ? '' : normalized.slice(0, index);
}

function normalizePosix(value: string): string {
  const parts: string[] = [];
  for (const segment of value.replace(/\\/g, '/').split('/')) {
    if (!segment || segment === '.') continue;
    if (segment === '..') {
      if (parts.length > 0 && parts[parts.length - 1] !== '..') {
        parts.pop();
      } else {
        parts.push('..');
      }
      continue;
    }
    parts.push(segment);
  }
  return parts.join('/');
}

function relativePosix(fromDir: string, target: string): string {
  const from = fromDir ? fromDir.split('/') : [];
  const to = target.split('/');
  let common = 0;
  while (
    common < from.length &&
    common < to.length &&
    from[common] === to[common]
  ) {
    common += 1;
  }
  return [
    ...Array.from({ length: from.length - common }, () => '..'),
    ...to.slice(common),
  ].join('/') || '.';
}

/**
 * Converts a relative URL from an included file so it resolves from the host
 * document instead.
 */
function convertRelativeUrl(
  url: string,
  fromPath: string,
  toPath: string,
): string {
  if (
    !url ||
    url.startsWith('#') ||
    url.startsWith('/') ||
    url.startsWith('?') ||
    /^[a-z][a-z0-9+.-]*:/i.test(url)
  ) {
    return url;
  }
  const { target, rest } = splitUrlSuffix(url);
  if (!target) return url;
  const fromDir = dirnamePosix(fromPath);
  const resolved = normalizePosix(fromDir ? `${fromDir}/${target}` : target);
  if (resolved.startsWith('..')) return url;
  const toDir = dirnamePosix(toPath);
  return `${relativePosix(toDir, resolved)}${rest}`;
}

function mapMarkdownText(
  source: string,
  transform: (text: string) => string,
): string {
  const lines = source.split('\n');
  let fence: { char: string; len: number } | null = null;
  return lines
    .map(line => {
      if (fence) {
        if (new RegExp(`^\\s*${fence.char}{${fence.len},}\\s*$`).test(line)) {
          fence = null;
        }
        return line;
      }
      const open = /^\s*(`{3,}|~{3,})/.exec(line);
      if (open) {
        fence = { char: open[1][0], len: open[1].length };
        return line;
      }
      return line
        .split(/(`+[^`]*`+)/g)
        .map((part, index) => (index % 2 === 0 ? transform(part) : part))
        .join('');
    })
    .join('\n');
}

function rewriteRelativeUrls(
  content: string,
  fromPath: string,
  toPath: string,
): string {
  if (!fromPath || fromPath === toPath) return content;
  return mapMarkdownText(content, segment => {
    let result = segment.replace(
      /(!?\[[^\]]*\]\(\s*)([^)\s]+)([^)]*\))/g,
      (_match, prefix: string, url: string, suffix: string) =>
        `${prefix}${convertRelativeUrl(url, fromPath, toPath)}${suffix}`,
    );
    result = result.replace(
      /^(\s*\[[^\]]+\]:\s*)(\S+)/,
      (_match, prefix: string, url: string) =>
        `${prefix}${convertRelativeUrl(url, fromPath, toPath)}`,
    );
    result = result.replace(
      /(\s(?:href|src)\s*=\s*)(["'])([^"']*)\2/gi,
      (_match, prefix: string, quote: string, url: string) =>
        `${prefix}${quote}${convertRelativeUrl(url, fromPath, toPath)}${quote}`,
    );
    return result;
  });
}

/** Removes HTML comments and `on*` attributes, like pymdownx.striphtml. */
function stripHtml(content: string): string {
  let result = content.replace(/<!--[\s\S]*?-->/g, '');
  let previous = '';
  while (result !== previous) {
    previous = result;
    result = result
      .replace(
        /(<[a-zA-Z][^>]*?)\s+on[a-zA-Z0-9_-]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi,
        '$1',
      )
      .replace(/(<[a-zA-Z][^>]*?)\s+on[a-zA-Z0-9_-]+(?=[\s/>])/gi, '$1');
  }
  return result;
}

// SVG data URIs can carry scripts and active content. The renderer rejects
// them, so the b64 filter embeds only raster images.
const IMAGE_MIME: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
};

const NO_BINARY_READER: BinaryReader = async () => ({
  error: 'Image embedding needs a documentation folder or file tree.',
});

async function replaceAsync(
  input: string,
  regex: RegExp,
  replacer: (match: RegExpExecArray) => Promise<string>,
): Promise<string> {
  regex.lastIndex = 0;
  const matches: RegExpExecArray[] = [];
  let match: RegExpExecArray | null;
  while ((match = regex.exec(input))) matches.push(match);
  if (matches.length === 0) return input;
  let output = '';
  let last = 0;
  for (const item of matches) {
    output += input.slice(last, item.index);
    output += await replacer(item);
    last = item.index + item[0].length;
  }
  return output + input.slice(last);
}

type EmbedError = { path: string; message: string };

async function embedOneImage(
  url: string,
  docPath: string,
  readBinary: BinaryReader,
): Promise<{ url: string } | { error: string }> {
  if (
    !url ||
    url.startsWith('#') ||
    url.startsWith('//') ||
    /^[a-z][a-z0-9+.-]*:/i.test(url)
  ) {
    return { url };
  }
  const { target, rest } = splitUrlSuffix(url);
  if (!target) return { url };
  const resolved = resolveSnippetPath(docPath, target);
  if ('error' in resolved) return { error: resolved.error };
  const mime = IMAGE_MIME[path.posix.extname(resolved.path).toLowerCase()];
  if (!mime) return { error: 'Unsupported image type for base64.' };
  const result = await readBinary(resolved.path);
  if ('error' in result) return { error: result.error };
  if (result.data.length > MAX_SNIPPET_BYTES) return { error: TOO_LARGE_ERROR };
  return {
    url: `data:${mime};base64,${result.data.toString('base64')}${rest}`,
  };
}

async function embedImages(
  content: string,
  docPath: string,
  readBinary: BinaryReader,
  errors: EmbedError[],
): Promise<string> {
  let output = await replaceAsync(
    content,
    /(!\[[^\]]*\]\(\s*)([^)\s]+)([^)]*\))/g,
    async match => {
      const result = await embedOneImage(match[2], docPath, readBinary);
      if ('error' in result) {
        errors.push({ path: match[2], message: result.error });
        return match[0];
      }
      return `${match[1]}${result.url}${match[3]}`;
    },
  );
  output = await replaceAsync(
    output,
    /(<img\b[^>]*?\bsrc\s*=\s*)(["'])([^"']+)\2([^>]*>)/gi,
    async match => {
      const result = await embedOneImage(match[3], docPath, readBinary);
      if ('error' in result) {
        errors.push({ path: match[3], message: result.error });
        return match[0];
      }
      return `${match[1]}${match[2]}${result.url}${match[2]}${match[4]}`;
    },
  );
  return output;
}

type ExpandContext = {
  hostDocPath?: string;
  currentDocPath?: string;
  readBinary: BinaryReader;
  stack: string[];
  depth: number;
};

function normalizePathKey(value: string): string {
  return value.replace(/\\/g, '/').replace(/^\/+/, '');
}

async function expandMarkdown(
  markdown: string,
  read: SnippetReader,
  ctx: ExpandContext,
): Promise<string> {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  const out: string[] = [];
  let fence: { char: string; len: number } | null = null;

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (fence) {
      out.push(line);
      if (new RegExp(`^\\s*${fence.char}{${fence.len},}\\s*$`).test(line)) {
        fence = null;
      }
      continue;
    }

    const open = /^(\s*)(`{3,}|~{3,})(.*)$/.exec(line);
    if (open) {
      const indent = open[1];
      const marker = open[2];
      const info = open[3].trim();
      const language = info.split(/\s+/)[0].toLowerCase();
      if (DIAGRAM_FILE_LANGUAGES.has(language)) {
        const fileOption = parseFenceFileOption(info);
        if (fileOption) {
          const closer = new RegExp(`^\\s*${marker[0]}{${marker.length},}\\s*$`);
          let end = -1;
          for (let next = index + 1; next < lines.length; next += 1) {
            if (closer.test(lines[next])) {
              end = next;
              break;
            }
          }
          if (end === -1) {
            out.push(
              errorBlock(
                fileOption.path,
                'The fence has no closing line.',
                'Diagram file not included',
              ),
            );
            break;
          }
          const result = await read(fileOption.path, ctx.currentDocPath);
          if ('error' in result) {
            out.push(
              errorBlock(
                fileOption.path,
                result.error,
                'Diagram file not included',
              ),
            );
          } else {
            const content = result.content.replace(/\r\n?/g, '\n');
            const body = content.endsWith('\n')
              ? content.slice(0, -1)
              : content;
            const fenceMarker = fenceFor(content);
            out.push(
              `${indent}${fenceMarker}${fileOption.info}`,
              body,
              `${indent}${fenceMarker}`,
            );
          }
          index = end;
          continue;
        }
      }

      fence = { char: marker[0], len: marker.length };
      out.push(line);
      continue;
    }

    const directive = parseDirective(line);
    if (!directive) {
      out.push(line);
      continue;
    }

    const { requestedPath, filters } = directive;
    const unknown = filters.find(filter => !KNOWN_FILTERS.has(filter));
    if (unknown) {
      out.push(
        errorBlock(requestedPath, `Unknown snippet filter "${unknown}".`),
      );
      continue;
    }
    const transclude = filters.includes('markdown');
    const strip = filters.includes('striphtml');
    const embed = filters.includes('b64');
    if (!transclude && (strip || embed)) {
      const names = [strip ? '"striphtml"' : '', embed ? '"b64"' : '']
        .filter(Boolean)
        .join(' and ');
      out.push(
        errorBlock(
          requestedPath,
          `The ${names} filter needs the "markdown" filter.`,
        ),
      );
      continue;
    }

    const result = await read(requestedPath, ctx.currentDocPath);
    if ('error' in result) {
      out.push(errorBlock(requestedPath, result.error));
      continue;
    }

    const content = result.content.replace(/\r\n?/g, '\n');

    if (!transclude) {
      const body = content.endsWith('\n') ? content.slice(0, -1) : content;
      const marker = fenceFor(content);
      out.push(`${marker}${languageForPath(requestedPath)}`, body, marker);
      continue;
    }

    if (ctx.depth >= MAX_SNIPPET_DEPTH) {
      out.push(
        errorBlock(
          requestedPath,
          `Snippet nesting is too deep (limit ${MAX_SNIPPET_DEPTH}).`,
        ),
      );
      continue;
    }

    const resolvedPath = result.path;
    const resolvedKey = resolvedPath ? normalizePathKey(resolvedPath) : undefined;
    if (resolvedKey && ctx.stack.includes(resolvedKey)) {
      out.push(
        errorBlock(
          requestedPath,
          `Snippet cycle detected: ${resolvedKey}`,
        ),
      );
      continue;
    }

    let included = content;
    if (strip) included = stripHtml(included);
    const embedErrors: EmbedError[] = [];
    if (embed) {
      included = await embedImages(
        included,
        resolvedPath ?? ctx.currentDocPath ?? '',
        ctx.readBinary,
        embedErrors,
      );
    }
    if (resolvedPath && ctx.hostDocPath) {
      included = rewriteRelativeUrls(included, resolvedPath, ctx.hostDocPath);
    }
    const nested = await expandMarkdown(included, read, {
      ...ctx,
      currentDocPath: resolvedPath ?? ctx.currentDocPath,
      depth: ctx.depth + 1,
      stack: resolvedKey ? [...ctx.stack, resolvedKey] : ctx.stack,
    });
    out.push(nested);
    for (const embedError of embedErrors) {
      out.push(errorBlock(embedError.path, embedError.message));
    }
  }

  return out.join('\n');
}

/**
 * Replaces `--8<-- "path"` lines with fenced code blocks.
 *
 * Filters after the path change the include:
 * - `markdown` transcludes the file as Markdown instead of a code block.
 *   Nested snippet directives run, relative URLs resolve from the host
 *   document, cycles and deep nesting show an error, and the depth is limited.
 * - `b64` embeds relative raster images (PNG, JPEG, GIF, WebP) in
 *   transcluded Markdown as data URIs. SVG references stay unchanged.
 * - `striphtml` removes HTML comments and `on*` attributes from transcluded
 *   Markdown.
 *
 * Without `markdown`, the included text always becomes a code block, so
 * Markdown files and snippet directives inside an included file never run.
 * Directives inside existing fenced code blocks are ignored.
 */
export async function expandSnippets(
  markdown: string,
  read: SnippetReader,
  options: ExpandSnippetsOptions = {},
): Promise<string> {
  const hostKey = options.docPath ? normalizePathKey(options.docPath) : undefined;
  return expandMarkdown(markdown, read, {
    hostDocPath: options.docPath,
    currentDocPath: options.docPath,
    readBinary: options.readBinary ?? NO_BINARY_READER,
    stack: hostKey ? [hostKey] : [],
    depth: 0,
  });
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
  return async (requestedPath, baseDocPath) => {
    const spec = parseSnippetSpec(requestedPath);
    if ('error' in spec) return spec;
    const resolved = resolveSnippetPath(baseDocPath ?? docPath, spec.path);
    if ('error' in resolved) return resolved;
    const raw = await readFile(resolved.path);
    if ('error' in raw) return raw;
    const selected = applySelection(raw.content, spec);
    if ('error' in selected) return selected;
    return { content: selected.content, path: resolved.path };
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

/** Reads binary files from a local source folder for the `b64` filter. */
export function createLocalBinaryReader(root: string): BinaryReader {
  return async relativePath => {
    try {
      const realRoot = await fs.realpath(root);
      const target = await fs.realpath(path.resolve(root, relativePath));
      if (!target.startsWith(realRoot + path.sep)) {
        return { error: 'Path leaves the documentation source.' };
      }
      const info = await fs.stat(target);
      if (!info.isFile()) return { error: 'Path is not a file.' };
      if (info.size > MAX_SNIPPET_BYTES) return { error: TOO_LARGE_ERROR };
      return { data: await fs.readFile(target) };
    } catch (err: any) {
      if (err?.code === 'ENOENT' || err?.code === 'ENOTDIR') {
        return { error: 'File not found.' };
      }
      return { error: 'Could not read the file.' };
    }
  };
}

/** Reads binary files from a remote file tree for the `b64` filter. */
export function createTreeBinaryReader(files: TreeFile[]): BinaryReader {
  const byPath = new Map(
    files.map(file => [file.path.replace(/^\/+/, ''), file]),
  );
  return async relativePath => {
    const file = byPath.get(relativePath);
    if (!file) return { error: 'File not found.' };
    try {
      const data = await file.content();
      if (data.length > MAX_SNIPPET_BYTES) return { error: TOO_LARGE_ERROR };
      return { data };
    } catch {
      return { error: 'Could not read the file.' };
    }
  };
}

/** Reader used when the source is a single remote Markdown file. */
export const unsupportedSnippetReader: SnippetReader = async () => ({
  error:
    'Files from the documentation source are not available for a single remote Markdown file. Use a documentation folder or file tree.',
});
