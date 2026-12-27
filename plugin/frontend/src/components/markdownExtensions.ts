/**
 * Markdown syntax extensions that run around `remark` and `rehype`.
 *
 * `prepareMarkdown` rewrites supported source syntax to inline HTML before
 * `remark` parses the file. `rehypeMarkdownExtensions` adds block features
 * (heading ids, table of contents, definition lists, abbreviations, attributes)
 * on the parsed HTML tree, before `rehype-sanitize` cleans it.
 */

import { unified, type Plugin } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkRehype from 'remark-rehype';
import rehypeRaw from 'rehype-raw';
import rehypeStringify from 'rehype-stringify';
import { highlightCode, type HighlightToken } from './codeHighlighter';

const inlineMarkdownProcessor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkRehype, { allowDangerousHtml: true })
  .use(rehypeRaw)
  .use(rehypeStringify);

export type Abbreviation = { term: string; title: string };

type CitationEntry = {
  key: string;
  number: number;
  id: string;
  markdown: string;
};

export type FenceOptions = {
  language: string;
  title?: string;
  linenos: boolean;
  hlLines: number[];
  linewrap: boolean;
  codehilite: boolean;
  fold?: number;
};

export type MarkdownExtensionData = {
  abbreviations: Abbreviation[];
  fences: FenceOptions[];
};

const EMOJI: Record<string, string> = {
  '+1': '👍',
  '-1': '👎',
  bulb: '💡',
  bug: '🐛',
  check: '✅',
  coffee: '☕',
  construction: '🚧',
  exclamation: '❗',
  eyes: '👀',
  fire: '🔥',
  gear: '⚙️',
  heart: '❤️',
  information_source: 'ℹ️',
  key: '🔑',
  link: '🔗',
  lock: '🔒',
  memo: '📝',
  no_entry: '⛔',
  pushpin: '📌',
  question: '❓',
  rocket: '🚀',
  smile: '😄',
  sparkles: '✨',
  star: '⭐',
  tada: '🎉',
  thumbsdown: '👎',
  thumbsup: '👍',
  warning: '⚠️',
  white_check_mark: '✅',
  wrench: '🔧',
  x: '❌',
  zap: '⚡',
};

const ADMONITION_TYPES = new Set([
  'note',
  'tip',
  'info',
  'important',
  'warning',
  'caution',
  'danger',
  'error',
  'attention',
  'hint',
  'abstract',
  'question',
  'success',
  'failure',
  'bug',
  'example',
  'quote',
  'todo',
]);

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function mapOutsideFences(
  source: string,
  transform: (line: string, index: number, lines: string[]) => string[],
): string {
  const lines = source.split('\n');
  const out: string[] = [];
  let fence: { char: string; len: number } | null = null;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (fence) {
      out.push(line);
      const close = new RegExp(`^\\s*${fence.char}{${fence.len},}\\s*$`);
      if (close.test(line)) fence = null;
      continue;
    }

    const open = /^\s*(`{3,}|~{3,})/.exec(line);
    if (open) {
      fence = { char: open[1][0], len: open[1].length };
      out.push(line);
      continue;
    }

    out.push(...transform(line, i, lines));
  }

  return out.join('\n');
}

function stripFrontmatter(source: string): string {
  const yaml = /^---\s*\n([\s\S]*?)\n(?:---|\.\.\.)\s*(?:\n|$)/.exec(source);
  if (yaml) return source.slice(yaml[0].length);
  const toml = /^\+\+\+\s*\n([\s\S]*?)\n\+\+\+\s*(?:\n|$)/.exec(source);
  if (toml) return source.slice(toml[0].length);
  return source;
}

function extractAbbreviations(source: string): {
  markdown: string;
  abbreviations: Abbreviation[];
} {
  const abbreviations: Abbreviation[] = [];
  const markdown = mapOutsideFences(source, line => {
    const match = /^\*\[([^\]]+)\]:\s*(.+?)\s*$/.exec(line);
    if (match) {
      abbreviations.push({ term: match[1], title: match[2] });
      return [];
    }
    return [line];
  });
  return { markdown, abbreviations };
}

function citationId(key: string): string {
  return `markdown-docs-cite-${key.replace(/[^a-zA-Z0-9_-]/g, '-')}`;
}

function extractBibliography(source: string): {
  markdown: string;
  citations: Map<string, CitationEntry>;
} {
  const lines = source.split('\n');
  const citations = new Map<string, CitationEntry>();
  const out: string[] = [];
  let fence: { char: string; len: number } | null = null;
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    if (fence) {
      out.push(line);
      const close = new RegExp(`^\\s*${fence.char}{${fence.len},}\\s*$`);
      if (close.test(line)) fence = null;
      index += 1;
      continue;
    }
    const open = /^\s*(`{3,}|~{3,})/.exec(line);
    if (open) {
      fence = { char: open[1][0], len: open[1].length };
      out.push(line);
      index += 1;
      continue;
    }
    const block = /^(\s*)\/{3,}\s*bibliography\s*(?:\|\s*(.*))?\s*$/.exec(
      line,
    );
    if (!block) {
      out.push(line);
      index += 1;
      continue;
    }
    const indent = block[1];
    const title = (block[2] ?? '').trim() || 'References';
    let end = index + 1;
    const closer = /^\s*\/{3,}\s*$/;
    const body: string[] = [];
    while (end < lines.length && !closer.test(lines[end])) {
      body.push(lines[end]);
      end += 1;
    }
    if (end >= lines.length) {
      out.push(line);
      index += 1;
      continue;
    }
    const entries: CitationEntry[] = [];
    for (const bodyLine of body) {
      const def = /^\s*\[@([\w:.-]+)\]:\s*(.+?)\s*$/.exec(bodyLine);
      if (def) {
        const key = def[1];
        if (!citations.has(key)) {
          const entry: CitationEntry = {
            key,
            number: citations.size + 1,
            id: citationId(key),
            markdown: def[2],
          };
          citations.set(key, entry);
          entries.push(entry);
        }
        continue;
      }
      if (entries.length > 0 && /^\s+\S/.test(bodyLine)) {
        entries[entries.length - 1].markdown += `\n${bodyLine.trim()}`;
      }
    }
    out.push(`${indent}<div class="markdown-docs-bibliography">`, '');
    out.push(
      `${indent}<div class="markdown-docs-bibliography-title">${escapeHtml(
        title,
      )}</div>`,
      '',
    );
    for (const entry of entries) {
      out.push(
        `${indent}<div class="markdown-docs-bibliography-entry" id="${entry.id}">`,
        '',
        `${indent}<span class="markdown-docs-bibliography-number">[${entry.number}]</span> ${entry.markdown}`,
        '',
        `${indent}</div>`,
        '',
      );
    }
    out.push(`${indent}</div>`, '');
    index = end + 1;
  }

  return { markdown: out.join('\n'), citations };
}

function preprocessEndnotesMarker(source: string): string {
  const lines = source.split('\n');
  const out: string[] = [];
  let fence: { char: string; len: number } | null = null;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (fence) {
      out.push(line);
      const close = new RegExp(`^\\s*${fence.char}{${fence.len},}\\s*$`);
      if (close.test(line)) fence = null;
      continue;
    }
    const open = /^\s*(`{3,}|~{3,})/.exec(line);
    if (open) {
      fence = { char: open[1][0], len: open[1].length };
      out.push(line);
      continue;
    }
    const match =
      /^(\s*)(?:\/{3,}|:{3,})\s*endnotes\s*(?:\|\s*(.*))?\s*$/.exec(line);
    if (match) {
      const title = (match[2] ?? '').trim() || 'Endnotes';
      out.push(
        `${match[1]}<div class="markdown-docs-endnotes-placeholder" title="${escapeHtml(
          title,
        )}"></div>`,
        '',
      );
      if (
        i + 1 < lines.length &&
        /^\s*(?:\/{3,}|:{3,})\s*$/.test(lines[i + 1])
      ) {
        i += 1;
      }
      continue;
    }
    out.push(line);
  }

  return out.join('\n');
}

function findClosingDirective(
  lines: string[],
  start: number,
  opener: RegExp,
  closer: RegExp,
): number {
  let depth = 1;
  for (let i = start; i < lines.length; i += 1) {
    if (closer.test(lines[i])) {
      depth -= 1;
      if (depth === 0) return i;
    } else if (opener.test(lines[i])) {
      depth += 1;
    }
  }
  return -1;
}

function directiveType(rawName: string): string {
  const name = rawName.replace(/^\{|\}$/g, '').replace(/^\.callout-/, '');
  if (name === 'admonition') return 'note';
  if (name === 'dropdown' || name === 'details') return name;
  return ADMONITION_TYPES.has(name) ? name : '';
}

function dedentLines(lines: string[]): string[] {
  let min = Infinity;
  for (const line of lines) {
    if (line.trim() === '') continue;
    const indent = /^[ \t]*/.exec(line)?.[0].length ?? 0;
    min = Math.min(min, indent);
  }
  if (!Number.isFinite(min) || min === 0) return lines;
  return lines.map(line => (line.trim() === '' ? '' : line.slice(min)));
}

function preprocessNestedBlocks(lines: string[]): string[] {
  if (lines.every(line => line.trim() === '')) return lines;
  return preprocessDirectives(lines.join('\n')).split('\n');
}

function parseTabBlock(
  rawLines: string[],
  rawTitle: string,
): { title: string; selected: boolean; newGroup: boolean; body: string[] } {
  const lines = dedentLines(rawLines);
  let selected = false;
  let newGroup = false;
  let index = 0;
  while (index < lines.length) {
    const line = lines[index];
    if (line.trim() === '') {
      index += 1;
      continue;
    }
    const option = /^\s*(new|select)\s*:\s*(true|false|yes|no|1|0)\s*$/i.exec(
      line,
    );
    if (!option) break;
    const on = /^(true|yes|1)$/i.test(option[2]);
    if (option[1].toLowerCase() === 'new') newGroup = on;
    else selected = on;
    index += 1;
  }
  const body = lines.slice(index);
  while (body.length > 0 && body[body.length - 1].trim() === '') body.pop();
  return {
    title: rawTitle.trim() || 'Tab',
    selected,
    newGroup,
    body,
  };
}

function parseCardBlock(
  rawLines: string[],
  rawTitle: string,
): { title: string; newGroup: boolean; body: string[] } {
  const lines = dedentLines(rawLines);
  let newGroup = false;
  let index = 0;
  while (index < lines.length) {
    const line = lines[index];
    if (line.trim() === '') {
      index += 1;
      continue;
    }
    const option = /^\s*new\s*:\s*(true|false|yes|no|1|0)\s*$/i.exec(line);
    if (!option) break;
    newGroup = /^(true|yes|1)$/i.test(option[1]);
    index += 1;
  }
  const body = lines.slice(index);
  while (body.length > 0 && body[body.length - 1].trim() === '') body.pop();
  return { title: rawTitle.trim(), newGroup, body };
}

function parseHtmlHeader(raw: string): { open: string; close: string } {
  const input = raw.trim();
  let index = 0;
  let tagName = 'div';
  const tag = /^([a-zA-Z][\w-]*)/.exec(input);
  if (tag) {
    tagName = tag[1];
    index = tag[0].length;
  }
  const classes: string[] = [];
  const attrs: string[] = [];
  while (index < input.length) {
    while (index < input.length && /\s/.test(input[index])) index += 1;
    if (index >= input.length) break;
    const ch = input[index];
    if (ch === '.') {
      const match = /^[\w-]+/.exec(input.slice(index + 1));
      if (!match) break;
      classes.push(match[0]);
      index += 1 + match[0].length;
    } else if (ch === '#') {
      const match = /^[\w-]+/.exec(input.slice(index + 1));
      if (!match) break;
      attrs.push(`id="${escapeHtml(match[0])}"`);
      index += 1 + match[0].length;
    } else if (ch === '[') {
      const end = input.indexOf(']', index);
      if (end === -1) break;
      const inside = input.slice(index + 1, end);
      const token =
        /([a-zA-Z_:][\w:.-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s\]]+)))?/g;
      let match: RegExpExecArray | null;
      while ((match = token.exec(inside))) {
        const name = match[1];
        const lowered = name.toLowerCase();
        if (lowered.startsWith('on') || lowered === 'style') continue;
        const value = match[2] ?? match[3] ?? match[4];
        if (value === undefined) attrs.push(escapeHtml(name));
        else attrs.push(`${escapeHtml(name)}="${escapeHtml(value)}"`);
      }
      index = end + 1;
    } else {
      index += 1;
    }
  }
  if (classes.length > 0) {
    attrs.unshift(`class="${escapeHtml(classes.join(' '))}"`);
  }
  return {
    open: `<${tagName}${attrs.length > 0 ? ` ${attrs.join(' ')}` : ''}>`,
    close: `</${tagName}>`,
  };
}

function parseDivSpec(rawName: string): { open: string; close: string } {
  const spec = rawName.replace(/^\{/, '').replace(/\}$/, '').trim();
  const classes: string[] = [];
  const attrs: string[] = [];
  const token = /([#.]?[\w-]+)(?:=(?:"([^"]*)"|'([^']*)'|([^\s]+)))?/g;
  let match: RegExpExecArray | null;
  while ((match = token.exec(spec))) {
    const rawKey = match[1];
    const value = match[2] ?? match[3] ?? match[4];
    if (rawKey.startsWith('.')) {
      classes.push(rawKey.slice(1));
    } else if (rawKey.startsWith('#')) {
      attrs.push(`id="${escapeHtml(rawKey.slice(1))}"`);
    } else {
      const key = rawKey.toLowerCase();
      if (
        !['width', 'height', 'title', 'lang', 'dir', 'role'].includes(key)
      ) {
        continue;
      }
      if (value !== undefined) {
        attrs.push(`${key}="${escapeHtml(value)}"`);
      }
    }
  }
  if (classes.length > 0) {
    attrs.unshift(`class="${escapeHtml(classes.join(' '))}"`);
  }
  return {
    open: `<div${attrs.length > 0 ? ` ${attrs.join(' ')}` : ''}>`,
    close: '</div>',
  };
}

function preprocessDirectives(source: string): string {
  const lines = source.split('\n');
  const out: string[] = [];
  let fence: { char: string; len: number } | null = null;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (fence) {
      out.push(line);
      const close = new RegExp(`^\\s*${fence.char}{${fence.len},}\\s*$`);
      if (close.test(line)) fence = null;
      continue;
    }
    const open = /^\s*(`{3,}|~{3,})/.exec(line);
    if (open) {
      fence = { char: open[1][0], len: open[1].length };
      out.push(line);
      continue;
    }

    const colonOpen =
      /^(\s*):{3,}\s*(\{[^}\n]+\}|\.[\w-]+|[\w-]+)\s*(.*)$/.exec(line);
    if (colonOpen) {
      const indent = colonOpen[1];
      const rawName = colonOpen[2];
      const title = colonOpen[3].trim();
      const type = directiveType(rawName);
      const colonCloser = /^\s*:{3,}\s*$/;
      const end = findClosingDirective(
        lines,
        i + 1,
        /^\s*:{3,}\s*(\{[^}\n]+\}|\.[\w-]+|[\w-]+)/,
        colonCloser,
      );
      if (type && end !== -1) {
        const body = lines.slice(i + 1, end);
        if (type === 'details' || type === 'dropdown') {
          out.push(
            `${indent}<details>`,
            `${indent}<summary>${title || 'Details'}</summary>`,
            '',
            ...body,
            '',
            `${indent}</details>`,
          );
        } else {
          const quoted = title ? ` "${title}"` : '';
          out.push(`${indent}!!! ${type}${quoted}`, '', ...body, '');
        }
        i = end;
        continue;
      }
      if (
        !type &&
        end !== -1 &&
        (/^\{[^}\n]+\}$/.test(rawName) || /^\.[\w-]+$/.test(rawName))
      ) {
        const html = parseDivSpec(rawName);
        out.push(
          `${indent}${html.open}`,
          '',
          ...preprocessNestedBlocks(dedentLines(lines.slice(i + 1, end))),
          '',
          `${indent}${html.close}`,
          '',
        );
        i = end;
        continue;
      }
    }

    const slashOpen = /^(\s*)\/{3,}\s*([\w-]+)\s*(?:\|\s*)?(.*)$/.exec(line);
    if (slashOpen) {
      const indent = slashOpen[1];
      const rawName = slashOpen[2].toLowerCase();
      const type = directiveType(rawName);
      const title = slashOpen[3].trim();
      const slashCloser = /^\s*\/{3,}\s*$/;
      const slashOpener = /^\s*\/{3,}\s*[\w-]+/;
      const end = findClosingDirective(lines, i + 1, slashOpener, slashCloser);
      if (
        end !== -1 &&
        ['tab', 'caption', 'html', 'card', 'gallery'].includes(rawName)
      ) {
        if (rawName === 'gallery') {
          out.push(
            `${indent}<div class="markdown-docs-gallery"${
              title ? ` title="${escapeHtml(title)}"` : ''
            }>`,
            '',
            ...preprocessNestedBlocks(dedentLines(lines.slice(i + 1, end))),
            '',
            `${indent}</div>`,
            '',
          );
        } else if (rawName === 'card') {
          const card = parseCardBlock(lines.slice(i + 1, end), title);
          if (card.newGroup) {
            out.push('<!-- markdown-docs-card-group -->', '');
          }
          out.push(
            `${indent}<div class="markdown-docs-card"${
              card.title ? ` title="${escapeHtml(card.title)}"` : ''
            }>`,
            '',
            ...preprocessNestedBlocks(card.body),
            '',
            `${indent}</div>`,
            '',
          );
        } else if (rawName === 'tab') {
          const tab = parseTabBlock(lines.slice(i + 1, end), title);
          if (tab.newGroup) out.push('<!-- markdown-docs-tab-group -->', '');
          out.push(
            `${indent}<div class="markdown-docs-tab${
              tab.selected ? ' markdown-docs-tab-selected' : ''
            }" title="${escapeHtml(tab.title)}">`,
            '',
            ...preprocessNestedBlocks(tab.body),
            '',
            `${indent}</div>`,
            '',
          );
        } else if (rawName === 'caption') {
          const prepend = title.startsWith('<');
          out.push(
            `${indent}<div class="markdown-docs-caption${
              prepend ? ' markdown-docs-caption-prepend' : ''
            }">`,
            '',
            ...preprocessNestedBlocks(
              dedentLines(lines.slice(i + 1, end)),
            ),
            '',
            `${indent}</div>`,
            '',
          );
        } else {
          const html = parseHtmlHeader(title);
          out.push(
            `${indent}${html.open}`,
            '',
            ...preprocessNestedBlocks(
              dedentLines(lines.slice(i + 1, end)),
            ),
            '',
            `${indent}${html.close}`,
            '',
          );
        }
        i = end;
        continue;
      }
      if (type && end !== -1) {
        const body = lines.slice(i + 1, end);
        if (type === 'details' || type === 'dropdown') {
          out.push(
            `${indent}<details>`,
            `${indent}<summary>${title || 'Details'}</summary>`,
            '',
            ...body,
            '',
            `${indent}</details>`,
          );
        } else {
          const quoted = title ? ` "${title}"` : '';
          out.push(`${indent}!!! ${type}${quoted}`, '', ...body, '');
        }
        i = end;
        continue;
      }
    }

    out.push(line);
  }

  return out.join('\n');
}

