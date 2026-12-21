/**
 * Markdown syntax extensions that run around `remark` and `rehype`.
 *
 * `prepareMarkdown` rewrites supported source syntax to inline HTML before
 * `remark` parses the file. `rehypeMarkdownExtensions` adds block features
 * (heading ids, table of contents, definition lists, abbreviations, attributes)
 * on the parsed HTML tree, before `rehype-sanitize` cleans it.
 */

import type { Plugin } from 'unified';
import { highlightCode, type HighlightToken } from './codeHighlighter';

export type Abbreviation = { term: string; title: string };

export type FenceOptions = {
  language: string;
  title?: string;
  linenos: boolean;
  hlLines: number[];
  linewrap: boolean;
  codehilite: boolean;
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
    }

    const slashOpen = /^(\s*)\/{3,}\s*([\w-]+)\s*(?:\|\s*)?(.*)$/.exec(line);
    if (slashOpen) {
      const indent = slashOpen[1];
      const type = directiveType(slashOpen[2]);
      const title = slashOpen[3].trim();
      const slashCloser = /^\s*\/{3,}\s*$/;
      const slashOpener = /^\s*\/{3,}\s*[\w-]+/;
      const end = findClosingDirective(lines, i + 1, slashOpener, slashCloser);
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

function preprocessFancyLists(source: string): string {
  return mapOutsideFences(source, line => [
    line
      .replace(/^(\s*)(\d+)\)\s+/, '$1$2. ')
      .replace(/^(\s*)#[.)]\s+/, '$11. '),
  ]);
}

function preprocessTocMarker(source: string): string {
  return mapOutsideFences(source, line => {
    if (/^\s*(?:\[TOC\]|\[\[TOC\]\]|\[\[_TOC_\]\])\s*$/.test(line)) {
      return ['<div class="markdown-docs-toc-placeholder"></div>'];
    }
    return [line];
  });
}

function inlineAttributes(attrs: string): string {
  const cleaned = attrs.replace(/^\s*:\s*/, '');
  const parts: string[] = [];
  const token = /([#.]?[\w-]+)(?:=(?:"([^"]*)"|'([^']*)'|([^\s]+)))?/g;
  let match: RegExpExecArray | null;
  while ((match = token.exec(cleaned))) {
    const key = match[1];
    const value = match[2] ?? match[3] ?? match[4];
    if (key.startsWith('.')) {
      parts.push(`class="${escapeHtml(key.slice(1))}"`);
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
  return parts.join(' ');
}

function applyInline(text: string): string {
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

  // Bracket spans: [text]{.class #id}.
  value = value.replace(
    /\[([^\]\n]+?)\]\{([^{}\n]*)\}/g,
    (_match, inner: string, attrs: string) => {
      const parsed = inlineAttributes(attrs);
      return `<span${parsed ? ` ${parsed}` : ''}>${inner}</span>`;
    },
  );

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
    .replace(/=\/=/g, '≠');

  return value;
}

const PROTECTED =
  /(`[^`\n]*`|\$[^$\n]+\$|<\/?[a-zA-Z!][^>\n]*>|\]\([^)\n]*\)|https?:\/\/[^\s)>]+)/g;

function transformInline(source: string): string {
  return mapOutsideFences(source, line => {
    let result = '';
    let last = 0;
    let match: RegExpExecArray | null;
    PROTECTED.lastIndex = 0;
    while ((match = PROTECTED.exec(line))) {
      result += applyInline(line.slice(last, match.index));
      result += match[0];
      last = match.index + match[0].length;
    }
    result += applyInline(line.slice(last));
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

export function prepareMarkdown(source: string): {
  markdown: string;
  data: MarkdownExtensionData;
} {
  let markdown = source.replace(/\r\n?/g, '\n');
  markdown = stripFrontmatter(markdown);
  const extracted = extractAbbreviations(markdown);
  markdown = preprocessDirectives(extracted.markdown);
  markdown = preprocessFancyLists(markdown);
  markdown = preprocessTocMarker(markdown);
  markdown = transformInline(markdown);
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

function applyAttributeList(node: any, raw: string) {
  const cleaned = raw.replace(/^\s*:\s*/, '');
  let match: RegExpExecArray | null;
  ATTR_TOKEN.lastIndex = 0;
  while ((match = ATTR_TOKEN.exec(cleaned))) {
    const key = match[1];
    const value = match[2] ?? match[3] ?? match[4];
    if (key.startsWith('.')) {
      addClass(node, key.slice(1));
    } else if (key.startsWith('#')) {
      node.properties.id = key.slice(1);
    } else if (['title', 'target', 'rel', 'dir', 'lang'].includes(key)) {
      if (value !== undefined) node.properties[key] = value;
    } else if (
      ['linenums', 'linenos', 'line_numbers', 'hl_lines', 'linewrap'].includes(
        key,
      )
    ) {
      node.properties[key] = value === undefined ? 'true' : value;
    } else if (key.startsWith('data-') && value !== undefined) {
      node.properties[key] = value;
    }
  }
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
  fences: FenceOptions[];
  fenceIndex: number;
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

  let fence: FenceOptions | undefined;
  while (ctx.fenceIndex < ctx.fences.length) {
    const candidate = ctx.fences[ctx.fenceIndex];
    ctx.fenceIndex += 1;
    if (candidate.language.toLowerCase() === language) {
      fence = candidate;
      break;
    }
  }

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

  code.children = lines.map((lineTokens, index) => {
    const classes = ['markdown-docs-code-line'];
    if (hlLines.has(index + 1)) classes.push('hl');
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

  if (title) {
    return element('div', { className: ['markdown-docs-code-block'] }, [
      element('div', { className: ['markdown-docs-code-title'] }, [
        textNode(title),
      ]),
      pre,
    ]);
  }
  return pre;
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

function transformParent(parent: any, ctx: ExtensionContext) {
  if (!Array.isArray(parent?.children)) return;

  // Heading trailing attributes: `## Title {: #id .class}`.
  for (const child of parent.children) {
    if (!isElement(child) || !HEADING.test(child.tagName)) continue;
    const fullText = textOf(child);
    const match = /\s*\{:?\s*([^{}]*)\}\s*$/.exec(fullText);
    if (!match) continue;
    removeTrailing(child, fullText.length - match.index);
    applyAttributeList(child, match[1]);
  }

  // Standalone attribute paragraph: `{: #id .class}` after a block.
  const withBlockAttrs: any[] = [];
  for (const child of parent.children) {
    if (isElement(child, 'p')) {
      const match = /^\s*\{:?\s*([^{}]*)\}\s*$/.exec(textOf(child));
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

export const rehypeMarkdownExtensions: Plugin = () => {
  return (tree: any, file: any) => {
    const abbreviations: Abbreviation[] = file?.data?.abbreviations ?? [];
    const ctx: ExtensionContext = {
      headings: [],
      usedIds: new Set<string>(),
      fences: file?.data?.fences ?? [],
      fenceIndex: 0,
    };
    transformParent(tree, ctx);
    replaceAbbreviations(tree, abbreviations, false);
  };
};
