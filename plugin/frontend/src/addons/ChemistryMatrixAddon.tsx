import React from 'react';
import { useCodeBlocks } from './dom';
import { setSanitizedHtml } from './sanitize';
import type { KatexApi } from './optional';
import { loadKatexMhchem } from './optionalModules';

let katexPromise: Promise<KatexApi> | undefined;

function getKatex() {
  if (!katexPromise) {
    katexPromise = loadKatexMhchem();
  }
  return katexPromise;
}

const CHEM_LANGUAGES = ['chem', 'chemistry', 'mhchem'];
const MATRIX_LANGUAGES = ['matrix', 'matrices'];

function chemToTex(code: string): string {
  // Allow both a bare formula and explicit \ce{...} or \pu{...} commands.
  if (/\\(?:ce|pu)\s*\{/.test(code)) return code;
  return `\\ce{${code}}`;
}

function matrixToTex(code: string): string {
  // Allow a full LaTeX environment or only the rows of a bmatrix.
  if (code.includes('\\begin{')) return code;
  return `\\begin{bmatrix}${code}\\end{bmatrix}`;
}

function languageOf(pre: HTMLPreElement): string {
  const code = pre.querySelector(':scope > code');
  const className = code?.getAttribute('class') ?? '';
  const languageClass = className
    .split(' ')
    .find(name => name.startsWith('language-'));
  return languageClass?.slice('language-'.length).toLowerCase() ?? '';
}

export function ChemistryMatrixAddon({
  containerRef,
  content,
}: {
  containerRef?: React.RefObject<HTMLElement>;
  content?: string;
}) {
  useCodeBlocks(
    containerRef,
    content,
    [...CHEM_LANGUAGES, ...MATRIX_LANGUAGES],
    'chemistry-matrix',
    async (code, wrapper, pre) => {
      const katex = await getKatex();
      const isMatrix = MATRIX_LANGUAGES.includes(languageOf(pre));
      const tex = isMatrix ? matrixToTex(code) : chemToTex(code);
      // Throw on bad input, so the code block comes back instead of an error.
      setSanitizedHtml(
        wrapper,
        katex.renderToString(tex, {
          displayMode: true,
          throwOnError: true,
          trust: false,
        }),
      );
    },
  );

  return null;
}

export default ChemistryMatrixAddon;