const ESCAPE_OPEN = '\uE000';
const ESCAPE_CLOSE = '\uE001';

function escapedToken(codePoint: number): string {
  return `${ESCAPE_OPEN}${codePoint.toString(16)}${ESCAPE_CLOSE}`;
}

function preprocessEscapeAllLine(line: string): string {
  let out = '';
  let index = 0;
  while (index < line.length) {
    const char = line[index];
    if (char === '`') {
      let ticks = 1;
      while (index + ticks < line.length && line[index + ticks] === '`') {
        ticks += 1;
      }
      const run = '`'.repeat(ticks);
      const close = line.indexOf(run, index + ticks);
      if (close !== -1) {
        out += line.slice(index, close + ticks);
        index = close + ticks;
        continue;
      }
      out += run;
      index += ticks;
      continue;
    }
    if (char === '\\') {
      if (index === line.length - 1) {
        out += '<br>';
        index += 1;
        continue;
      }
      const codePoint = line.codePointAt(index + 1)!;
      const charLength = codePoint > 0xffff ? 2 : 1;
      out +=
        codePoint === 0x20
          ? escapedToken(0x00a0)
          : escapedToken(codePoint);
      index += 1 + charLength;
      continue;
    }
    out += char;
    index += 1;
  }
  return out;
}

function preprocessEscapeAll(source: string): string {
  const lines = source.split('\n');
  const out: string[] = [];
  let fence: { char: string; len: number } | null = null;

  for (const line of lines) {
    if (fence) {
      out.push(line);
      const close = new RegExp(`^\\s*${fence.char}{${fence.len},}\\s*$`);
      if (close.test(line)) fence = null;
      continue;
    }
    const open = /^\s*(`{3,}|~{3,})/.exec(line);
    if (open) {
      fence = { char: open[1][0], len: open[1].length };
      out.push(line);
      continue;
    }
    out.push(preprocessEscapeAllLine(line));
  }
  return out.join('\n');
}

function restoreEscapes(node: any) {
  if (!node) return;
  if (
    node.type === 'text' &&
    typeof node.value === 'string' &&
    node.value.includes(ESCAPE_OPEN)
  ) {
    node.value = node.value.replace(
      /\uE000([0-9a-f]+)\uE001/g,
      (_match: string, hex: string) =>
        String.fromCodePoint(parseInt(hex, 16)),
    );
  }
  for (const child of node.children ?? []) restoreEscapes(child);
}

function preprocessMystTargets(source: string): string {
  return mapOutsideFences(source, line => {
    const match = /^\s*\(([\w:.-]+)\)=\s*$/.exec(line);
    if (match) {
      return [
        `<div class="markdown-docs-target" title="${escapeHtml(match[1])}"></div>`,
        '',
      ];
    }
    return [line];
  });
}

function preprocessMystRoles(source: string): string {
  return mapOutsideFences(source, line => {
    if (!line.includes('{')) return [line];
    const replaced = line.replace(
      /\{(?:ref|doc|numref|eq)\}`([^`\n]+)`/g,
      (match, content: string) => {
        const explicit = /^(.+?)\s*<([^>]+)>$/.exec(content.trim());
        const label = explicit ? explicit[1].trim() : content.trim();
        const target = explicit ? explicit[2].trim() : content.trim();
        if (!target) return match;
        return `<a class="markdown-docs-xref" href="#${escapeHtml(
          target,
        )}">${escapeHtml(label)}</a>`;
      },
    );
    return [replaced];
  });
}

const MD_IN_HTML_IGNORED = new Set([
  'canvas',
  'math',
  'option',
  'pre',
  'script',
  'style',
  'textarea',
]);
const MD_IN_HTML_BLOCK_TAGS = new Set([
  'article',
  'aside',
  'blockquote',
  'body',
  'colgroup',
  'details',
  'div',
  'dl',
  'fieldset',
  'figcaption',
  'figure',
  'footer',
  'form',
  'group',
  'header',
  'hgroup',
  'hr',
  'iframe',
  'main',
  'map',
  'menu',
  'nav',
  'noscript',
  'object',
  'ol',
  'output',
  'progress',
  'section',
  'table',
  'tbody',
  'tfoot',
  'thead',
  'tr',
  'ul',
  'video',
]);
const MD_IN_HTML_SPAN_TAGS = new Set([
  'address',
  'dd',
  'dt',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'legend',
  'li',
  'p',
  'td',
  'th',
]);

function markdownAttribute(
  attrs: string,
): { value: string; cleaned: string } | null {
  const match =
    /\s+markdown(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?(?=[\s/>]|$)/i.exec(
      attrs,
    );
  if (!match) return null;
  const value = match[1] ?? match[2] ?? match[3] ?? '1';
  const cleaned = `${attrs.slice(0, match.index)}${attrs.slice(
    match.index + match[0].length,
  )}`;
  return { value, cleaned };
}

function mdInHtmlShouldBlock(tag: string, value: string): boolean {
  if (MD_IN_HTML_IGNORED.has(tag)) return false;
  if (value === 'block') return true;
  return (
    (value === '1' || value === '') && MD_IN_HTML_BLOCK_TAGS.has(tag)
  );
}

function mdInHtmlShouldSpan(tag: string, value: string): boolean {
  if (MD_IN_HTML_IGNORED.has(tag)) return false;
  if (value === 'span') return true;
  return (
    (value === '1' || value === '') && MD_IN_HTML_SPAN_TAGS.has(tag)
  );
}

function preprocessMdInHtmlBlocks(source: string): string {
  const lines = source.split('\n');
  const out: string[] = [];
  let fence: { char: string; len: number } | null = null;
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    if (fence) {
      out.push(line);
      const close = new RegExp(`^\\s*${fence.char}{${fence.len},}\\s*$`);
      if (close.test(line)) fence = null;
      index += 1;
      continue;
    }
    const open = /^\s*(`{3,}|~{3,})/.exec(line);
    if (open) {
      fence = { char: open[1][0], len: open[1].length };
      out.push(line);
      index += 1;
      continue;
    }
    const tagMatch = /^(\s*)<([a-zA-Z][\w-]*)([^>]*)>(.*)$/.exec(line);
    if (!tagMatch) {
      out.push(line);
      index += 1;
      continue;
    }
    const attrInfo = markdownAttribute(tagMatch[3]);
    const tag = tagMatch[2].toLowerCase();
    if (!attrInfo || !mdInHtmlShouldBlock(tag, attrInfo.value)) {
      out.push(line);
      index += 1;
      continue;
    }
    const openTag = `${tagMatch[1]}<${tagMatch[2]}${attrInfo.cleaned}>`;
    const rest = tagMatch[4];
    const closePattern = new RegExp(`</${tag}\\s*>`, 'i');
    const sameLineClose = closePattern.exec(rest);
    if (sameLineClose) {
      const content = rest.slice(0, sameLineClose.index).trim();
      const trailing = rest.slice(
        sameLineClose.index + sameLineClose[0].length,
      );
      out.push(openTag, '');
      if (content) out.push(content, '');
      out.push(`</${tagMatch[2]}>`, '');
      if (trailing.trim()) out.push(trailing);
      index += 1;
      continue;
    }
    const closingLine = new RegExp(`^\\s*</${tag}\\s*>\\s*$`, 'i');
    let end = index + 1;
    while (end < lines.length && !closingLine.test(lines[end])) end += 1;
    if (end >= lines.length) {
      out.push(line);
      index += 1;
      continue;
    }
    const body = lines.slice(index + 1, end);
    while (body.length > 0 && body[0].trim() === '') body.shift();
    while (body.length > 0 && body[body.length - 1].trim() === '') {
      body.pop();
    }
    out.push(openTag, '');
    if (rest.trim()) out.push(rest.trim(), '');
    if (body.length > 0) out.push(...body, '');
    out.push(`</${tagMatch[2]}>`, '');
    index = end + 1;
  }

  return out.join('\n');
}

function fencedLineIndexes(source: string): Set<number> {
  const lines = source.split('\n');
  const fenced = new Set<number>();
  let fence: { char: string; len: number } | null = null;
  lines.forEach((line, index) => {
    if (fence) {
      fenced.add(index);
      const close = new RegExp(`^\\s*${fence.char}{${fence.len},}\\s*$`);
      if (close.test(line)) fence = null;
      return;
    }
    const open = /^\s*(`{3,}|~{3,})/.exec(line);
    if (open) {
      fenced.add(index);
      fence = { char: open[1][0], len: open[1].length };
    }
  });
  return fenced;
}

function renderInlineMarkdown(source: string): string {
  let normalized = source.replace(/\s*\n\s*/g, ' ').trim();
  normalized = normalized.replace(
    /^(\s*)(#{1,6}\s|>|[-+*]\s|\d+[.)]\s)/,
    '$1\\$2',
  );
  const html = String(
    inlineMarkdownProcessor.processSync(normalized).value,
  ).trim();
  const paragraph = /^<p>([\s\S]*)<\/p>$/.exec(html);
  return paragraph ? paragraph[1] : html;
}

function preprocessMdInHtmlSpans(source: string): string {
  const fenced = fencedLineIndexes(source);
  return source.replace(
    /<([a-zA-Z][\w-]*)([^>]*)>([\s\S]*?)<\/\1>/g,
    (match, tagName: string, attrs: string, inner: string, offset: number) => {
      const startLine = source.slice(0, offset).split('\n').length - 1;
      const endLine =
        source.slice(0, offset + match.length).split('\n').length - 1;
      for (let line = startLine; line <= endLine; line += 1) {
        if (fenced.has(line)) return match;
      }
      const attrInfo = markdownAttribute(attrs);
      if (!attrInfo) return match;
      const tag = tagName.toLowerCase();
      if (!mdInHtmlShouldSpan(tag, attrInfo.value)) return match;
      const rendered = renderInlineMarkdown(inner.trim());
      return `<${tagName}${attrInfo.cleaned}>${rendered}</${tagName}>`;
    },
  );
}

const ROMAN_NUMERAL = /^m{0,4}(cm|cd|d?c{0,3})(xc|xl|l?x{0,3})(ix|iv|v?i{0,3})$/;
const ROMAN_VALUES: Record<string, number> = {
  i: 1,
  v: 5,
  x: 10,
  l: 50,
  c: 100,
  d: 500,
  m: 1000,
};

function romanToNumber(value: string): number {
  const lower = value.toLowerCase();
  if (!lower || !ROMAN_NUMERAL.test(lower)) return 0;
  let total = 0;
  for (let i = 0; i < lower.length; i += 1) {
    const current = ROMAN_VALUES[lower[i]];
    const next = i + 1 < lower.length ? ROMAN_VALUES[lower[i + 1]] : 0;
    total += current < next ? -current : current;
  }
  return total;
}

function preprocessFancyLists(source: string): string {
  const lastByIndent = new Map<string, { type: string; delimiter: string }>();
  return mapOutsideFences(source, line => {
    if (line.trim() === '') return [line];
    const match = /^(\s*)([A-Za-z]+|\d+|#)([.)])(\s+)(.*)$/.exec(line);
    if (!match) {
      const indentLength = /^\s*/.exec(line)?.[0].length ?? 0;
      for (const key of Array.from(lastByIndent.keys())) {
        if (Number(key) >= indentLength) lastByIndent.delete(key);
      }
      return [line];
    }
    const indent = match[1];
    const marker = match[2];
    const delimiter = match[3];
    const spacing = match[4];
    const content = match[5];
    const indentKey = String(indent.length);
    if (/^\d+$/.test(marker) || marker === '#') {
      const previous = lastByIndent.get(indentKey);
      const numericValue =
        marker === '#' ? 1 : Number.parseInt(marker, 10);
      const needsBreak =
        previous && previous.type !== '1' && previous.type !== '.';
      lastByIndent.set(indentKey, { type: '1', delimiter: '.' });
      const listLine = `${indent}${numericValue}. ${content}`;
      return needsBreak
        ? [
            '',
            `${indent}<!--markdown-docs-list-break-->`,
            '',
            listLine,
          ]
        : [listLine];
    }
    const lowerMarker = marker.toLowerCase();
    const isUpper = marker !== lowerMarker;
    const isSingle = /^[a-zA-Z]$/.test(marker);
    if (isSingle && isUpper && spacing.length < 2) return [line];
    const previous = lastByIndent.get(indentKey);
    const romanValue = romanToNumber(marker);
    let type = '';
    let value = 0;
    if (isSingle) {
      const previousAlpha =
        previous &&
        ((isUpper && previous.type === 'A') ||
          (!isUpper && previous.type === 'a'));
      const previousRoman =
        previous &&
        ((isUpper && previous.type === 'I') ||
          (!isUpper && previous.type === 'i'));
      if (previousAlpha) {
        type = isUpper ? 'A' : 'a';
        value = marker.toLowerCase().charCodeAt(0) - 96;
      } else if (lowerMarker === 'i' || (romanValue > 0 && previousRoman)) {
        type = isUpper ? 'I' : 'i';
        value = romanValue || 1;
      } else {
        type = isUpper ? 'A' : 'a';
        value = marker.toLowerCase().charCodeAt(0) - 96;
      }
    } else if (romanValue > 0) {
      type = isUpper ? 'I' : 'i';
      value = romanValue;
    } else {
      return [line];
    }
    const startsNewList = !(
      previous &&
      previous.type === type &&
      previous.delimiter === delimiter
    );
    lastByIndent.set(indentKey, { type, delimiter });
    const listLine = `${indent}${value}${delimiter} ${content}`;
    if (!startsNewList) return [listLine];
    return [
      '',
      `${indent}<!--markdown-docs-list type=${type}-->`,
      '',
      listLine,
    ];
  });
}

function preprocessTocMarker(source: string): string {
  return mapOutsideFences(source, line => {
    if (/^\s*(?:\[TOC\]|\[\[TOC\]\]|\[\[_TOC_\]\])\s*$/.test(line)) {
      return ['<div class="markdown-docs-toc-placeholder"></div>'];
    }
    return [line];
  });
}

const TAB_HEADER = /^={3}([+!]{0,2})\s+"([^"]+)"\s*$/;

