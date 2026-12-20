import React, { useEffect } from 'react';

type Rule = { className?: string; re: RegExp };
type Token = { className?: string; value: string };

function rule(className: string, pattern: string, flags = ''): Rule {
  return { className, re: new RegExp(pattern, `${flags}y`) };
}

const CLike_KEYWORDS =
  'abstract|as|async|await|break|case|catch|class|const|continue|debugger|default|delete|do|else|enum|export|extends|final|finally|fn|for|from|func|function|if|implements|import|in|instanceof|interface|internal|is|let|module|namespace|new|of|package|private|protected|pub|public|return|sealed|static|struct|super|switch|this|throw|trait|try|type|typeof|use|var|virtual|void|while|with|yield';
const CLike_LITERALS = 'true|false|null|undefined|nil|None';
const SHARED_RULES: Rule[] = [
  rule(
    'hljs-string',
    '"(?:\\\\.|[^"\\\\\\n])*"|\'(?:\\\\.|[^\'\\\\\\n])*\'|`(?:\\\\.|[^`\\\\])*`',
  ),
  rule(
    'hljs-number',
    '\\b(?:0[xX][\\da-fA-F_]+|0[bB][01_]+|\\d[\\d_]*(?:\\.\\d+)?(?:[eE][+-]?\\d+)?)\\b',
  ),
  rule('hljs-keyword', `\\b(?:${CLike_KEYWORDS})\\b`),
  rule('hljs-literal', `\\b(?:${CLike_LITERALS})\\b`),
  rule(
    'hljs-built_in',
    '\\b(?:console|window|document|process|Promise|Array|Object|String|Number|Boolean|Math|JSON|Date|Map|Set|WeakMap|WeakSet|Error|RegExp|Symbol|BigInt)\\b',
  ),
  rule('hljs-title', '\\b[A-Za-z_$][\\w$]*(?=\\s*\\()'),
];

const R_JULIA_RULES: Rule[] = [
  rule('hljs-comment', '#[^\\n]*'),
  ...SHARED_RULES,
];

const MATLAB_RULES: Rule[] = [
  rule('hljs-comment', '%[^\\n]*'),
  ...SHARED_RULES,
];

const RULES_BY_LANGUAGE: Record<string, Rule[]> = {
  r: R_JULIA_RULES,
  julia: R_JULIA_RULES,
  jl: R_JULIA_RULES,
  matlab: MATLAB_RULES,
};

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

function replaceChildrenWithTokens(
  parent: Element,
  code: string,
  rules: Rule[],
) {
  const fragment = document.createDocumentFragment();
  for (const token of tokenize(code, rules)) {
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

export function CodeLanguagesAddon({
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
      const rules = RULES_BY_LANGUAGE[language];
      if (!rules) continue;

      const lines = Array.from(
        code.querySelectorAll(':scope > .markdown-docs-code-line'),
      );
      if (lines.length > 0) {
        for (const line of lines) {
          replaceChildrenWithTokens(line, line.textContent ?? '', rules);
        }
      } else {
        replaceChildrenWithTokens(code, code.textContent ?? '', rules);
      }
    }
  }, [containerRef, content]);

  return null;
}

export default CodeLanguagesAddon;
