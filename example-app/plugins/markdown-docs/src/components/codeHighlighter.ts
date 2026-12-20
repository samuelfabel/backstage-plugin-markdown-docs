/**
 * Small syntax highlighter with no external dependencies.
 *
 * `highlightCode` returns tokens. Each token has an optional class name and the
 * source text. The caller turns tokens into elements; this module never builds
 * HTML strings, so source text always stays escaped.
 */

export type HighlightToken = {
  className?: string;
  value: string;
};

type Rule = { className?: string; re: RegExp };

function rule(className: string, pattern: string, flags = ''): Rule {
  return { className, re: new RegExp(pattern, `${flags}y`) };
}

const CLike_KEYWORDS =
  'abstract|as|async|await|break|case|catch|class|const|continue|debugger|default|delete|do|else|enum|export|extends|final|finally|fn|for|from|func|function|if|implements|import|in|instanceof|interface|internal|is|let|module|namespace|new|of|package|private|protected|pub|public|return|sealed|static|struct|super|switch|this|throw|trait|try|type|typeof|use|var|virtual|void|while|with|yield';
const CLike_LITERALS = 'true|false|null|undefined|nil|None';

const CLike_RULES: Rule[] = [
  rule('hljs-comment', '\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/'),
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

const PYTHON_RULES: Rule[] = [
  rule('hljs-comment', '#[^\\n]*'),
  rule(
    'hljs-string',
    '"""([\\s\\S]*?)"""|\'\'\'([\\s\\S]*?)\'\'\'|"(?:\\\\.|[^"\\\\\\n])*"|\'(?:\\\\.|[^\'\\\\\\n])*\'',
  ),
  rule(
    'hljs-number',
    '\\b(?:0[xX][\\da-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|\\d[\\d_]*(?:\\.\\d+)?(?:[eE][+-]?\\d+)?)\\b',
  ),
  rule('hljs-meta', '@[A-Za-z_][\\w.]*'),
  rule(
    'hljs-keyword',
    '\\b(?:and|as|assert|async|await|break|case|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|match|nonlocal|not|or|pass|raise|return|try|while|with|yield)\\b',
  ),
  rule('hljs-literal', '\\b(?:True|False|None)\\b'),
  rule(
    'hljs-built_in',
    '\\b(?:print|len|range|dict|list|set|tuple|str|int|float|bool|open|enumerate|zip|map|filter|sum|min|max|sorted|isinstance|super|self|cls|Exception|ValueError|TypeError)\\b',
  ),
  rule('hljs-title', '\\b[A-Za-z_][\\w]*(?=\\s*\\()'),
];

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

const HTML_RULES: Rule[] = [
  rule('hljs-comment', '<!--[\\s\\S]*?-->'),
  rule('hljs-meta', '<![A-Za-z][^>]*>'),
  rule('hljs-tag', '<\\/?[A-Za-z][\\w:-]*|\\/?>'),
  rule('hljs-attr', '[A-Za-z_:][\\w:.-]*(?=\\s*=)'),
  rule('hljs-string', '"[^"]*"|\'[^\']*\''),
  rule('hljs-number', '\\b\\d+(?:\\.\\d+)?\\b'),
];

const CSS_RULES: Rule[] = [
  rule('hljs-comment', '\\/\\*[\\s\\S]*?\\*\\/'),
  rule('hljs-string', '"[^"\\n]*"|\'[^\'\\n]*\''),
  rule('hljs-keyword', '@[\\w-]+|!important'),
  rule('hljs-attr', '[A-Za-z-]+(?=\\s*:)'),
  rule(
    'hljs-number',
    '#[\\da-fA-F]{3,8}\\b|\\b\\d+(?:\\.\\d+)?(?:px|em|rem|%|vh|vw|s|ms|deg)?\\b',
  ),
  rule('hljs-title', '[.#][A-Za-z_][\\w-]*'),
];

const JSON_RULES: Rule[] = [
  rule('hljs-attr', '"(?:\\\\.|[^"\\\\])*"(?=\\s*:)'),
  rule('hljs-string', '"(?:\\\\.|[^"\\\\\\n])*"'),
  rule('hljs-number', '-?\\b\\d+(?:\\.\\d+)?(?:[eE][+-]?\\d+)?\\b'),
  rule('hljs-literal', '\\b(?:true|false|null)\\b'),
];

const YAML_RULES: Rule[] = [
  rule('hljs-comment', '#[^\\n]*'),
  rule('hljs-attr', '[A-Za-z0-9_.-]+(?=\\s*:)'),
  rule('hljs-string', '"(?:\\\\.|[^"\\\\\\n])*"|\'(?:\\\\.|[^\'\\\\\\n])*\''),
  rule('hljs-number', '\\b-?\\d+(?:\\.\\d+)?\\b'),
  rule('hljs-literal', '\\b(?:true|false|null|yes|no|on|off)\\b'),
  rule('hljs-built_in', '&[A-Za-z0-9_]+|\\*[A-Za-z0-9_]+'),
];

const SQL_RULES: Rule[] = [
  rule('hljs-comment', '--[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/'),
  rule('hljs-string', "'(?:''|\\\\.|[^'\\\\])*'|\"(?:\\\\.|[^\"\\\\])*\""),
  rule(
    'hljs-keyword',
    '\\b(?:select|from|where|insert|into|values|update|set|delete|create|table|drop|alter|join|left|right|inner|outer|on|group|by|order|having|limit|offset|as|and|or|not|null|is|in|like|between|distinct|union|all|case|when|then|else|end|primary|key|foreign|references|unique|index|view|database|schema)\\b',
    'i',
  ),
  rule('hljs-number', '\\b\\d+(?:\\.\\d+)?\\b'),
  rule(
    'hljs-built_in',
    '\\b(?:count|sum|avg|min|max|coalesce|now|date|cast)\\b',
    'i',
  ),
];

const DIFF_LANGUAGES = new Set(['diff', 'patch']);
const HTML_LANGUAGES = new Set(['html', 'xml', 'svg', 'xhtml', 'vue']);
const CSS_LANGUAGES = new Set(['css', 'scss', 'sass', 'less']);
const PYTHON_LANGUAGES = new Set(['python', 'py', 'py3']);
const SHELL_LANGUAGES = new Set([
  'bash',
  'sh',
  'shell',
  'zsh',
  'console',
  'shellsession',
]);
const JSON_LANGUAGES = new Set(['json', 'jsonc', 'json5']);
const YAML_LANGUAGES = new Set(['yaml', 'yml']);
const SQL_LANGUAGES = new Set([
  'sql',
  'postgres',
  'postgresql',
  'mysql',
  'sqlite',
]);
const CLIKE_LANGUAGES = new Set([
  'js',
  'javascript',
  'jsx',
  'mjs',
  'cjs',
  'ts',
  'typescript',
  'tsx',
  'java',
  'c',
  'h',
  'cpp',
  'c++',
  'cc',
  'cs',
  'csharp',
  'go',
  'golang',
  'rust',
  'rs',
  'swift',
  'kotlin',
  'kt',
  'php',
  'scala',
  'dart',
  'groovy',
  'objectivec',
  'objc',
]);

function rulesFor(language: string): Rule[] | null {
  if (CLIKE_LANGUAGES.has(language)) return CLike_RULES;
  if (PYTHON_LANGUAGES.has(language)) return PYTHON_RULES;
  if (SHELL_LANGUAGES.has(language)) return SHELL_RULES;
  if (HTML_LANGUAGES.has(language)) return HTML_RULES;
  if (CSS_LANGUAGES.has(language)) return CSS_RULES;
  if (JSON_LANGUAGES.has(language)) return JSON_RULES;
  if (YAML_LANGUAGES.has(language)) return YAML_RULES;
  if (SQL_LANGUAGES.has(language)) return SQL_RULES;
  return null;
}

function tokenize(code: string, rules: Rule[]): HighlightToken[] {
  const tokens: HighlightToken[] = [];
  let plain = '';
  let position = 0;

  const flush = () => {
    if (plain) {
      tokens.push({ value: plain });
      plain = '';
    }
  };

  while (position < code.length) {
    let matched: { className?: string; text: string } | null = null;
    for (const entry of rules) {
      entry.re.lastIndex = position;
      const match = entry.re.exec(code);
      if (match && match[0].length > 0) {
        matched = { className: entry.className, text: match[0] };
        break;
      }
    }
    if (!matched) {
      plain += code[position];
      position += 1;
      continue;
    }
    flush();
    tokens.push({ className: matched.className, value: matched.text });
    position += matched.text.length;
  }
  flush();
  return tokens;
}

function highlightDiff(code: string): HighlightToken[] {
  const tokens: HighlightToken[] = [];
  const lines = code.split('\n');
  lines.forEach((line, index) => {
    let className: string | undefined;
    if (/^\+\+\+/.test(line) || /^---/.test(line)) className = 'hljs-meta';
    else if (line.startsWith('@@')) className = 'hljs-meta';
    else if (line.startsWith('+')) className = 'hljs-addition';
    else if (line.startsWith('-')) className = 'hljs-deletion';
    tokens.push({
      ...(className ? { className } : {}),
      value: line,
    });
    if (index < lines.length - 1) tokens.push({ value: '\n' });
  });
  return tokens;
}

export function highlightCode(
  code: string,
  language: string,
): HighlightToken[] {
  const normalized = language.trim().toLowerCase();
  if (DIFF_LANGUAGES.has(normalized)) return highlightDiff(code);
  const rules = rulesFor(normalized);
  if (!rules) return [{ value: code }];
  return tokenize(code, rules);
}