function preprocessTabs(source: string): string {
  const lines = source.split('\n');
  const out: string[] = [];
  let fence: { char: string; len: number } | null = null;
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (fence) {
      out.push(line);
      const close = new RegExp(`^\\s*${fence.char}{${fence.len},}\\s*$`);
      if (close.test(line)) fence = null;
      i += 1;
      continue;
    }
    const open = /^\s*(`{3,}|~{3,})/.exec(line);
    if (open) {
      fence = { char: open[1][0], len: open[1].length };
      out.push(line);
      i += 1;
      continue;
    }
    if (!TAB_HEADER.test(line)) {
      out.push(line);
      i += 1;
      continue;
    }

    // Consecutive `=== "Title"` sections form one tab group. `===!` starts
    // a new group, and the comment keeps the groups apart in the HTML tree.
    out.push('<!-- markdown-docs-tab-group -->', '');
    let j = i;
    while (j < lines.length) {
      const header = TAB_HEADER.exec(lines[j]);
      if (!header) break;
      const selected = header[1].includes('+');
      const title = header[2];
      j += 1;
      const body: string[] = [];
      while (j < lines.length) {
        const current = lines[j];
        if (current.trim() === '') {
          body.push('');
          j += 1;
          continue;
        }
        if (/^(?: {4}|\t)/.test(current)) {
          body.push(current.replace(/^(?: {4}|\t)/, ''));
          j += 1;
          continue;
        }
        break;
      }
      while (body.length > 0 && body[body.length - 1] === '') body.pop();
      out.push(
        `<div class="markdown-docs-tab${
          selected ? ' markdown-docs-tab-selected' : ''
        }" title="${escapeHtml(title)}">`,
        '',
        ...body,
        '',
        '</div>',
        '',
      );
      if (j < lines.length) {
        const next = TAB_HEADER.exec(lines[j]);
        if (next && !next[1].includes('!')) continue;
      }
      break;
    }
    i = j;
  }

  return out.join('\n');
}

const DEFAULT_FOLD_LINES = 10;

function parseFoldOption(value: string | undefined): number | undefined {
  if (value === undefined) return DEFAULT_FOLD_LINES;
  const lowered = value.trim().toLowerCase();
  if (lowered === '0' || lowered === 'false' || lowered === 'none') {
    return undefined;
  }
  const count = Number.parseInt(lowered, 10);
  return Number.isFinite(count) && count > 0 ? count : DEFAULT_FOLD_LINES;
}

function inlineAttributes(attrs: string, baseClass?: string): string {
  const cleaned = attrs.replace(/^\s*:\s*/, '');
  const classes: string[] = baseClass ? [baseClass] : [];
  const parts: string[] = [];
  const token = /([#.]?[\w-]+)(?:=(?:"([^"]*)"|'([^']*)'|([^\s]+)))?/g;
  let match: RegExpExecArray | null;
  while ((match = token.exec(cleaned))) {
    const key = match[1];
    const value = match[2] ?? match[3] ?? match[4];
    if (key.startsWith('.')) {
      classes.push(key.slice(1));
    } else if (key.startsWith('#')) {
      parts.push(`id="${escapeHtml(key.slice(1))}"`);
    } else if (
      ['title', 'target', 'rel', 'dir', 'lang'].includes(key) ||
      key.startsWith('data-')
    ) {
      parts.push(
        value === undefined ? `${key}` : `${key}="${escapeHtml(value)}"`,
      );
    }
  }
  if (classes.length > 0) {
    parts.unshift(`class="${escapeHtml(classes.join(' '))}"`);
  }
  return parts.join(' ');
}

function rubyReading(attrs: string): string | null {
  const match =
    /(?:^|\s)ruby=(?:"([^"]*)"|'([^']*)'|([^\s]+))/.exec(attrs);
  if (!match) return null;
  const reading = (match[1] ?? match[2] ?? match[3] ?? '').trim();
  return reading || null;
}

function replaceBareCitations(
  value: string,
  citations?: Map<string, CitationEntry>,
): string {
  if (!citations || citations.size === 0) return value;
  return value.replace(
    /(^|[^\w@/.-])@([A-Za-z0-9_:-]+(?:\.[A-Za-z0-9_-]+)*)/g,
    (match, prefix: string, key: string) => {
      const entry = citations.get(key);
      if (!entry) return match;
      return `${prefix}<sup class="markdown-docs-citation"><a href="#${entry.id}" class="markdown-docs-citation-link">[${entry.number}]</a></sup>`;
    },
  );
}

function replaceCitations(
  value: string,
  citations?: Map<string, CitationEntry>,
): string {
  if (!citations || citations.size === 0) return value;
  return value.replace(/\[(@[^\]\n]+)\]/g, (match, raw: string) => {
    const parts = raw
      .split(';')
      .map(part => part.trim())
      .filter(Boolean);
    if (parts.length === 0) return match;
    const rendered: string[] = [];
    for (const part of parts) {
      const parsed = /^@([\w:.-]+)(?:\s*,\s*(.+))?$/.exec(part);
      if (!parsed) return match;
      const entry = citations.get(parsed[1]);
      if (!entry) return match;
      const locator = parsed[2]
        ? `, ${escapeHtml(parsed[2].trim())}`
        : '';
      rendered.push(
        `<a href="#${entry.id}" class="markdown-docs-citation-link">[${entry.number}]</a>${locator}`,
      );
    }
    return `<sup class="markdown-docs-citation">${rendered.join(
      '; ',
    )}</sup>`;
  });
}

function applyInline(
  text: string,
  citations?: Map<string, CitationEntry>,
): string {
  let value = text;

  // Critic markup.
  value = value.replace(
    /\{~~([^~\n]+?)~>([^~\n]+?)~~\}/g,
    '<del>$1</del><ins>$2</ins>',
  );
  value = value.replace(/\{\+\+([^}\n]+?)\+\+\}/g, '<ins>$1</ins>');
  value = value.replace(/\{--([^}\n]+?)--\}/g, '<del>$1</del>');
  value = value.replace(/\{==([^}\n]+?)==\}/g, '<mark>$1</mark>');
  value = value.replace(
    /\{>>([^}\n]+?)<<\}/g,
    '<span class="markdown-docs-critic-comment">$1</span>',
  );

  // Mark, insert and superscript.
  value = value.replace(/==([^=\n]+?)==/g, '<mark>$1</mark>');
  value = value.replace(/\^\^([^\^\n]+?)\^\^/g, '<ins>$1</ins>');
  value = value.replace(
    /\^([^\s^\n]+?)\^/g,
    (_match, inner: string) => `<sup>${inner.replace(/\\ /g, ' ')}</sup>`,
  );

  // Subscript. GFM already turned `~~text~~` into <del>.
  value = value.replace(
    /~~[^~\n]+~~|~([^\s~\n]+?)~/g,
    (match, inner: string | undefined) =>
      inner === undefined ? match : `<sub>${inner.replace(/\\ /g, ' ')}</sub>`,
  );

  // Keyboard keys: ++ctrl+alt+del++.
  value = value.replace(/\+\+([^\n]+?)\+\+/g, (_match, inner: string) =>
    inner
      .split('+')
      .filter(part => part.trim())
      .map(part => `<kbd>${part.trim()}</kbd>`)
      .join('+'),
  );

  // Spoiler.
  value = value.replace(
    /\|\|([^|\n]+?)\|\|/g,
    '<span class="markdown-docs-spoiler">$1</span>',
  );

  // Wiki links: [[Page]] and [[Page|Label]].
  value = value.replace(
    /\[\[([^\]|\n]+?)(?:\|([^\]\n]+?))?\]\]/g,
    (_match, target: string, label?: string) => {
      const href = escapeHtml(target.trim());
      const textValue = escapeHtml((label ?? target).trim());
      return `<a href="${href}">${textValue}</a>`;
    },
  );

  // Badges: [!badge Text] and [!badge Text]{.success}.
  value = value.replace(
    /\[!badge\s+([^\]\n]+?)\](?:\{([^{}\n]*)\})?/g,
    (_match, inner: string, attrs?: string) => {
      const parsed = inlineAttributes(attrs ?? '', 'markdown-docs-badge');
      return `<span ${parsed}>${escapeHtml(inner.trim())}</span>`;
    },
  );

  // Bracket spans: [text]{.class #id} and ruby [base]{ruby=reading}.
  value = value.replace(
    /\[([^\]\n]+?)\]\{([^{}\n]*)\}/g,
    (_match, inner: string, attrs: string) => {
      const reading = rubyReading(attrs);
      if (reading !== null) {
        return `<ruby>${escapeHtml(
          inner.trim(),
        )}<rp>(</rp><rt>${escapeHtml(reading)}</rt><rp>)</rp></ruby>`;
      }
      const parsed = inlineAttributes(attrs);
      return `<span${parsed ? ` ${parsed}` : ''}>${inner}</span>`;
    },
  );

  value = replaceCitations(value, citations);
  value = replaceBareCitations(value, citations);

  // Emoji shortcodes.
  value = value.replace(/:([a-z0-9_+-]+):/gi, (match, name: string) => {
    const emoji = EMOJI[name.toLowerCase()];
    return emoji ?? match;
  });

  // Smart symbols.
  value = value
    .replace(/<-->/g, '↔')
    .replace(/-->/g, '→')
    .replace(/<--/g, '←')
    .replace(/\(tm\)/gi, '™')
    .replace(/\(c\)/gi, '©')
    .replace(/\(r\)/gi, '®')
    .replace(/\+-\//g, '±')
    .replace(/=\/=/g, '≠')
    .replace(/\bc\/o\b/gi, '℅');
  value = value.replace(
    /(^|[^\w/-])(\d+)(st|nd|rd|th)\b/gi,
    (_match, prefix: string, number: string, suffix: string) =>
      `${prefix}${number}<sup>${suffix}</sup>`,
  );
  const fractions: Record<string, string> = {
    '1/2': '½',
    '1/3': '⅓',
    '2/3': '⅔',
    '1/4': '¼',
    '3/4': '¾',
    '1/5': '⅕',
    '2/5': '⅖',
    '3/5': '⅗',
    '4/5': '⅘',
    '1/6': '⅙',
    '5/6': '⅚',
    '1/8': '⅛',
    '3/8': '⅜',
    '5/8': '⅝',
    '7/8': '⅞',
  };
  value = value.replace(
    /(^|[^\w/])(\d\/\d)(?=$|[^\w/])/g,
    (match, prefix: string, fraction: string) =>
      fractions[fraction] ? `${prefix}${fractions[fraction]}` : match,
  );

  return value;
}

const PROTECTED =
  /(`[^`\n]*`|\$[^$\n]+\$|<\/?[a-zA-Z!][^>\n]*>|\]\([^)\n]*\)|https?:\/\/[^\s)>]+)/g;

function transformInline(
  source: string,
  citations?: Map<string, CitationEntry>,
): string {
  return mapOutsideFences(source, line => {
    let result = '';
    let last = 0;
    let match: RegExpExecArray | null;
    PROTECTED.lastIndex = 0;
    while ((match = PROTECTED.exec(line))) {
      result += applyInline(line.slice(last, match.index), citations);
      result += match[0];
      last = match.index + match[0].length;
    }
    result += applyInline(line.slice(last), citations);
    return [result];
  });
}

function parseLineNumbers(value: string | undefined): number[] {
  if (!value) return [];
  const lines: number[] = [];
  for (const part of value.split(/[\s,]+/)) {
    if (!part) continue;
    const range = /^(\d+)-(\d+)$/.exec(part);
    if (range) {
      const start = Number(range[1]);
      const end = Number(range[2]);
      for (let line = start; line <= end && line - start < 1000; line += 1) {
        lines.push(line);
      }
    } else if (/^\d+$/.test(part)) {
      lines.push(Number(part));
    }
  }
  return lines;
}

function parseFenceInfo(info: string): FenceOptions {
  const options: FenceOptions = {
    language: '',
    linenos: false,
    hlLines: [],
    linewrap: false,
    codehilite: false,
  };

  const setOption = (rawKey: string, value: string | undefined) => {
    const dot = rawKey.startsWith('.');
    const key = rawKey.replace(/^[.:]/, '').toLowerCase();
    const off = value === '0' || value === 'false' || value === 'none';
    if (key === 'title') {
      options.title = value ?? '';
    } else if (
      key === 'linenos' ||
      key === 'linenums' ||
      key === 'line_numbers'
    ) {
      options.linenos = !off;
    } else if (
      key === 'hl_lines' ||
      key === 'highlight_lines' ||
      key === 'hl'
    ) {
      options.hlLines = parseLineNumbers(value);
    } else if (key === 'linewrap' || key === 'line_wrap' || key === 'wrap') {
      options.linewrap = !off;
    } else if (key === 'codehilite') {
      options.codehilite = !off;
    } else if (key === 'fold' || key === 'collapse' || key === 'data-fold') {
      options.fold = off ? undefined : parseFoldOption(value);
    } else if (!options.language) {
      options.language = dot ? rawKey.slice(1) : rawKey;
    }
  };

  let index = 0;
  while (index < info.length) {
    while (index < info.length && /\s/.test(info[index])) index += 1;
    if (index >= info.length) break;

    if (info[index] === '{') {
      const end = info.indexOf('}', index + 1);
      if (end === -1) break;
      for (const part of info.slice(index + 1, end).split(/\s+/)) {
        if (part) setOption(part, undefined);
      }
      index = end + 1;
      continue;
    }

    let keyEnd = index;
    while (
      keyEnd < info.length &&
      !/\s/.test(info[keyEnd]) &&
      info[keyEnd] !== '='
    ) {
      keyEnd += 1;
    }
    const rawKey = info.slice(index, keyEnd);
    let value: string | undefined;
    if (info[keyEnd] === '=') {
      let valueStart = keyEnd + 1;
      const quote = info[valueStart];
      if (quote === '"' || quote === "'") {
        valueStart += 1;
        const valueEnd = info.indexOf(quote, valueStart);
        value =
          valueEnd === -1
            ? info.slice(valueStart)
            : info.slice(valueStart, valueEnd);
        index = valueEnd === -1 ? info.length : valueEnd + 1;
      } else {
        let valueEnd = valueStart;
        while (valueEnd < info.length && !/\s/.test(info[valueEnd])) {
          valueEnd += 1;
        }
        value = info.slice(valueStart, valueEnd);
        index = valueEnd;
      }
    } else {
      index = keyEnd;
    }
    if (rawKey) setOption(rawKey, value);
  }

  return options;
}

function extractFences(source: string): FenceOptions[] {
  const fences: FenceOptions[] = [];
  const lines = source.split('\n');
  let fence: { char: string; len: number } | null = null;

  for (const line of lines) {
    if (fence) {
      const close = new RegExp(`^\\s*${fence.char}{${fence.len},}\\s*$`);
      if (close.test(line)) fence = null;
      continue;
    }
    const open = /^\s*(`{3,}|~{3,})(.*)$/.exec(line);
    if (!open) continue;
    fence = { char: open[1][0], len: open[1].length };
    const options = parseFenceInfo(open[2].trim());
    if (options.language) fences.push(options);
  }

  return fences;
}

const MATH_TOKEN_OPEN = '\uE010';
const MATH_TOKEN_CLOSE = '\uE011';

function pushMathToken(tokens: string[], html: string): string {
  const index = tokens.push(html) - 1;
  return `${MATH_TOKEN_OPEN}m${index}${MATH_TOKEN_CLOSE}`;
}

function restoreMathTokens(source: string, tokens: string[]): string {
  return source.replace(
    /\uE010m(\d+)\uE011/g,
    (_match, index: string) => tokens[Number(index)] ?? '',
  );
}

const TEX_SYMBOLS: Record<string, string> = {
  alpha: 'α',
  beta: 'β',
  gamma: 'γ',
  delta: 'δ',
  epsilon: 'ε',
  varepsilon: 'ε',
  zeta: 'ζ',
  eta: 'η',
  theta: 'θ',
  vartheta: 'ϑ',
  iota: 'ι',
  kappa: 'κ',
  lambda: 'λ',
  mu: 'μ',
  nu: 'ν',
  xi: 'ξ',
  omicron: 'ο',
  pi: 'π',
  rho: 'ρ',
  sigma: 'σ',
  tau: 'τ',
  upsilon: 'υ',
  phi: 'φ',
  varphi: 'φ',
  chi: 'χ',
  psi: 'ψ',
  omega: 'ω',
  Gamma: 'Γ',
  Delta: 'Δ',
  Theta: 'Θ',
  Lambda: 'Λ',
  Xi: 'Ξ',
  Pi: 'Π',
  Sigma: 'Σ',
  Phi: 'Φ',
  Psi: 'Ψ',
  Omega: 'Ω',
};

