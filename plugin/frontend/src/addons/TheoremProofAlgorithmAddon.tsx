import React from 'react';
import { useCodeBlocks } from './dom';
import { setSanitizedHtml } from './sanitize';
import type { KatexApi } from './optional';
import { loadTheoremProofAlgorithmKatex } from './optionalModules';

let katexPromise: Promise<KatexApi> | undefined;

function getKatex() {
  if (!katexPromise) {
    katexPromise = loadTheoremProofAlgorithmKatex();
  }
  return katexPromise;
}

const THEOREM_LANGUAGES = ['theorem', 'teorema'];
const PROOF_LANGUAGES = ['proof', 'prova'];
const ALGORITHM_LANGUAGES = ['algorithm', 'algoritmo'];
const LANGUAGES = [
  ...THEOREM_LANGUAGES,
  ...PROOF_LANGUAGES,
  ...ALGORITHM_LANGUAGES,
];

type Kind = 'theorem' | 'proof' | 'algorithm';

const TITLES: Record<Kind, string> = {
  theorem: 'Theorem',
  proof: 'Proof',
  algorithm: 'Algorithm',
};

function kindOf(language: string): Kind {
  if (THEOREM_LANGUAGES.includes(language)) return 'theorem';
  if (PROOF_LANGUAGES.includes(language)) return 'proof';
  return 'algorithm';
}

function languageOf(pre: HTMLPreElement): string {
  const code = pre.querySelector(':scope > code');
  const className = code?.getAttribute('class') ?? '';
  const languageClass = className
    .split(' ')
    .find(name => name.startsWith('language-'));
  return languageClass?.slice('language-'.length).toLowerCase() ?? '';
}

function renderContent(
  katex: KatexApi,
  wrapper: HTMLElement,
  code: string,
  kind: Kind,
) {
  wrapper.classList.add(`markdown-docs-${kind}`);

  const title = document.createElement('div');
  title.className = 'markdown-docs-mathblock-title';
  title.textContent = TITLES[kind];

  const body = document.createElement('div');
  body.className = 'markdown-docs-mathblock-body';

  let line: HTMLDivElement | null = null;
  const ensureLine = () => {
    if (!line) {
      line = document.createElement('div');
      line.className = 'markdown-docs-theorem-line';
      body.appendChild(line);
    }
    return line;
  };
  const appendText = (text: string) => {
    const parts = text.split('\n');
    parts.forEach((part, index) => {
      if (index > 0) line = null;
      if (part) ensureLine().appendChild(document.createTextNode(part));
    });
  };

  // Display math uses `$$...$$`; inline math uses `$...$`.
  const pattern = /\$\$([\s\S]+?)\$\$|\$([^$\n]+)\$/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(code)) !== null) {
    if (match.index > lastIndex) {
      appendText(code.slice(lastIndex, match.index));
    }
    const display = match[1] !== undefined;
    const tex = display ? match[1] : match[2];
    if (display) {
      const math = document.createElement('div');
      math.className = 'markdown-docs-theorem-math';
      // Throw on bad math, so the code block comes back instead of an error.
      setSanitizedHtml(
        math,
        katex.renderToString(tex, {
          displayMode: true,
          throwOnError: true,
          trust: false,
        }),
      );
      body.appendChild(math);
      line = null;
    } else {
      const math = document.createElement('span');
      math.className = 'markdown-docs-theorem-math-inline';
      setSanitizedHtml(
        math,
        katex.renderToString(tex, {
          displayMode: false,
          throwOnError: true,
          trust: false,
        }),
      );
      ensureLine().appendChild(math);
    }
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < code.length) appendText(code.slice(lastIndex));

  wrapper.append(title, body);
}

export function TheoremProofAlgorithmAddon({
  containerRef,
  content,
}: {
  containerRef?: React.RefObject<HTMLElement>;
  content?: string;
}) {
  useCodeBlocks(
    containerRef,
    content,
    LANGUAGES,
    'theorem-proof-algorithm',
    async (code, wrapper, pre) => {
      const katex = await getKatex();
      renderContent(katex, wrapper, code, kindOf(languageOf(pre)));
    },
  );

  return null;
}

export default TheoremProofAlgorithmAddon;
