import React, { useEffect } from 'react';

type Rule = { className?: string; re: RegExp };
type Token = { className?: string; value: string };

function rule(className: string, pattern: string, flags = ''): Rule {
  return { className, re: new RegExp(pattern, `${flags}y`) };
}

const SHELL_RULES: Rule[] = [
  rule('hljs-comment', '#[^\\n]*'),
  rule('hljs-string', '"(?:\\\\.|[^"\\\\])*"|\'[^\']*\''),
  rule('hljs-variable', '\\$\\{[^}]+\\}|\\$[A-Za-z_][\\w]*|\\$[0-9@#?*$!-]'),
  rule(
    'hljs-keyword',
    '\\b(?:if|then|else|elif|fi|for|in|do|done|while|until|case|esac|function|select|return|exit|export|local|readonly|declare|source|set|unset|shift|break|continue)\\b',
  ),
  rule(
    'hljs-built_in',
    '\\b(?:echo|printf|cd|pwd|ls|cat|grep|sed|awk|find|mkdir|rm|cp|mv|chmod|chown|curl|wget|git|node|npm|yarn|python|pip|docker|kubectl|export)\\b',
  ),
  rule('hljs-number', '\\b\\d+(?:\\.\\d+)?\\b'),
  rule('hljs-attr', '--[A-Za-z0-9][\\w-]*'),
];

const DIFF_LANGUAGES = new Set(['diff', 'patch']);
const TERMINAL_LANGUAGES = new Set([
  'terminal',
  'shell',
  'bash',
  'sh',
  'zsh',
  'console',
  'shellsession',
]);

function tokenize(code: string, rules: Rule[]): Token[] {
  const tokens: Token[] = [];
  let plain = '';
  let position = 0;

  const flush = () => {
    if (plain) {
      tokens.push({ value: plain });
      plain = '';
    }
  };

  while (position < code.length) {
    let matched: Token | null = null;
    for (const entry of rules) {
      entry.re.lastIndex = position;
      const match = entry.re.exec(code);
      if (match && match[0].length > 0) {
        matched = { className: entry.className, value: match[0] };
        break;
      }
    }
    if (!matched) {
      plain += code[position];
      position += 1;
      continue;
    }
    flush();
    tokens.push(matched);
    position += matched.value.length;
  }
  flush();
  return tokens;
}

function setTokens(parent: Element, tokens: Token[]) {
  const fragment = document.createDocumentFragment();
  for (const token of tokens) {
    if (!token.value) continue;
    if (token.className) {
      const span = document.createElement('span');
      span.className = token.className;
      span.textContent = token.value;
      fragment.appendChild(span);
    } else {
      fragment.appendChild(document.createTextNode(token.value));
    }
  }
  parent.replaceChildren(fragment);
}

function languageOf(code: Element): string | undefined {
  const className = code.getAttribute('class') ?? '';
  const languageClass = className
    .split(' ')
    .find(name => name.startsWith('language-'));
  return languageClass?.slice('language-'.length).toLowerCase();
}

function isHorizontalSpace(char: string): boolean {
  return char === ' ' || char === '\t';
}

/**
 * Finds a shell or terminal prompt at the start of a line.
 * Returns the exact prompt prefix, including its trailing space.
 */