const TEX_OPERATORS: Record<string, string> = {
  cdot: '·',
  times: '×',
  div: '÷',
  pm: '±',
  mp: '∓',
  le: '≤',
  leq: '≤',
  ge: '≥',
  geq: '≥',
  ne: '≠',
  neq: '≠',
  to: '→',
  rightarrow: '→',
  leftarrow: '←',
  leftrightarrow: '↔',
  Rightarrow: '⇒',
  Leftarrow: '⇐',
  sum: '∑',
  prod: '∏',
  int: '∫',
  approx: '≈',
  equiv: '≡',
  sim: '∼',
  propto: '∝',
  circ: '∘',
  degree: '°',
  ldots: '…',
  cdots: '⋯',
};

const TEX_FUNCTIONS = new Set([
  'sin',
  'cos',
  'tan',
  'cot',
  'sec',
  'csc',
  'log',
  'ln',
  'exp',
  'lim',
  'max',
  'min',
  'sup',
  'inf',
  'det',
  'gcd',
  'deg',
]);

const TEX_SPACES: Record<string, string> = {
  ',': '0.167em',
  ':': '0.222em',
  ';': '0.278em',
  '!': '-0.167em',
  ' ': '0.25em',
};

function texDelimiter(name: string): string {
  if (name === 'langle') return '⟨';
  if (name === 'rangle') return '⟩';
  if (name === 'vert') return '|';
  if (name === 'Vert') return '‖';
  if (name === '.' || name === '') return '';
  return name;
}

function texToMathML(source: string): string {
  const s = source;
  let index = 0;

  function skipSpaces() {
    while (index < s.length && /\s/.test(s[index])) index += 1;
  }

  function wrapRow(nodes: string[]): string {
    if (nodes.length === 0) return '<mrow></mrow>';
    if (nodes.length === 1) return nodes[0];
    return `<mrow>${nodes.join('')}</mrow>`;
  }

  function readCommand(): string {
    index += 1;
    if (index >= s.length) return '';
    if (!/[a-zA-Z]/.test(s[index])) {
      const ch = s[index];
      index += 1;
      return ch;
    }
    const start = index;
    while (index < s.length && /[a-zA-Z]/.test(s[index])) index += 1;
    return s.slice(start, index);
  }

  function parseArg(): string {
    skipSpaces();
    if (s[index] === '{') {
      index += 1;
      const inner = parseSequence('}');
      if (s[index] === '}') index += 1;
      return wrapRow(inner);
    }
    return parseAtom();
  }

  function readRawGroup(): string {
    skipSpaces();
    if (s[index] === '{') {
      index += 1;
      let depth = 1;
      let value = '';
      while (index < s.length && depth > 0) {
        const ch = s[index];
        if (ch === '{') {
          depth += 1;
          value += ch;
        } else if (ch === '}') {
          depth -= 1;
          if (depth > 0) value += ch;
        } else {
          value += ch;
        }
        index += 1;
      }
      return value;
    }
    if (index < s.length) {
      const ch = s[index];
      index += 1;
      return ch;
    }
    return '';
  }

  function parseAtom(): string {
    skipSpaces();
    if (index >= s.length) return '';
    const ch = s[index];
    if (ch === '{') {
      index += 1;
      const inner = parseSequence('}');
      if (s[index] === '}') index += 1;
      return wrapRow(inner);
    }
    if (ch === '\\') {
      const cmd = readCommand();
      if (!cmd) return '';
      if (cmd === 'frac' || cmd === 'dfrac' || cmd === 'tfrac') {
        return `<mfrac>${parseArg()}${parseArg()}</mfrac>`;
      }
      if (cmd === 'sqrt') {
        skipSpaces();
        let rootIndex: string | null = null;
        if (s[index] === '[') {
          index += 1;
          const inner = parseSequence(']');
          if (s[index] === ']') index += 1;
          rootIndex = wrapRow(inner);
        }
        const radicand = parseArg();
        return rootIndex
          ? `<mroot>${radicand}${rootIndex}</mroot>`
          : `<msqrt>${radicand}</msqrt>`;
      }
      if (
        cmd === 'text' ||
        cmd === 'textrm' ||
        cmd === 'texttt' ||
        cmd === 'operatorname'
      ) {
        const raw = readRawGroup();
        if (cmd === 'operatorname') return `<mi>${escapeHtml(raw)}</mi>`;
        return `<mtext>${escapeHtml(raw)}</mtext>`;
      }
      if (cmd === 'mathrm' || cmd === 'mathbf' || cmd === 'mathit') {
        const raw = readRawGroup();
        const variant =
          cmd === 'mathbf' ? 'bold' : cmd === 'mathit' ? 'italic' : 'normal';
        return `<mstyle mathvariant="${variant}">${texToMathML(
          raw,
        )}</mstyle>`;
      }
      if (cmd === 'left' || cmd === 'right') {
        skipSpaces();
        if (index >= s.length) return '';
        let delimiter: string;
        if (s[index] === '\\') {
          delimiter = texDelimiter(readCommand());
        } else {
          delimiter = texDelimiter(s[index]);
          index += 1;
        }
        if (!delimiter) return '';
        return `<mo stretchy="true">${escapeHtml(delimiter)}</mo>`;
      }
      if (cmd in TEX_SPACES) {
        return `<mspace width="${TEX_SPACES[cmd]}"></mspace>`;
      }
      if (cmd === 'quad') return '<mspace width="1em"></mspace>';
      if (cmd === 'qquad') return '<mspace width="2em"></mspace>';
      if (cmd === '\\') return '<mspace width="0.5em"></mspace>';
      if (TEX_SYMBOLS[cmd]) return `<mi>${TEX_SYMBOLS[cmd]}</mi>`;
      if (cmd === 'infty') return '<mi>∞</mi>';
      if (cmd === 'partial') return '<mi>∂</mi>';
      if (cmd === 'nabla') return '<mi>∇</mi>';
      if (TEX_OPERATORS[cmd]) {
        return `<mo>${TEX_OPERATORS[cmd]}</mo>`;
      }
      if (TEX_FUNCTIONS.has(cmd)) return `<mi>${cmd}</mi>`;
      if ('{}_%$&#'.includes(cmd)) {
        return `<mo>${escapeHtml(cmd)}</mo>`;
      }
      return `<mi>${escapeHtml(cmd)}</mi>`;
    }
    if (/[0-9]/.test(ch)) {
      const start = index;
      while (index < s.length && /[0-9.]/.test(s[index])) index += 1;
      return `<mn>${escapeHtml(s.slice(start, index))}</mn>`;
    }
    if (/[a-zA-Z]/.test(ch)) {
      index += 1;
      return `<mi>${escapeHtml(ch)}</mi>`;
    }
    if (ch === "'") {
      index += 1;
      return '<mo>′</mo>';
    }
    index += 1;
    const operators: Record<string, string> = {
      '-': '−',
      '*': '∗',
      '/': '/',
      '+': '+',
      '=': '=',
      '<': '<',
      '>': '>',
      '(': '(',
      ')': ')',
      '[': '[',
      ']': ']',
      '|': '|',
      ',': ',',
      ';': ';',
      ':': ':',
      '!': '!',
      '.': '.',
    };
    if (ch === '~') return '<mspace width="0.25em"></mspace>';
    if (ch === '&') return '';
    return `<mo>${escapeHtml(operators[ch] ?? ch)}</mo>`;
  }

  function parseSequence(stop?: string): string[] {
    const nodes: string[] = [];
    while (index < s.length) {
      skipSpaces();
      if (index >= s.length) break;
      const ch = s[index];
      if (stop && ch === stop) break;
      if (ch === '}') {
        if (stop === '}') break;
        index += 1;
        continue;
      }
      if (ch === '^' || ch === '_') {
        const isSub = ch === '_';
        index += 1;
        const first = parseArg();
        skipSpaces();
        const other = isSub ? '^' : '_';
        const base = nodes.pop() ?? '<mrow></mrow>';
        if (s[index] === other) {
          index += 1;
          const second = parseArg();
          nodes.push(
            isSub
              ? `<msubsup>${base}${first}${second}</msubsup>`
              : `<msubsup>${base}${second}${first}</msubsup>`,
          );
        } else {
          nodes.push(
            isSub
              ? `<msub>${base}${first}</msub>`
              : `<msup>${base}${first}</msup>`,
          );
        }
        continue;
      }
      const atom = parseAtom();
      if (atom) nodes.push(atom);
    }
    return nodes;
  }

  return parseSequence().join('');
}

const ASCII_SYMBOLS: Record<string, string> = {
  alpha: 'α',
  beta: 'β',
  gamma: 'γ',
  delta: 'δ',
  epsilon: 'ε',
  varepsilon: 'ε',
  zeta: 'ζ',
  eta: 'η',
  theta: 'θ',
  iota: 'ι',
  kappa: 'κ',
  lambda: 'λ',
  mu: 'μ',
  nu: 'ν',
  xi: 'ξ',
  omicron: 'ο',
  pi: 'π',
  rho: 'ρ',
  sigma: 'σ',
  tau: 'τ',
  upsilon: 'υ',
  phi: 'φ',
  varphi: 'φ',
  chi: 'χ',
  psi: 'ψ',
  omega: 'ω',
  Gamma: 'Γ',
  Delta: 'Δ',
  Theta: 'Θ',
  Lambda: 'Λ',
  Xi: 'Ξ',
  Pi: 'Π',
  Sigma: 'Σ',
  Phi: 'Φ',
  Psi: 'Ψ',
  Omega: 'Ω',
  oo: '∞',
};

const ASCII_OPERATORS: Record<string, string> = {
  '<=': '≤',
  '>=': '≥',
  '!=': '≠',
  '->': '→',
  '<-': '←',
  '+-': '±',
  xx: '×',
  '-:': '÷',
  '~=': '≅',
  '+': '+',
  '-': '−',
  '*': '⋅',
  '=': '=',
  '<': '<',
  '>': '>',
  '(': '(',
  ')': ')',
  '[': '[',
  ']': ']',
  '|': '|',
  ',': ',',
};

const ASCII_FUNCTIONS = new Set([
  'sin',
  'cos',
  'tan',
  'cot',
  'sec',
  'csc',
  'log',
  'ln',
  'exp',
  'lim',
  'max',
  'min',
  'det',
]);

type AsciiToken = {
  type: 'ident' | 'number' | 'string' | 'op';
  value: string;
};

function tokenizeAsciiMath(source: string): AsciiToken[] {
  const tokens: AsciiToken[] = [];
  const twoCharOps = ['<=', '>=', '!=', '->', '<-', '+-', 'xx', '-:', '~='];
  let index = 0;
  while (index < source.length) {
    const ch = source[index];
    if (/\s/.test(ch)) {
      index += 1;
      continue;
    }
    if (ch === '"') {
      let j = index + 1;
      let value = '';
      while (j < source.length && source[j] !== '"') {
        value += source[j];
        j += 1;
      }
      index = j < source.length ? j + 1 : j;
      tokens.push({ type: 'string', value });
      continue;
    }
    if (/[0-9]/.test(ch)) {
      let j = index;
      while (j < source.length && /[0-9.]/.test(source[j])) j += 1;
      tokens.push({ type: 'number', value: source.slice(index, j) });
      index = j;
      continue;
    }
    if (/[A-Za-z]/.test(ch)) {
      let j = index;
      while (j < source.length && /[A-Za-z]/.test(source[j])) j += 1;
      tokens.push({ type: 'ident', value: source.slice(index, j) });
      index = j;
      continue;
    }
    const two = source.slice(index, index + 2);
    if (twoCharOps.includes(two)) {
      tokens.push({ type: 'op', value: two });
      index += 2;
      continue;
    }
    tokens.push({ type: 'op', value: ch });
    index += 1;
  }
  return tokens;
}

function asciiMathToMathML(source: string): string {
  const tokens = tokenizeAsciiMath(source);
  let pos = 0;

  const peek = () => tokens[pos];
  const isStop = (stop: string[]) => {
    const token = peek();
    return !token || (token.type === 'op' && stop.includes(token.value));
  };
  const wrapRow = (nodes: string[]): string => {
    if (nodes.length === 0) return '<mrow></mrow>';
    if (nodes.length === 1) return nodes[0];
    return `<mrow>${nodes.join('')}</mrow>`;
  };

  function parseSequence(stop: string[]): string[] {
    const nodes: string[] = [];
    while (!isStop(stop)) {
      const token = peek();
      if (token.type === 'op' && token.value === ',') {
        pos += 1;
        nodes.push('<mo>,</mo>');
        continue;
      }
      nodes.push(parseTerm());
    }
    return nodes;
  }

  function parseTerm(): string {
    let left = parsePower();
    while (peek()?.type === 'op' && peek()?.value === '/') {
      pos += 1;
      const right = parsePower();
      left = `<mfrac>${left}${right}</mfrac>`;
    }
    return left;
  }

  function parseScript(): string {
    const token = peek();
    if (token?.type === 'op' && token.value === '(') {
      pos += 1;
      const inner = parseSequence([')']);
      if (peek()?.value === ')') pos += 1;
      return wrapRow(inner);
    }
    return parsePrimary();
  }

  function parsePower(): string {
    let base = parsePrimary();
    while (peek()?.type === 'op' && (peek()?.value === '^' || peek()?.value === '_')) {
      const op = peek()!.value;
      pos += 1;
      const script = parseScript();
      if (op === '^') base = `<msup>${base}${script}</msup>`;
      else base = `<msub>${base}${script}</msub>`;
    }
    return base;
  }

  function parseParenthesized(): string[] {
    // current token is `(`
    pos += 1;
    const inner = parseSequence([')']);
    if (peek()?.value === ')') pos += 1;
    return inner;
  }

  function parsePrimary(): string {
    const token = peek();
    if (!token) return '';
    if (token.type === 'string') {
      pos += 1;
      return `<mtext>${escapeHtml(token.value)}</mtext>`;
    }
    if (token.type === 'number') {
      pos += 1;
      return `<mn>${escapeHtml(token.value)}</mn>`;
    }
    if (token.type === 'ident') {
      pos += 1;
      const name = token.value;
      if (name === 'sqrt') {
        const tokenNext = peek();
        let inner: string[];
        if (tokenNext?.type === 'op' && tokenNext.value === '(') {
          inner = parseParenthesized();
        } else {
          inner = [parsePrimary()];
        }
        return `<msqrt>${wrapRow(inner)}</msqrt>`;
      }
      if (name === 'root') {
        let radicand: string[] = [];
        let rootIndex: string[] = [];
        if (peek()?.type === 'op' && peek()?.value === '(') {
          rootIndex = parseParenthesized();
        }
        if (peek()?.type === 'op' && peek()?.value === '(') {
          radicand = parseParenthesized();
        } else {
          radicand = [parsePrimary()];
        }
        return `<mroot>${wrapRow(radicand)}${wrapRow(rootIndex)}</mroot>`;
      }
      if (name === 'abs' || name === 'norm' || name === 'floor' || name === 'ceil') {
        const inner =
          peek()?.type === 'op' && peek()?.value === '('
            ? parseParenthesized()
            : [parsePrimary()];
        const open =
          name === 'abs'
            ? '|'
            : name === 'norm'
              ? '‖'
              : name === 'floor'
                ? '⌊'
                : '⌈';
        const close =
          name === 'abs'
            ? '|'
            : name === 'norm'
              ? '‖'
              : name === 'floor'
                ? '⌋'
                : '⌉';
        return `<mrow><mo>${open}</mo>${wrapRow(inner)}<mo>${close}</mo></mrow>`;
      }
      if (ASCII_SYMBOLS[name]) return `<mi>${ASCII_SYMBOLS[name]}</mi>`;
      if (ASCII_FUNCTIONS.has(name)) return `<mi>${name}</mi>`;
      if (name.length === 1) return `<mi>${escapeHtml(name)}</mi>`;
      return name
        .split('')
        .map(letter => `<mi>${escapeHtml(letter)}</mi>`)
        .join('');
    }
    pos += 1;
    const value = token.value;
    if (value === '(') {
      pos -= 1;
      const inner = parseParenthesized();
      return `<mrow><mo>(</mo>${wrapRow(inner)}<mo>)</mo></mrow>`;
    }
    if (value === '[') {
      pos -= 1;
      const inner = parseParenthesized();
      return `<mrow><mo>[</mo>${wrapRow(inner)}<mo>]</mo></mrow>`;
    }
    if (value === '{') {
      pos -= 1;
      const inner = parseParenthesized();
      return `<mrow>${wrapRow(inner)}</mrow>`;
    }
    if (ASCII_OPERATORS[value]) {
      return `<mo>${escapeHtml(ASCII_OPERATORS[value])}</mo>`;
    }
    return `<mo>${escapeHtml(value)}</mo>`;
  }

  return wrapRow(parseSequence([]));
}

function utf8Bytes(value: string): number[] {
  const bytes: number[] = [];
  for (let i = 0; i < value.length; i += 1) {
    const code = value.codePointAt(i)!;
    if (code > 0xffff) i += 1;
    if (code < 0x80) bytes.push(code);
    else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else if (code < 0x10000) {
      bytes.push(
        0xe0 | (code >> 12),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f),
      );
    } else {
      bytes.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 0x3f),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f),
      );
    }
  }
  return bytes;
}

function deflateStored(data: number[]): number[] {
  const out = [0x78, 0x01];
  if (data.length === 0) {
    out.push(0x01, 0x00, 0x00, 0xff, 0xff);
  } else {
    for (let offset = 0; offset < data.length; offset += 65535) {
      const chunk = data.slice(offset, offset + 65535);
      const final = offset + chunk.length >= data.length;
      out.push(final ? 0x01 : 0x00);
      out.push(chunk.length & 0xff, (chunk.length >> 8) & 0xff);
      const nlen = ~chunk.length & 0xffff;
      out.push(nlen & 0xff, (nlen >> 8) & 0xff);
      out.push(...chunk);
    }
  }
  let a = 1;
  let b = 0;
  for (const byte of data) {
    a = (a + byte) % 65521;
    b = (b + a) % 65521;
  }
  const adler = ((b << 16) | a) >>> 0;
  out.push(
    (adler >>> 24) & 0xff,
    (adler >>> 16) & 0xff,
    (adler >>> 8) & 0xff,
    adler & 0xff,
  );
  return out;
}

const BASE64URL =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

function base64UrlEncode(bytes: number[]): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const b1 = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const b2 = i + 2 < bytes.length ? bytes[i + 2] : 0;
    const triple = (b0 << 16) | (b1 << 8) | b2;
    out += BASE64URL[(triple >> 18) & 63];
    out += BASE64URL[(triple >> 12) & 63];
    out += i + 1 < bytes.length ? BASE64URL[(triple >> 6) & 63] : '=';
    out += i + 2 < bytes.length ? BASE64URL[triple & 63] : '=';
  }
  return out;
}

function krokiEncode(source: string): string {
  return base64UrlEncode(deflateStored(utf8Bytes(source)));
}

function isMarpDocument(source: string): boolean {
  const yaml = /^---\s*\n([\s\S]*?)\n(?:---|\.\.\.)\s*(?:\n|$)/.exec(
    source,
  );
  return Boolean(yaml && /^\s*marp\s*:\s*true\s*$/im.test(yaml[1]));
}

function preprocessMarpSlides(source: string): string {
  const lines = source.split('\n');
  const slides: Array<{ classes: string[]; lines: string[] }> = [
    { classes: [], lines: [] },
  ];
  let fence: { char: string; len: number } | null = null;
  let globalClasses: string[] = [];
  const classDirective =
    /^\s*<!--\s*(_?class)\s*:\s*([^>]+?)\s*-->\s*$/i;

  for (const line of lines) {
    if (fence) {
      slides[slides.length - 1].lines.push(line);
      const close = new RegExp(`^\\s*${fence.char}{${fence.len},}\\s*$`);
      if (close.test(line)) fence = null;
      continue;
    }
    const open = /^\s*(`{3,}|~{3,})/.exec(line);
    if (open) {
      fence = { char: open[1][0], len: open[1].length };
      slides[slides.length - 1].lines.push(line);
      continue;
    }
    const directive = classDirective.exec(line);
    if (directive) {
      const classes = directive[2]
        .split(/\s+/)
        .map(name => name.replace(/[^\w-]/g, ''))
        .filter(Boolean);
      if (directive[1] === '_class') {
        slides[slides.length - 1].classes.push(...classes);
      } else {
        globalClasses = classes;
        slides[slides.length - 1].classes.push(...classes);
      }
      continue;
    }
    if (/^\s*---\s*$/.test(line)) {
      slides.push({ classes: [...globalClasses], lines: [] });
      continue;
    }
    slides[slides.length - 1].lines.push(line);
  }

  const out: string[] = ['<div class="markdown-docs-slides">', ''];
  for (const slide of slides) {
    const classes = ['markdown-docs-slide', ...slide.classes];
    const body = slide.lines.join('\n').trim();
    out.push(`<section class="${classes.join(' ')}">`, '');
    if (body) out.push(body, '');
    out.push('</section>', '');
  }
  out.push('</div>', '');
  return out.join('\n');
}

function preprocessMath(source: string, tokens: string[]): string {
  const lines = source.split('\n');
  const out: string[] = [];
  let fence: { char: string; len: number } | null = null;
  let block: { opener: string; closer: string; lines: string[] } | null =
    null;

  for (const line of lines) {
    if (block) {
      const closeIndex = line.indexOf(block.closer);
      if (closeIndex === -1) {
        block.lines.push(line);
        continue;
      }
      block.lines.push(line.slice(0, closeIndex));
      const math = block.lines.join('\n').trim();
      const html = `<div class="markdown-docs-math markdown-docs-math-display"><math display="block">${texToMathML(
        math,
      )}</math></div>`;
      out.push('', pushMathToken(tokens, html), '');
      const suffix = line.slice(closeIndex + block.closer.length);
      if (suffix.trim()) out.push(suffix);
      block = null;
      continue;
    }
    if (fence) {
      out.push(line);
      const close = new RegExp(`^\\s*${fence.char}{${fence.len},}\\s*$`);
      if (close.test(line)) fence = null;
      continue;
    }
    const open = /^\s*(`{3,}|~{3,})/.exec(line);
    if (open) {
      fence = { char: open[1][0], len: open[1].length };
      out.push(line);
      continue;
    }

    let result = '';
    let index = 0;
    let openedBlock = false;
    while (index < line.length) {
      const ch = line[index];
      if (ch === '`') {
        let ticks = 1;
        while (index + ticks < line.length && line[index + ticks] === '`') {
          ticks += 1;
        }
        const run = '`'.repeat(ticks);
        const close = line.indexOf(run, index + ticks);
        if (close !== -1) {
          result += line.slice(index, close + ticks);
          index = close + ticks;
          continue;
        }
        result += run;
        index += ticks;
        continue;
      }
      if (ch === '$' && line[index + 1] === '$') {
        const end = line.indexOf('$$', index + 2);
        if (end !== -1) {
          const html = `<div class="markdown-docs-math markdown-docs-math-display"><math display="block">${texToMathML(
            line.slice(index + 2, end),
          )}</math></div>`;
          result += pushMathToken(tokens, html);
          index = end + 2;
          continue;
        }
        if (
          result.trim() === '' &&
          line.slice(index + 2).trim() === ''
        ) {
          block = { opener: '$$', closer: '$$', lines: [] };
          openedBlock = true;
          break;
        }
        result += ch;
        index += 1;
        continue;
      }
      if (ch === '\\' && line[index + 1] === '[') {
        const end = line.indexOf('\\]', index + 2);
        if (end !== -1) {
          const html = `<div class="markdown-docs-math markdown-docs-math-display"><math display="block">${texToMathML(
            line.slice(index + 2, end),
          )}</math></div>`;
          result += pushMathToken(tokens, html);
          index = end + 2;
          continue;
        }
        if (
          result.trim() === '' &&
          line.slice(index + 2).trim() === ''
        ) {
          block = { opener: '\\[', closer: '\\]', lines: [] };
          openedBlock = true;
          break;
        }
        result += ch;
        index += 1;
        continue;
      }
      if (ch === '\\' && line[index + 1] === '(') {
        const end = line.indexOf('\\)', index + 2);
        if (end !== -1) {
          const html = `<span class="markdown-docs-math markdown-docs-math-inline"><math>${texToMathML(
            line.slice(index + 2, end),
          )}</math></span>`;
          result += pushMathToken(tokens, html);
          index = end + 2;
          continue;
        }
      }
      result += ch;
      index += 1;
    }
    if (openedBlock) continue;
    out.push(result);
  }
  if (block) {
    out.push(block.opener, ...block.lines);
  }
  return out.join('\n');
}

function preprocessDiagramFences(
  source: string,
  tokens: string[],
): string {
  const lines = source.split('\n');
  const out: string[] = [];
  let index = 0;
  while (index < lines.length) {
    const line = lines[index];
    const open = /^(\s*)(`{3,}|~{3,})(.*)$/.exec(line);
    if (!open) {
      out.push(line);
      index += 1;
      continue;
    }
    const marker = open[2];
    const info = open[3].trim();
    const language = info.split(/\s+/)[0].toLowerCase();
    const char = marker[0];
    const close = new RegExp(`^\\s*${char === '`' ? '`' : '~'}{${marker.length},}\\s*$`);
    let end = index + 1;
    while (end < lines.length && !close.test(lines[end])) end += 1;
    if (end >= lines.length) {
      out.push(line);
      index += 1;
      continue;
    }
    const bodyLines = lines.slice(index + 1, end);
    if (language === 'asciimath' || language === 'am') {
      const math = asciiMathToMathML(bodyLines.join('\n').trim());
      const html = `<div class="markdown-docs-math markdown-docs-asciimath"><math display="block">${math}</math></div>`;
      out.push('', pushMathToken(tokens, html), '');
    } else if (language === 'svg') {
      const svg = bodyLines.join('\n').trim();
      if (svg) {
        const html = `<div class="markdown-docs-embed markdown-docs-svg">${svg}</div>`;
        out.push('', pushMathToken(tokens, html), '');
      } else {
        out.push(...lines.slice(index, end + 1));
      }
    } else if (language === 'mathml' || language === 'mml') {
      const trimmed = bodyLines.join('\n').trim();
      const math = /^<math[\s>]/i.test(trimmed)
        ? trimmed
        : `<math display="block">${trimmed}</math>`;
      const html = `<div class="markdown-docs-math markdown-docs-mathml">${math}</div>`;
      out.push('', pushMathToken(tokens, html), '');
    } else if (/^kroki-[a-z][a-z0-9-]*$/.test(language)) {
      const type = language.slice('kroki-'.length);
      const body = bodyLines.join('\n').replace(/\n$/, '');
      const src = `https://kroki.io/${type}/svg/${krokiEncode(body)}`;
      const html = `<div class="markdown-docs-diagram markdown-docs-kroki" data-kroki-type="${type}"><img src="${escapeHtml(
        src,
      )}" alt="Kroki ${type} diagram"></div>`;
      out.push('', pushMathToken(tokens, html), '');
    } else {
      out.push(...lines.slice(index, end + 1));
    }
    index = end + 1;
  }
  return out.join('\n');
}

export function prepareMarkdown(source: string): {
  markdown: string;
  data: MarkdownExtensionData;
} {
  let markdown = source.replace(/\r\n?/g, '\n');
  const marp = isMarpDocument(markdown);
  markdown = stripFrontmatter(markdown);
  if (marp) markdown = preprocessMarpSlides(markdown);
  const mathTokens: string[] = [];
  markdown = preprocessMath(markdown, mathTokens);
  markdown = preprocessEscapeAll(markdown);
  markdown = preprocessDiagramFences(markdown, mathTokens);
  const extracted = extractAbbreviations(markdown);
  const bibliography = extractBibliography(extracted.markdown);
  markdown = preprocessMdInHtmlBlocks(bibliography.markdown);
  markdown = preprocessEndnotesMarker(markdown);
  markdown = preprocessDirectives(markdown);
  markdown = preprocessTabs(markdown);
  markdown = preprocessFancyLists(markdown);
  markdown = preprocessTocMarker(markdown);
  markdown = preprocessMystTargets(markdown);
  markdown = transformInline(markdown, bibliography.citations);
  markdown = preprocessMystRoles(markdown);
  markdown = preprocessMdInHtmlSpans(markdown);
  markdown = restoreMathTokens(markdown, mathTokens);
  return {
    markdown,
    data: {
      abbreviations: extracted.abbreviations,
      fences: extractFences(markdown),
    },
  };
}

const SKIP_ABBR = new Set(['code', 'pre', 'kbd', 'abbr', 'script', 'style']);

function element(
  tagName: string,
  properties: Record<string, unknown> = {},
  children: unknown[] = [],
): any {
  return { type: 'element', tagName, properties, children };
}

function textNode(value: string): any {
  return { type: 'text', value };
}

function textOf(node: any): string {
  if (!node) return '';
  if (node.type === 'text') return node.value ?? '';
  if (Array.isArray(node.children)) {
    return node.children.map(textOf).join('');
  }
  return '';
}

function isElement(node: any, tagName?: string): boolean {
  return (
    node?.type === 'element' &&
    (tagName === undefined || node.tagName === tagName)
  );
}

function hasClass(node: any, name: string): boolean {
  return classList(node).includes(name);
}

function addClass(node: any, name: string) {
  const classes = classList(node);
  if (!classes.includes(name)) classes.push(name);
  node.properties.className = classes;
}