function promptPrefix(line: string, allowRoot: boolean): string | undefined {
  let start = 0;
  while (start < line.length && isHorizontalSpace(line[start])) start += 1;
  const rest = line.slice(start);

  if (rest.startsWith('$')) {
    const end = start + 1 + (isHorizontalSpace(rest[1] ?? '') ? 1 : 0);
    return line.slice(0, end);
  }

  // In a terminal block, `# command` is a root prompt. In a shell script it
  // is a comment, so only terminal-like languages allow it.
  if (allowRoot && rest.startsWith('#')) {
    const end = start + 1 + (isHorizontalSpace(rest[1] ?? '') ? 1 : 0);
    return line.slice(0, end);
  }

  // Typical prompt such as `user@host:~$ ` or `root@host:/# `.
  const at = rest.indexOf('@');
  if (at > 0) {
    const colon = rest.indexOf(':', at + 1);
    if (colon > at + 1) {
      for (let i = colon + 1; i < rest.length; i += 1) {
        if (isHorizontalSpace(rest[i])) break;
        if (rest[i] === '$' || rest[i] === '#') {
          const end =
            start + i + 1 + (isHorizontalSpace(rest[i + 1] ?? '') ? 1 : 0);
          return line.slice(0, end);
        }
      }
    }
  }

  // PowerShell (`PS C:\> `) and Windows drive prompts (`C:\> `).
  const gt = rest.indexOf('>');
  if (gt > 0) {
    const candidate = rest.slice(0, gt + 1);
    const isPowerShell = candidate === 'PS>' || candidate.startsWith('PS ');
    const isLetter =
      (rest[0] >= 'A' && rest[0] <= 'Z') || (rest[0] >= 'a' && rest[0] <= 'z');
    const isDrive = isLetter && rest[1] === ':' && !candidate.includes(' ');
    if (isPowerShell || isDrive) {
      const end =
        start + gt + 1 + (isHorizontalSpace(rest[gt + 1] ?? '') ? 1 : 0);
      return line.slice(0, end);
    }
  }

  return undefined;
}

function diffClassForLine(line: string): string {
  if (line.startsWith('+++') || line.startsWith('---')) return 'hljs-meta';
  if (
    line.startsWith('diff --git') ||
    line.startsWith('index ') ||
    line.startsWith('new file mode') ||
    line.startsWith('deleted file mode') ||
    line.startsWith('similarity index') ||
    line.startsWith('rename from') ||
    line.startsWith('rename to') ||
    line.startsWith('Binary files') ||
    line.startsWith('@@') ||
    line.startsWith('\\')
  ) {
    return 'hljs-meta';
  }
  if (line.startsWith('+')) return 'hljs-addition';
  if (line.startsWith('-')) return 'hljs-deletion';
  return 'hljs-context';
}

export function DiffTerminalAddon({
  containerRef,
  content,
}: {
  containerRef?: React.RefObject<HTMLElement>;
  content?: string;
}) {
  useEffect(() => {
    const container = containerRef?.current;
    if (!container) return;

    for (const code of Array.from(container.querySelectorAll('code'))) {
      const language = languageOf(code);
      if (!language) continue;
      if (!DIFF_LANGUAGES.has(language) && !TERMINAL_LANGUAGES.has(language)) {
        continue;
      }

      const lines = Array.from(
        code.querySelectorAll(':scope > .markdown-docs-code-line'),
      );

      if (DIFF_LANGUAGES.has(language)) {
        const targets = lines.length > 0 ? lines : [code];
        for (const line of targets) {
          const text = line.textContent ?? '';
          if (!text) {
            line.replaceChildren();
            continue;
          }
          setTokens(line, [{ className: diffClassForLine(text), value: text }]);
        }
        continue;
      }

      const allowRoot = language === 'terminal' || language === 'console';
      if (lines.length === 0) {
        const text = code.textContent ?? '';
        if (text) setTokens(code, tokenize(text, SHELL_RULES));
        continue;
      }

      const isTerminalSession = lines.some(
        line => promptPrefix(line.textContent ?? '', allowRoot) !== undefined,
      );

      for (const line of lines) {
        const text = line.textContent ?? '';
        if (!text) {
          line.replaceChildren();
          continue;
        }

        if (!isTerminalSession) {
          setTokens(line, tokenize(text, SHELL_RULES));
          continue;
        }

        const prompt = promptPrefix(text, allowRoot);
        if (prompt) {
          setTokens(line, [
            { className: 'hljs-prompt', value: prompt },
            ...tokenize(text.slice(prompt.length), SHELL_RULES),
          ]);
        } else {
          setTokens(line, [{ className: 'hljs-output', value: text }]);
        }
      }
    }
  }, [containerRef, content]);

  return null;
}

export default DiffTerminalAddon;