const ATTR_TOKEN = /([#.]?[\w-]+)(?:=(?:"([^"]*)"|'([^']*)'|([^\s]+)))?/g;

function applyAttributeList(node: any, raw: string): boolean {
  const cleaned = raw.replace(/^\s*:\s*/, '');
  let applied = false;
  let match: RegExpExecArray | null;
  ATTR_TOKEN.lastIndex = 0;
  while ((match = ATTR_TOKEN.exec(cleaned))) {
    const key = match[1];
    const value = match[2] ?? match[3] ?? match[4];
    if (key.startsWith('.')) {
      addClass(node, key.slice(1));
      applied = true;
    } else if (key.startsWith('#')) {
      node.properties.id = key.slice(1);
      applied = true;
    } else if (['title', 'target', 'rel', 'dir', 'lang'].includes(key)) {
      if (value !== undefined) node.properties[key] = value;
      applied = true;
    } else if (
      [
        'linenums',
        'linenos',
        'line_numbers',
        'hl_lines',
        'linewrap',
        'fold',
        'collapse',
      ].includes(key)
    ) {
      node.properties[key] = value === undefined ? 'true' : value;
      applied = true;
    } else if (
      ['width', 'height', 'srcset', 'sizes', 'loading', 'decoding', 'alt'].includes(
        key,
      ) &&
      value !== undefined
    ) {
      node.properties[key === 'srcset' ? 'srcSet' : key] = value;
      applied = true;
    } else if (key.startsWith('data-') && value !== undefined) {
      node.properties[key] = value;
      applied = true;
    }
  }
  return applied;
}

function lastTextNode(node: any): any | null {
  if (node?.type === 'text') return node;
  if (!Array.isArray(node?.children)) return null;
  for (let i = node.children.length - 1; i >= 0; i -= 1) {
    const found = lastTextNode(node.children[i]);
    if (found) return found;
  }
  return null;
}

function removeTrailing(node: any, count: number) {
  const target = lastTextNode(node);
  if (!target) return;
  target.value = target.value.slice(
    0,
    Math.max(0, target.value.length - count),
  );
  if (!target.value) {
    // Leave an empty text node in place: harmless and avoids tree surgery.
    target.value = '';
  }
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

const HEADING = /^h[1-6]$/;

function buildToc(
  headings: Array<{ id: string; level: number; text: string }>,
): any {
  const toc = element('div', { className: ['markdown-docs-toc'] });
  if (headings.length === 0) return toc;

  const stack: Array<{ level: number; list: any }> = [];
  const firstList = element('ul');
  toc.children.push(firstList);
  stack.push({ level: headings[0].level, list: firstList });

  for (const heading of headings) {
    while (stack.length && heading.level < stack[stack.length - 1].level) {
      stack.pop();
    }
    if (!stack.length) {
      const list = element('ul');
      toc.children.push(list);
      stack.push({ level: heading.level, list });
    } else if (heading.level > stack[stack.length - 1].level) {
      const parentList = stack[stack.length - 1].list;
      const parentItem = parentList.children[parentList.children.length - 1];
      const list = element('ul');
      if (parentItem) parentItem.children.push(list);
      else parentList.children.push(list);
      stack.push({ level: heading.level, list });
    }
    const list = stack[stack.length - 1].list;
    list.children.push(
      element('li', {}, [
        element('a', { href: `#${heading.id}` }, [textNode(heading.text)]),
      ]),
    );
  }
  return toc;
}

function replaceAbbreviations(
  node: any,
  abbreviations: Abbreviation[],
  skip: boolean,
) {
  if (!Array.isArray(node?.children)) return;
  const nextSkip =
    skip ||
    (isElement(node) &&
      (SKIP_ABBR.has(node.tagName) ||
        hasClass(node, 'markdown-docs-code-block') ||
        hasClass(node, 'markdown-docs-code-title')));
  const output: any[] = [];

  for (const child of node.children) {
    if (child.type !== 'text' || nextSkip || abbreviations.length === 0) {
      if (isElement(child))
        replaceAbbreviations(child, abbreviations, nextSkip);
      output.push(child);
      continue;
    }

    let segments: Array<{ text?: string; element?: any }> = [
      { text: child.value },
    ];
    for (const abbr of abbreviations) {
      const matcher = new RegExp(
        `(^|[^A-Za-z0-9_])(${escapeRegExp(abbr.term)})(?![A-Za-z0-9_])`,
        'g',
      );
      const next: Array<{ text?: string; element?: any }> = [];
      for (const segment of segments) {
        if (segment.text === undefined) {
          next.push(segment);
          continue;
        }
        let last = 0;
        let match: RegExpExecArray | null;
        matcher.lastIndex = 0;
        while ((match = matcher.exec(segment.text))) {
          const start = match.index + match[1].length;
          const termStart = match.index;
          if (termStart > last) {
            next.push({ text: segment.text.slice(last, termStart) });
          }
          next.push({
            element: element('abbr', { title: abbr.title }, [
              textNode(match[2]),
            ]),
          });
          last = start + match[2].length;
        }
        if (last < segment.text.length) {
          next.push({ text: segment.text.slice(last) });
        }
      }
      segments = next;
    }

    for (const segment of segments) {
      if (segment.element) output.push(segment.element);
      else if (segment.text) output.push(textNode(segment.text));
    }
  }

  node.children = output;
}

type ExtensionContext = {
  headings: Array<{ id: string; level: number; text: string }>;
  usedIds: Set<string>;
  foldIndex: number;
  tabGroupIndex: number;
  fenceForPre: WeakMap<object, FenceOptions>;
};

function classList(node: any): string[] {
  const className = node?.properties?.className;
  if (Array.isArray(className)) return className.map(String);
  if (typeof className === 'string' && className) {
    return className.split(/\s+/).filter(Boolean);
  }
  return [];
}

function truthyProperty(value: unknown): boolean {
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === 'string') {
    const lowered = value.toLowerCase();
    return (
      value !== '' &&
      lowered !== '0' &&
      lowered !== 'false' &&
      lowered !== 'none'
    );
  }
  return Boolean(value);
}

function tokensToNodes(tokens: HighlightToken[]): any[] {
  return tokens.map(token =>
    token.className
      ? element('span', { className: [token.className] }, [
          textNode(token.value),
        ])
      : textNode(token.value),
  );
}

function transformInlineCode(code: any) {
  const raw = textOf(code);
  const match = /^#!([\w+-]+)\s+([\s\S]+)$/.exec(raw);
  if (!match) return;
  const language = match[1].toLowerCase();
  code.children = tokensToNodes(highlightCode(match[2], language));
  addClass(code, 'hljs');
  addClass(code, `language-${language}`);
}

type CodeAnnotation = {
  markers: Map<number, number>;
  source: string;
};

const ANNOTATION_LINE = /(?:^|\s)(?:#|\/\/|--|%|;)\s*\((\d+)\)\s*$/;

function parseAnnotations(pre: any): CodeAnnotation | null {
  const code = (pre.children ?? []).find((child: any) =>
    isElement(child, 'code'),
  );
  if (!code) return null;
  if (!classList(code).some(name => name.startsWith('language-'))) {
    return null;
  }

  const markers = new Map<number, number>();
  const lines = textOf(code)
    .split('\n')
    .map((line, index) => {
      const match = ANNOTATION_LINE.exec(line);
      if (!match) return line;
      const marker = Number(match[1]);
      if (marker < 1) return line;
      markers.set(index, marker);
      return line.slice(0, match.index);
    });
  if (markers.size === 0) return null;
  return { markers, source: lines.join('\n') };
}

const EMBED_LANGUAGES = new Set([
  'iframe',
  'video',
  'audio',
  'youtube',
  'vimeo',
]);

function youtubeId(value: string, allowBare = false): string | null {
  const url = value.trim();
  if (allowBare && /^[\w-]{6,}$/.test(url) && !url.includes('.')) return url;
  const match =
    /^(?:https?:\/\/)?(?:www\.)?(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtube-nocookie\.com\/embed\/)([\w-]{6,})(?:[?&#/].*)?$/i.exec(
      url,
    );
  return match ? match[1] : null;
}

function vimeoId(value: string, allowBare = false): string | null {
  const url = value.trim();
  if (allowBare && /^\d+$/.test(url)) return url;
  const match =
    /^(?:https?:\/\/)?(?:(?:www|player)\.)?vimeo\.com\/(?:video\/)?(\d+)(?:[?#/].*)?$/i.exec(
      url,
    );
  return match ? match[1] : null;
}

export function isSafeMediaUrl(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  const url = value.trim();
  if (!url || /[\u0000-\u001f\s\\]/.test(url)) return false;
  if (/^https?:\/\//i.test(url)) return true;
  if (/^[a-z][a-z0-9+.-]*:/i.test(url)) return false;
  return !url.startsWith('//');
}

// Raster images only. SVG data URLs can carry scripts and active content.
const SAFE_IMAGE_DATA_URL =
  /^data:image\/(?:png|jpe?g|gif|webp);base64,[A-Za-z0-9+/=\s]+$/i;

export function isSafeImageUrl(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  const url = value.trim();
  if (/^data:/i.test(url)) return SAFE_IMAGE_DATA_URL.test(url);
  return isSafeMediaUrl(url);
}

export function isAbsoluteHttpUrl(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  const url = value.trim();
  if (!url || /[\u0000-\u001f\s\\]/.test(url)) return false;
  return /^https?:\/\/[^/\s]+/i.test(url);
}

const GENERATED_IFRAMES = new WeakSet<object>();

function embedIframe(properties: Record<string, unknown>): any {
  const frame = element('iframe', properties);
  GENERATED_IFRAMES.add(frame);
  return frame;
}

function mediaEmbed(kind: string, child: any): any {
  return element(
    'div',
    { className: ['markdown-docs-embed', `markdown-docs-${kind}`] },
    [child],
  );
}

function embedForId(kind: 'youtube' | 'vimeo', id: string): any {
  const src =
    kind === 'youtube'
      ? `https://www.youtube.com/embed/${id}`
      : `https://player.vimeo.com/video/${id}`;
  return mediaEmbed(
    kind,
    embedIframe({
      src,
      title: kind === 'youtube' ? 'YouTube video' : 'Vimeo video',
      loading: 'lazy',
      allowFullScreen: true,
      frameBorder: '0',
      allow:
        'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture',
    }),
  );
}

function embedFromUrl(value: string): any | null {
  const youtube = youtubeId(value);
  if (youtube) return embedForId('youtube', youtube);
  const vimeo = vimeoId(value);
  if (vimeo) return embedForId('vimeo', vimeo);
  return null;
}

function buildFencedEmbed(language: string, source: string): any | null {
  const value =
    source
      .split('\n')
      .map(line => line.trim())
      .find(Boolean) ?? '';
  if (!value) return null;
  if (language === 'youtube' || language === 'vimeo') {
    const id =
      language === 'youtube'
        ? youtubeId(value, true)
        : vimeoId(value, true);
    return id ? embedForId(language, id) : null;
  }
  if (language === 'iframe') {
    if (!isAbsoluteHttpUrl(value)) return null;
    return mediaEmbed(
      'iframe',
      embedIframe({
        src: value,
        title: 'Embedded content',
        loading: 'lazy',
      }),
    );
  }
  if (language === 'video') {
    if (!isSafeMediaUrl(value)) return null;
    return mediaEmbed(
      'video',
      element('video', { src: value, controls: true, preload: 'metadata' }),
    );
  }
  if (language === 'audio') {
    if (!isSafeMediaUrl(value)) return null;
    return mediaEmbed(
      'audio',
      element('audio', { src: value, controls: true, preload: 'metadata' }),
    );
  }
  return null;
}

function transformCodePre(
  pre: any,
  ctx: ExtensionContext,
  annotation?: CodeAnnotation,
): any {
  const code = (pre.children ?? []).find((child: any) =>
    isElement(child, 'code'),
  );
  if (!code) return pre;

  const codeClasses = classList(code);
  const languageClass = codeClasses.find(name => name.startsWith('language-'));
  if (!languageClass) return pre;
  const language = languageClass.slice('language-'.length).toLowerCase();

  if (EMBED_LANGUAGES.has(language)) {
    const embed = buildFencedEmbed(language, textOf(code));
    if (embed) return embed;
    return pre;
  }

  const fence = ctx.fenceForPre.get(pre);

  const preClasses = classList(pre);
  const allClasses = new Set([...preClasses, ...codeClasses]);
  const hasOption = (name: string) =>
    allClasses.has(name) || truthyProperty(pre.properties[name]);
  const title =
    fence?.title ??
    (typeof pre.properties.title === 'string'
      ? pre.properties.title
      : undefined);
  const linewrap = Boolean(fence?.linewrap) || hasOption('linewrap');
  const codehilite = Boolean(fence?.codehilite) || hasOption('codehilite');
  const linenos =
    Boolean(fence?.linenos) ||
    ['linenos', 'linenums', 'line_numbers'].some(hasOption);
  const attrLines = parseLineNumbers(
    typeof pre.properties.hl_lines === 'string'
      ? pre.properties.hl_lines
      : undefined,
  );
  const hlLines = new Set([...(fence?.hlLines ?? []), ...attrLines]);

  let foldLines = fence?.fold;
  if (foldLines === undefined) {
    const attrFold = pre.properties.fold ?? pre.properties.collapse;
    if (typeof attrFold === 'string') {
      foldLines = parseFoldOption(attrFold);
    } else if (hasOption('fold') || hasOption('collapse')) {
      foldLines = DEFAULT_FOLD_LINES;
    }
  }

  const source = annotation?.source ?? textOf(code);
  const tokens = highlightCode(source, language);
  const lines: HighlightToken[][] = [[]];
  for (const token of tokens) {
    const parts = token.value.split('\n');
    parts.forEach((part, index) => {
      if (index > 0) lines.push([]);
      if (part) {
        lines[lines.length - 1].push({
          className: token.className,
          value: part,
        });
      }
    });
  }
  // remark keeps the newline before the closing fence as an empty last line.
  if (lines.length > 1 && lines[lines.length - 1].length === 0) {
    lines.pop();
  }

  const foldActive =
    foldLines !== undefined && foldLines > 0 && lines.length > foldLines;

  code.children = lines.map((lineTokens, index) => {
    const classes = ['markdown-docs-code-line'];
    if (hlLines.has(index + 1)) classes.push('hl');
    if (foldActive && foldLines !== undefined && index + 1 > foldLines) {
      classes.push('markdown-docs-fold-hidden');
    }
    const children = tokensToNodes(lineTokens);
    const marker = annotation?.markers.get(index);
    if (marker !== undefined) {
      children.push(
        element(
          'span',
          { className: ['markdown-docs-annotation-marker'] },
          [textNode(`(${marker})`)],
        ),
      );
    }
    return element(
      'span',
      { className: classes },
      children.length > 0 ? children : [textNode('')],
    );
  });
  addClass(code, 'hljs');

  const classes = new Set([...preClasses, 'markdown-docs-pre']);
  if (codehilite) classes.add('codehilite');
  if (linenos) classes.add('linenos');
  if (linewrap) classes.add('linewrap');
  pre.properties.className = Array.from(classes);

  if (!title && !foldActive) return pre;

  const wrapperClasses = ['markdown-docs-code-block'];
  if (foldActive) wrapperClasses.push('markdown-docs-foldable');
  const children: any[] = [];
  if (title) {
    children.push(
      element('div', { className: ['markdown-docs-code-title'] }, [
        textNode(title),
      ]),
    );
  }
  if (foldActive && foldLines !== undefined) {
    const foldId = `markdown-docs-fold-${ctx.foldIndex}`;
    ctx.foldIndex += 1;
    const input = element('input', {
      type: 'checkbox',
      id: foldId,
      className: ['markdown-docs-fold-input'],
    });
    const label = element(
      'label',
      { htmlFor: foldId, className: ['markdown-docs-fold-label'] },
      [
        element('span', { className: ['markdown-docs-fold-more'] }, [
          textNode(`Show all (${lines.length} lines)`),
        ]),
        element('span', { className: ['markdown-docs-fold-less'] }, [
          textNode('Show less'),
        ]),
      ],
    );
    children.push(input, pre, label);
  } else {
    children.push(pre);
  }
  return element('div', { className: wrapperClasses }, children);
}

function groupTabs(parent: any, ctx: ExtensionContext) {
  const children: any[] = parent.children ?? [];
  const result: any[] = [];
  let index = 0;

  while (index < children.length) {
    const child = children[index];
    if (!isElement(child, 'div') || !hasClass(child, 'markdown-docs-tab')) {
      result.push(child);
      index += 1;
      continue;
    }
    const tabs: any[] = [];
    while (index < children.length) {
      const current = children[index];
      if (isElement(current, 'div') && hasClass(current, 'markdown-docs-tab')) {
        tabs.push(current);
        index += 1;
        continue;
      }
      if (current?.type === 'text' && String(current.value).trim() === '') {
        let next = index + 1;
        while (
          next < children.length &&
          children[next]?.type === 'text' &&
          String(children[next].value).trim() === ''
        ) {
          next += 1;
        }
        if (
          next < children.length &&
          isElement(children[next], 'div') &&
          hasClass(children[next], 'markdown-docs-tab')
        ) {
          index = next;
          continue;
        }
      }
      break;
    }
    const groupName = `markdown-docs-tabs-${ctx.tabGroupIndex}`;
    ctx.tabGroupIndex += 1;
    let selectedIndex = tabs.findIndex(tab =>
      hasClass(tab, 'markdown-docs-tab-selected'),
    );
    if (selectedIndex < 0) selectedIndex = 0;
    const tabChildren: any[] = [];
    tabs.forEach((tab, tabIndex) => {
      const id = `${groupName}-${tabIndex}`;
      const input = element('input', {
        type: 'radio',
        name: groupName,
        id,
        className: ['markdown-docs-tab-input'],
      });
      if (tabIndex === selectedIndex) input.properties.checked = true;
      const title =
        typeof tab.properties.title === 'string' ? tab.properties.title : '';
      const label = element(
        'label',
        { htmlFor: id, className: ['markdown-docs-tab-label'] },
        [textNode(title)],
      );
      const content = element(
        'div',
        { className: ['markdown-docs-tab-content'] },
        tab.children ?? [],
      );
      tabChildren.push(input, label, content);
    });
    result.push(
      element('div', { className: ['markdown-docs-tabs'] }, tabChildren),
    );
  }

  parent.children = result;
}

function nextAnnotationList(
  children: any[],
  start: number,
): { index: number; list: any; items: any[] } | null {
  let index = start + 1;
  while (
    index < children.length &&
    children[index]?.type === 'text' &&
    !String(children[index].value).trim()
  ) {
    index += 1;
  }
  const list = children[index];
  if (!isElement(list, 'ol')) return null;
  const items = (list.children ?? []).filter((child: any) =>
    isElement(child, 'li'),
  );
  return items.length > 0 ? { index, list, items } : null;
}

function wrapAnnotatedCode(list: any, items: any[], block: any): any {
  const classes = new Set(classList(list));
  classes.add('markdown-docs-annotations');
  list.properties.className = Array.from(classes);
  items.forEach((item, itemIndex) => {
    item.children = [
      element(
        'span',
        { className: ['markdown-docs-annotation-marker'] },
        [textNode(`(${itemIndex + 1})`)],
      ),
      ...(item.children ?? []),
    ];
  });
  return element('div', { className: ['markdown-docs-annotated-code'] }, [
    block,
    list,
  ]);
}

function splitDefinitionParagraph(
  paragraph: any,
): { term: any[]; definition: any[] } | null {
  const children: any[] = paragraph.children ?? [];
  for (let i = 0; i < children.length; i += 1) {
    const child = children[i];
    if (child?.type !== 'text' || !/\n:\s+/.test(child.value ?? '')) continue;
    const match = /\n:\s+/.exec(child.value)!;
    const before = child.value.slice(0, match.index);
    const after = child.value.slice(match.index + match[0].length);
    const term: any[] = children.slice(0, i);
    if (before) term.push(textNode(before));
    const definition: any[] = [];
    if (after) definition.push(textNode(after));
    definition.push(...children.slice(i + 1));
    return { term, definition };
  }
  return null;
}

function groupCards(parent: any) {
  if (hasClass(parent, 'markdown-docs-cards')) return;
  const children: any[] = parent.children ?? [];
  const result: any[] = [];
  let index = 0;

  while (index < children.length) {
    const child = children[index];
    if (!isElement(child, 'div') || !hasClass(child, 'markdown-docs-card')) {
      result.push(child);
      index += 1;
      continue;
    }
    const cards: any[] = [];
    while (index < children.length) {
      const current = children[index];
      if (isElement(current, 'div') && hasClass(current, 'markdown-docs-card')) {
        const title =
          typeof current.properties?.title === 'string'
            ? current.properties.title
            : '';
        if (current.properties) delete current.properties.title;
        if (title) {
          current.children = [
            element('div', { className: ['markdown-docs-card-title'] }, [
              textNode(title),
            ]),
            ...(current.children ?? []),
          ];
        }
        cards.push(current);
        index += 1;
        continue;
      }
      if (current?.type === 'text' && String(current.value).trim() === '') {
        let next = index + 1;
        while (
          next < children.length &&
          children[next]?.type === 'text' &&
          String(children[next].value).trim() === ''
        ) {
          next += 1;
        }
        if (
          next < children.length &&
          isElement(children[next], 'div') &&
          hasClass(children[next], 'markdown-docs-card')
        ) {
          index = next;
          continue;
        }
      }
      break;
    }
    result.push(element('div', { className: ['markdown-docs-cards'] }, cards));
  }

  parent.children = result;
}

function transformLinks(parent: any) {
  const children: any[] = parent.children ?? [];
  for (let i = 0; i < children.length; i += 1) {
    const child = children[i];
    if (!isElement(child, 'a')) continue;
    const first = child.children?.[0];
    if (first?.type === 'text') {
      const button = /^!button(--primary)?\s+/.exec(first.value ?? '');
      if (button) {
        first.value = first.value.slice(button[0].length);
        addClass(child, 'md-button');
        if (button[1]) addClass(child, 'md-button--primary');
      }
    }
    const next = children[i + 1];
    if (next?.type === 'text') {
      const match = /^\s*\{:?\s*([^{}\n]*)\}\s*/.exec(next.value ?? '');
      if (match && applyAttributeList(child, match[1])) {
        const rest = next.value.slice(match[0].length);
        if (rest) next.value = rest;
        else children.splice(i + 1, 1);
      }
    }
  }
}

function transformImages(parent: any) {
  const children: any[] = parent.children ?? [];
  for (let i = 0; i < children.length; i += 1) {
    const child = children[i];
    if (!isElement(child, 'img')) continue;
    const next = children[i + 1];
    if (next?.type === 'text') {
      const match = /^\s*\{:?\s*([^{}\n]*)\}\s*/.exec(next.value ?? '');
      if (match && applyAttributeList(child, match[1])) {
        const rest = next.value.slice(match[0].length);
        if (rest) next.value = rest;
        else children.splice(i + 1, 1);
      }
    }
  }
}

function transformTaskList(list: any) {
  addClass(list, 'markdown-docs-task-list');
  const enableCheckbox = (node: any) => {
    if (isElement(node, 'input') && node.properties?.type === 'checkbox') {
      delete node.properties.disabled;
      addClass(node, 'markdown-docs-task-checkbox');
      return;
    }
    for (const child of node?.children ?? []) enableCheckbox(child);
  };
  for (const item of list.children ?? []) {
    if (!isElement(item, 'li') || !hasClass(item, 'task-list-item')) continue;
    addClass(item, 'markdown-docs-task-item');
    enableCheckbox(item);
  }
}

function trimCaptionChildren(children: any[]): any[] {
  let start = 0;
  let end = children.length;
  while (
    start < end &&
    children[start]?.type === 'text' &&
    !String(children[start].value).trim()
  ) {
    start += 1;
  }
  while (
    end > start &&
    children[end - 1]?.type === 'text' &&
    !String(children[end - 1].value).trim()
  ) {
    end -= 1;
  }
  return children.slice(start, end);
}

function wrapCaptions(parent: any) {
  const children: any[] = parent.children ?? [];
  const result: any[] = [];

  for (const child of children) {
    if (isElement(child, 'div') && hasClass(child, 'markdown-docs-caption')) {
      const prepend = hasClass(child, 'markdown-docs-caption-prepend');
      const figcaption = element(
        'figcaption',
        { className: ['markdown-docs-figcaption'] },
        trimCaptionChildren(child.children ?? []),
      );
      let prevIndex = result.length - 1;
      while (
        prevIndex >= 0 &&
        result[prevIndex]?.type === 'text' &&
        !String(result[prevIndex].value).trim()
      ) {
        prevIndex -= 1;
      }
      const previous = result[prevIndex];
      if (isElement(previous)) {
        const figure = element(
          'figure',
          { className: ['markdown-docs-figure'] },
          prepend ? [figcaption, previous] : [previous, figcaption],
        );
        result.splice(prevIndex, result.length - prevIndex, figure);
      } else {
        result.push(
          element('figure', { className: ['markdown-docs-figure'] }, [
            figcaption,
          ]),
        );
      }
      continue;
    }
    result.push(child);
  }

  parent.children = result;
}

function transformGalleries(parent: any) {
  const children: any[] = parent.children ?? [];
  for (const child of children) {
    if (
      !isElement(child, 'div') ||
      !(hasClass(child, 'markdown-docs-gallery') || hasClass(child, 'gallery'))
    ) {
      continue;
    }
    addClass(child, 'markdown-docs-gallery');
    const title =
      typeof child.properties?.title === 'string' ? child.properties.title : '';
    if (child.properties) delete child.properties.title;
    const galleryFigure = (img: any) => {
      const alt =
        typeof img.properties?.alt === 'string' ? img.properties.alt : '';
      return element(
        'figure',
        { className: ['markdown-docs-gallery-item'] },
        alt ? [img, element('figcaption', {}, [textNode(alt)])] : [img],
      );
    };
    const collect = (nodes: any[]): any[] => {
      const out: any[] = [];
      for (const node of nodes) {
        if (isElement(node, 'img')) {
          out.push(galleryFigure(node));
        } else if (
          isElement(node, 'p') ||
          isElement(node, 'figure') ||
          isElement(node, 'a')
        ) {
          const nested = collect(node.children ?? []);
          if (
            nested.some(
              item =>
                isElement(item, 'figure') &&
                hasClass(item, 'markdown-docs-gallery-item'),
            )
          ) {
            out.push(...nested);
          } else {
            out.push(node);
          }
        } else {
          out.push(node);
        }
      }
      return out;
    };
    const body = collect(child.children ?? []);
    const next: any[] = [];
    if (title) {
      next.push(
        element('div', { className: ['markdown-docs-gallery-title'] }, [
          textNode(title),
        ]),
      );
    }
    next.push(...body);
    child.children = next;
  }
}

function transformMediaParagraphs(parent: any) {
  const children: any[] = parent.children ?? [];
  const result: any[] = [];
  for (const child of children) {
    if (isElement(child, 'p')) {
      const meaningful = (child.children ?? []).filter(
        (node: any) => !(node?.type === 'text' && !String(node.value).trim()),
      );
      if (meaningful.length === 1 && isElement(meaningful[0], 'a')) {
        const node = meaningful[0];
        const href =
          typeof node.properties?.href === 'string' ? node.properties.href : '';
        const label = textOf(node).trim();
        if (href && (!label || label === href)) {
          const embed = embedFromUrl(href);
          if (embed) {
            result.push(embed);
            continue;
          }
        }
      }
    }
    result.push(child);
  }
  parent.children = result;
}

function transformCrossReferences(parent: any, ctx: ExtensionContext) {
  if (
    parent?.tagName === 'a' ||
    parent?.tagName === 'code' ||
    parent?.tagName === 'pre'
  ) {
    return;
  }
  const children: any[] = parent.children ?? [];
  const result: any[] = [];
  let changed = false;
  for (const child of children) {
    if (child?.type !== 'text') {
      result.push(child);
      continue;
    }
    const value = String(child.value);
    const pattern = /\[#([\w-]+)(?:\|([^\]\n]+))?\]/g;
    let last = 0;
    let match: RegExpExecArray | null;
    let had = false;
    while ((match = pattern.exec(value))) {
      had = true;
      changed = true;
      if (match.index > last) {
        result.push(textNode(value.slice(last, match.index)));
      }
      const id = match[1];
      const heading = ctx.headings.find(item => item.id === id);
      const label = (match[2] ?? heading?.text ?? id).trim();
      result.push(
        element('a', { href: `#${id}`, className: ['markdown-docs-xref'] }, [
          textNode(label),
        ]),
      );
      last = match.index + match[0].length;
    }
    if (!had) {
      result.push(child);
    } else if (last < value.length) {
      result.push(textNode(value.slice(last)));
    }
  }
  if (changed) parent.children = result;
}

function transformCrossReferencesTree(node: any, ctx: ExtensionContext) {
  if (!Array.isArray(node?.children)) return;
  for (const child of node.children) {
    if (
      isElement(child) &&
      child.tagName !== 'a' &&
      child.tagName !== 'code' &&
      child.tagName !== 'pre'
    ) {
      transformCrossReferencesTree(child, ctx);
    }
  }
  transformCrossReferences(node, ctx);
}

const QUARTO_PREFIXES: Record<string, string> = {
  fig: 'Figure',
  tbl: 'Table',
  sec: 'Section',
  eq: 'Equation',
  lst: 'Listing',
};

function transformQuartoRefsTree(tree: any) {
  const ids = new Set<string>();
  const labels = new Map<string, string>();
  const counters: Record<string, number> = {};
  const collect = (node: any) => {
    if (!Array.isArray(node?.children)) return;
    for (const child of node.children) {
      if (!isElement(child)) continue;
      const id =
        typeof child.properties?.id === 'string' ? child.properties.id : '';
      if (id) {
        ids.add(id);
        const prefix = /^(fig|tbl|sec|eq|lst)-/.exec(id)?.[1];
        if (prefix) {
          counters[prefix] = (counters[prefix] ?? 0) + 1;
          labels.set(id, `${QUARTO_PREFIXES[prefix]} ${counters[prefix]}`);
        }
      }
      collect(child);
    }
  };
  collect(tree);
  if (ids.size === 0) return;
  const replace = (parent: any) => {
    if (!Array.isArray(parent?.children)) return;
    const result: any[] = [];
    for (const child of parent.children) {
      if (isElement(child)) {
        if (['a', 'code', 'pre', 'script', 'style'].includes(child.tagName)) {
          result.push(child);
          continue;
        }
        replace(child);
        result.push(child);
        continue;
      }
      if (child?.type !== 'text') {
        result.push(child);
        continue;
      }
      const value = String(child.value);
      const regex =
        /(^|[^\w@])@((?:fig|tbl|sec|eq|lst)-[A-Za-z0-9_:-]+(?:\.[A-Za-z0-9_-]+)*)/g;
      let last = 0;
      let match: RegExpExecArray | null;
      let changed = false;
      const parts: any[] = [];
      while ((match = regex.exec(value))) {
        const id = match[2];
        if (!ids.has(id)) continue;
        changed = true;
        const before = value.slice(last, match.index) + match[1];
        if (before) parts.push(textNode(before));
        parts.push(
          element('a', { href: `#${id}`, className: ['markdown-docs-xref'] }, [
            textNode(labels.get(id) ?? id),
          ]),
        );
        last = match.index + match[0].length;
      }
      if (!changed) {
        result.push(child);
        continue;
      }
      if (last < value.length) parts.push(textNode(value.slice(last)));
      result.push(...parts);
    }
    parent.children = result;
  };
  replace(tree);
}

const MAGICLINK_NAME =
  '[A-Za-z0-9_](?:[A-Za-z0-9_.-]*[A-Za-z0-9_])?';
const MAGICLINK_BASES: Record<string, string> = {
  github: 'https://github.com',
  gitlab: 'https://gitlab.com',
  bitbucket: 'https://bitbucket.org',
};

type MagicProvider = 'github' | 'gitlab' | 'bitbucket';

function magicLinkAnchor(
  href: string,
  label: string,
  kind: string,
  provider: string,
): any {
  return element(
    'a',
    {
      href,
      className: ['magiclink', `magiclink-${kind}`, `magiclink-${provider}`],
    },
    [textNode(label)],
  );
}

function magicLinkPrefix(prefix: string, node: any): any[] {
  return prefix ? [textNode(prefix), node] : [node];
}

function magicIssueHref(
  provider: MagicProvider,
  user: string,
  repo: string,
  symbol: string,
  id: string,
): { href: string; kind: string } | null {
  const base = MAGICLINK_BASES[provider];
  if (symbol === '#') {
    const issuePath =
      provider === 'gitlab' ? `/-/issues/${id}` : `/issues/${id}`;
    return {
      href: `${base}/${user}/${repo}${issuePath}`,
      kind: 'issue',
    };
  }
  if (symbol === '!') {
    const pullPath =
      provider === 'gitlab'
        ? `/-/merge_requests/${id}`
        : provider === 'bitbucket'
          ? `/pull-requests/${id}`
          : `/pull/${id}`;
    return {
      href: `${base}/${user}/${repo}${pullPath}`,
      kind: 'pull',
    };
  }
  if (symbol === '?' && provider === 'github') {
    return {
      href: `${base}/${user}/${repo}/discussions/${id}`,
      kind: 'discussion',
    };
  }
  return null;
}

function replaceTextMatches(
  value: string,
  regex: RegExp,
  build: (match: RegExpExecArray) => any[] | null,
): any[] | null {
  const result: any[] = [];
  let last = 0;
  let changed = false;
  let match: RegExpExecArray | null;
  regex.lastIndex = 0;
  while ((match = regex.exec(value))) {
    if (match[0].length === 0) {
      regex.lastIndex += 1;
      continue;
    }
    const nodes = build(match);
    if (!nodes) continue;
    changed = true;
    const before = match.index > last ? value.slice(last, match.index) : '';
    if (before && nodes[0]?.type === 'text' && typeof nodes[0].value === 'string') {
      result.push(textNode(before + nodes[0].value), ...nodes.slice(1));
    } else {
      if (before) result.push(textNode(before));
      result.push(...nodes);
    }
    last = match.index + match[0].length;
  }
  if (!changed) return null;
  if (last < value.length) result.push(textNode(value.slice(last)));
  return result;
}

function applyMagicLinkPass(
  node: any,
  regex: RegExp,
  build: (match: RegExpExecArray) => any[] | null,
) {
  if (!Array.isArray(node?.children)) return;
  const result: any[] = [];
  for (const child of node.children) {
    if (isElement(child)) {
      if (['a', 'code', 'pre', 'script', 'style'].includes(child.tagName)) {
        result.push(child);
        continue;
      }
      applyMagicLinkPass(child, regex, build);
      result.push(child);
      continue;
    }
    if (child?.type === 'text' && typeof child.value === 'string') {
      const replacement = replaceTextMatches(child.value, regex, build);
      if (replacement) result.push(...replacement);
      else result.push(child);
      continue;
    }
    result.push(child);
  }
  node.children = result;
}

function transformMagicLinksTree(tree: any) {
  const commitRegex = new RegExp(
    `(^|[^\\w/@.-])(?:(github|gitlab|bitbucket):)?(${MAGICLINK_NAME})\\/(${MAGICLINK_NAME})@([0-9a-f]{7,40})(?:\\.\\.\\.([0-9a-f]{7,40}))?(?![\\w-])`,
    'gi',
  );
  applyMagicLinkPass(tree, commitRegex, match => {
    const provider = (match[2] ?? 'github').toLowerCase() as MagicProvider;
    const user = match[3];
    const repo = match[4];
    const first = match[5];
    const second = match[6];
    const base = MAGICLINK_BASES[provider];
    const label = match[0].slice(match[1].length);
    if (second) {
      const comparePath =
        provider === 'gitlab'
          ? `/-/compare/${first}...${second}`
          : provider === 'bitbucket'
            ? `/branches/compare/${first}..${second}`
            : `/compare/${first}...${second}`;
      return magicLinkPrefix(
        match[1],
        magicLinkAnchor(
          `${base}/${user}/${repo}${comparePath}`,
          label,
          'compare',
          provider,
        ),
      );
    }
    const commitPath =
      provider === 'gitlab'
        ? `/-/commit/${first}`
        : provider === 'bitbucket'
          ? `/commits/${first}`
          : `/commit/${first}`;
    return magicLinkPrefix(
      match[1],
      magicLinkAnchor(
        `${base}/${user}/${repo}${commitPath}`,
        label,
        'commit',
        provider,
      ),
    );
  });

  const issueRegex = new RegExp(
    `(^|[^\\w/@.-])(?:(github|gitlab|bitbucket):)?(${MAGICLINK_NAME})\\/(${MAGICLINK_NAME})([#!?])(\\d+)(?![\\w])`,
    'g',
  );
  applyMagicLinkPass(tree, issueRegex, match => {
    const provider = (match[2] ?? 'github') as MagicProvider;
    const issue = magicIssueHref(
      provider,
      match[3],
      match[4],
      match[5],
      match[6],
    );
    if (!issue) return null;
    return magicLinkPrefix(
      match[1],
      magicLinkAnchor(
        issue.href,
        match[0].slice(match[1].length),
        issue.kind,
        provider,
      ),
    );
  });

  const repoMentionRegex = new RegExp(
    `(^|[^\\w@])@(?:(github|gitlab|bitbucket):)?(${MAGICLINK_NAME})\\/(${MAGICLINK_NAME})(?![\\w/-])`,
    'g',
  );
  applyMagicLinkPass(tree, repoMentionRegex, match => {
    const provider = (match[2] ?? 'github') as MagicProvider;
    const user = match[3];
    const repo = match[4];
    return magicLinkPrefix(
      match[1],
      magicLinkAnchor(
        `${MAGICLINK_BASES[provider]}/${user}/${repo}`,
        `${user}/${repo}`,
        'repository',
        provider,
      ),
    );
  });

  const providerMentionRegex = new RegExp(
    `(^|[^\\w@])@(x|github|gitlab|bitbucket):(${MAGICLINK_NAME})(?![\\w/:])`,
    'g',
  );
  applyMagicLinkPass(tree, providerMentionRegex, match => {
    const provider = match[2];
    const user = match[3];
    const isSocial = provider === 'x';
    if (!isSocial && !MAGICLINK_BASES[provider]) return null;
    const href = isSocial
      ? `https://x.com/${user}`
      : `${MAGICLINK_BASES[provider]}/${user}`;
    return magicLinkPrefix(
      match[1],
      magicLinkAnchor(href, `@${user}`, 'mention', provider),
    );
  });

  const mentionRegex = new RegExp(
    `(^|[^\\w@])@(${MAGICLINK_NAME})(?![\\w/:])`,
    'g',
  );
  applyMagicLinkPass(tree, mentionRegex, match => {
    const user = match[2];
    return magicLinkPrefix(
      match[1],
      magicLinkAnchor(
        `https://github.com/${user}`,
        `@${user}`,
        'mention',
        'github',
      ),
    );
  });
}

function applyFancyListTypes(parent: any) {
  const kept: any[] = [];
  let pendingType: string | null = null;
  for (const child of parent.children ?? []) {
    if (child?.type === 'comment') {
      const value = String(child.value ?? '').trim();
      if (/^markdown-docs-list-break$/.test(value)) continue;
      const match = /^markdown-docs-list\s+type=([aAiI])$/.exec(value);
      if (match) {
        pendingType = match[1];
        continue;
      }
      kept.push(child);
      continue;
    }
    if (
      child?.type === 'text' &&
      /^\s*$/.test(String(child.value ?? ''))
    ) {
      kept.push(child);
      continue;
    }
    if (isElement(child, 'ol')) {
      if (pendingType) {
        child.properties.type = pendingType;
        addClass(child, 'markdown-docs-list');
      }
      pendingType = null;
      kept.push(child);
      continue;
    }
    pendingType = null;
    kept.push(child);
  }
  parent.children = kept;
}

const NL2BR_TAGS = new Set([
  'p',
  'li',
  'blockquote',
  'td',
  'th',
  'dt',
  'dd',
  'figcaption',
  'summary',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
]);

function applyLineBreaks(parent: any) {
  if (!isElement(parent) || !NL2BR_TAGS.has(parent.tagName)) return;
  const result: any[] = [];
  for (const child of parent.children ?? []) {
    if (child?.type !== 'text') {
      result.push(child);
      continue;
    }
    const value = String(child.value);
    if (/^\s*$/.test(value)) {
      result.push(child);
      continue;
    }
    const parts = value.split('\n');
    if (parts.length === 1) {
      result.push(child);
      continue;
    }
    parts.forEach((part, index) => {
      if (index > 0) result.push(element('br'));
      if (part) result.push(textNode(part));
    });
  }
  parent.children = result;
}

const AUTO_DIRECTION_TAGS = new Set([
  'p',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'li',
  'blockquote',
  'td',
  'th',
  'dt',
  'dd',
  'figcaption',
  'summary',
]);

function applyAutoDirection(parent: any) {
  for (const child of parent.children ?? []) {
    if (!isElement(child) || !AUTO_DIRECTION_TAGS.has(child.tagName)) continue;
    if (!child.properties) child.properties = {};
    if (!child.properties.dir) child.properties.dir = 'auto';
  }
}

function moveEndnotes(tree: any) {
  let footnoteSection: any = null;
  let footnotesParent: any = null;
  let footnotesIndex = -1;
  let placeholder: any = null;
  let placeholderParent: any = null;
  let placeholderIndex = -1;

  const walk = (parent: any) => {
    if (!Array.isArray(parent?.children)) return;
    for (let i = 0; i < parent.children.length; i += 1) {
      const child = parent.children[i];
      if (!isElement(child)) continue;
      if (
        hasClass(child, 'markdown-docs-endnotes-placeholder') &&
        !placeholder
      ) {
        placeholder = child;
        placeholderParent = parent;
        placeholderIndex = i;
      }
      if (hasClass(child, 'footnotes') && !footnoteSection) {
        footnoteSection = child;
        footnotesParent = parent;
        footnotesIndex = i;
      }
      walk(child);
    }
  };
  walk(tree);

  if (!placeholder) {
    if (footnoteSection) addClass(footnoteSection, 'markdown-docs-endnotes');
    return;
  }
  const title =
    typeof placeholder.properties?.title === 'string'
      ? placeholder.properties.title
      : 'Endnotes';
  const children: any[] = [
    element('div', { className: ['markdown-docs-endnotes-title'] }, [
      textNode(title),
    ]),
  ];
  if (footnoteSection) {
    addClass(footnoteSection, 'markdown-docs-endnotes-list');
    children.push(footnoteSection);
    if (placeholderParent === footnotesParent && footnotesIndex < placeholderIndex) {
      placeholderIndex -= 1;
    }
    footnotesParent.children.splice(footnotesIndex, 1);
  }
  placeholderParent.children.splice(
    placeholderIndex,
    1,
    element('div', { className: ['markdown-docs-endnotes'] }, children),
  );
}

function resolveTargets(parent: any) {
  const children: any[] = parent.children ?? [];
  const result: any[] = [];
  for (let i = 0; i < children.length; i += 1) {
    const child = children[i];
    if (!isElement(child, 'div') || !hasClass(child, 'markdown-docs-target')) {
      result.push(child);
      continue;
    }
    const target =
      typeof child.properties?.title === 'string' ? child.properties.title : '';
    let nextIndex = i + 1;
    while (
      nextIndex < children.length &&
      children[nextIndex]?.type === 'text' &&
      !String(children[nextIndex].value).trim()
    ) {
      nextIndex += 1;
    }
    const next = children[nextIndex];
    if (target && isElement(next)) {
      if (!next.properties) next.properties = {};
      next.properties.id = target;
      result.push(next);
      i = nextIndex;
      continue;
    }
    i = nextIndex - 1;
  }
  parent.children = result;
}

function applyMediaDefaults(node: any) {
  if (!Array.isArray(node?.children)) return;
  for (const child of node.children) {
    if (isElement(child, 'img')) {
      if (!child.properties) child.properties = {};
      if (!child.properties.loading) child.properties.loading = 'lazy';
      if (!child.properties.decoding) child.properties.decoding = 'async';
    }
    if (isElement(child, 'iframe')) {
      if (!child.properties) child.properties = {};
      if (!GENERATED_IFRAMES.has(child)) {
        delete child.properties.sandbox;
        child.properties.sandbox = '';
      }
      if (!child.properties.loading) child.properties.loading = 'lazy';
    }
    applyMediaDefaults(child);
  }
}

function transformParent(parent: any, ctx: ExtensionContext) {
  if (!Array.isArray(parent?.children)) return;

  groupTabs(parent, ctx);
  groupCards(parent);
  resolveTargets(parent);
  transformGalleries(parent);
  transformLinks(parent);
  transformImages(parent);
  applyFancyListTypes(parent);
  for (const child of parent.children) {
    if (
      isElement(child) &&
      (child.tagName === 'ul' || child.tagName === 'ol') &&
      hasClass(child, 'contains-task-list')
    ) {
      transformTaskList(child);
    }
  }

  // Heading trailing attributes: `## Title {: #id .class}`.
  for (const child of parent.children) {
    if (!isElement(child) || !HEADING.test(child.tagName)) continue;
    const fullText = textOf(child);
    const match = /\s*\{:?\s*([^{}]*)\}\s*$/.exec(fullText);
    if (!match) continue;
    removeTrailing(child, fullText.length - match.index);
    applyAttributeList(child, match[1]);
  }

  // Trailing attribute list on a paragraph: `Text\n{: dir=rtl }`.
  for (const child of parent.children) {
    if (!isElement(child, 'p')) continue;
    const fullText = textOf(child);
    const match = /\n\s*\{:?\s*([^{}]*)\}\s*$/.exec(fullText);
    if (!match) continue;
    removeTrailing(child, fullText.length - match.index);
    applyAttributeList(child, match[1]);
  }

  // Standalone attribute paragraph: `{: #id .class}` after a block.
  const withBlockAttrs: any[] = [];
  for (const child of parent.children) {
    if (isElement(child, 'p')) {
      const textOnly = (child.children ?? []).every(
        (node: any) => node?.type === 'text',
      );
      const match = textOnly
        ? /^\s*\{:?\s*([^{}]*)\}\s*$/.exec(textOf(child))
        : null;
      if (match) {
        let previousIndex = withBlockAttrs.length - 1;
        while (
          previousIndex >= 0 &&
          withBlockAttrs[previousIndex]?.type === 'text' &&
          !String(withBlockAttrs[previousIndex].value).trim()
        ) {
          previousIndex -= 1;
        }
        const previous = withBlockAttrs[previousIndex];
        if (previousIndex >= 0 && isElement(previous)) {
          applyAttributeList(previous, match[1]);
          continue;
        }
      }
    }
    withBlockAttrs.push(child);
  }
  parent.children = withBlockAttrs;

  // Heading ids and TOC entries.
  for (const child of parent.children) {
    if (isElement(child) && HEADING.test(child.tagName)) {
      const text = textOf(child).trim();
      const base = slugify(text) || 'section';
      let id =
        typeof child.properties.id === 'string' ? child.properties.id : base;
      let suffix = 2;
      while (ctx.usedIds.has(id)) {
        id = `${base}-${suffix}`;
        suffix += 1;
      }
      ctx.usedIds.add(id);
      child.properties.id = id;
      ctx.headings.push({ id, level: Number(child.tagName.slice(1)), text });
    }
  }

  // TOC placeholders.
  for (let i = 0; i < parent.children.length; i += 1) {
    const child = parent.children[i];
    if (isElement(child) && hasClass(child, 'markdown-docs-toc-placeholder')) {
      parent.children[i] = buildToc(ctx.headings);
    }
  }

  // Definition lists.
  const expanded: any[] = [];
  for (const child of parent.children) {
    if (isElement(child, 'p')) {
      const split = splitDefinitionParagraph(child);
      if (split) {
        expanded.push(
          element('dl', { className: ['markdown-docs-def'] }, [
            element('dt', {}, split.term),
            element('dd', {}, split.definition),
          ]),
        );
        continue;
      }
    }
    if (isElement(child, 'p') && /^\s*:\s+/.test(textOf(child))) {
      const firstText = (function find(node: any): any {
        if (node?.type === 'text') return node;
        for (const sub of node?.children ?? []) {
          const found = find(sub);
          if (found) return found;
        }
        return null;
      })(child);
      if (firstText) {
        firstText.value = firstText.value.replace(/^\s*:\s+/, '');
      }
      const dd = element('dd', {}, child.children);
      const previous = expanded[expanded.length - 1];
      if (
        previous &&
        isElement(previous, 'dl') &&
        hasClass(previous, 'markdown-docs-def')
      ) {
        previous.children.push(dd);
        continue;
      }
      const term = expanded.pop();
      if (isElement(term, 'p')) {
        expanded.push(
          element('dl', { className: ['markdown-docs-def'] }, [
            element('dt', {}, term.children),
            dd,
          ]),
        );
        continue;
      }
      if (term) expanded.push(term);
      expanded.push(child);
      continue;
    }
    expanded.push(child);
  }
  parent.children = expanded;

  // Progress bars.
  for (let i = 0; i < parent.children.length; i += 1) {
    const child = parent.children[i];
    if (!isElement(child, 'p')) continue;
    const match =
      /^\s*\[=+\s*(\d+(?:\.\d+)?%|\d+\/\d+)\s*(?:("([^"]*)"|'([^']*)'))?\s*\]\s*$/.exec(
        textOf(child),
      );
    if (!match) continue;
    const raw = match[1];
    let value: number;
    let max = 100;
    if (raw.endsWith('%')) {
      value = Number.parseFloat(raw);
      max = 100;
    } else {
      const [a, b] = raw.split('/').map(Number);
      value = a;
      max = b;
    }
    const label = match[3] ?? match[4] ?? raw;
    const progress = element('progress', { value: value, max: max });
    parent.children[i] = element(
      'div',
      { className: ['markdown-docs-progress'] },
      [progress, element('span', {}, [textNode(label)])],
    );
  }

  // Fenced code blocks and inline highlighted code.
  for (let i = 0; i < parent.children.length; i += 1) {
    const child = parent.children[i];
    if (isElement(child, 'pre')) {
      const annotation = parseAnnotations(child);
      let list = annotation ? nextAnnotationList(parent.children, i) : null;
      if (annotation && list) {
        const max = Math.max(...annotation.markers.values());
        if (list.items.length < max) list = null;
      }
      const block = transformCodePre(
        child,
        ctx,
        annotation && list ? annotation : undefined,
      );
      parent.children[i] = block;
      if (annotation && list) {
        transformParent(list.list, ctx);
        parent.children[i] = wrapAnnotatedCode(
          list.list,
          list.items,
          block,
        );
        parent.children.splice(i + 1, list.index - i);
      }
    } else if (isElement(child, 'code') && parent.tagName !== 'pre') {
      transformInlineCode(child);
    }
  }

  wrapCaptions(parent);
  applyLineBreaks(parent);
  applyAutoDirection(parent);
  transformMediaParagraphs(parent);

  for (const child of parent.children) {
    if (!isElement(child)) continue;
    if (
      child.tagName === 'pre' ||
      hasClass(child, 'markdown-docs-code-block') ||
      hasClass(child, 'markdown-docs-annotated-code')
    ) {
      continue;
    }
    transformParent(child, ctx);
  }
}

function assignFences(
  node: any,
  fences: FenceOptions[],
  state: { index: number },
  map: WeakMap<object, FenceOptions>,
) {
  if (!node) return;
  if (isElement(node, 'pre')) {
    const code = (node.children ?? []).find((child: any) =>
      isElement(child, 'code'),
    );
    const languageClass = classList(code).find(name =>
      name.startsWith('language-'),
    );
    if (languageClass) {
      const language = languageClass.slice('language-'.length).toLowerCase();
      while (state.index < fences.length) {
        const candidate = fences[state.index];
        state.index += 1;
        if (candidate.language.toLowerCase() === language) {
          map.set(node, candidate);
          break;
        }
      }
    }
    return;
  }
  for (const child of node.children ?? []) {
    assignFences(child, fences, state, map);
  }
}

export const rehypeMarkdownExtensions: Plugin = () => {
  return (tree: any, file: any) => {
    const abbreviations: Abbreviation[] = file?.data?.abbreviations ?? [];
    const fences: FenceOptions[] = file?.data?.fences ?? [];
    const fenceForPre = new WeakMap<object, FenceOptions>();
    assignFences(tree, fences, { index: 0 }, fenceForPre);
    const ctx: ExtensionContext = {
      headings: [],
      usedIds: new Set<string>(),
      foldIndex: 0,
      tabGroupIndex: 0,
      fenceForPre,
    };
    transformParent(tree, ctx);
    transformCrossReferencesTree(tree, ctx);
    transformQuartoRefsTree(tree);
    transformMagicLinksTree(tree);
    moveEndnotes(tree);
    replaceAbbreviations(tree, abbreviations, false);
    restoreEscapes(tree);
    applyMediaDefaults(tree);
  };
};
