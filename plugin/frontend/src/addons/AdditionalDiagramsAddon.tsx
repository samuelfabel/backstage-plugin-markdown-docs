import React from 'react';
import { useCodeBlocks } from './dom';
import { setSanitizedHtml } from './sanitize';
import type { MermaidApi } from './optional';
import { loadAdditionalDiagramsMermaid } from './optionalModules';

let mermaidPromise: Promise<MermaidApi> | undefined;

function getMermaid() {
  if (!mermaidPromise) {
    mermaidPromise = loadAdditionalDiagramsMermaid().then(mermaid => {
      mermaid.initialize({
        startOnLoad: false,
        theme: 'default',
        securityLevel: 'strict',
      });
      return mermaid;
    });
  }
  return mermaidPromise;
}

// Maps each accepted fenced language to the Mermaid diagram type it shows.
const HEADERS: Record<string, string> = {
  gantt: 'gantt',
  'gantt-chart': 'gantt',
  class: 'classDiagram',
  classdiagram: 'classDiagram',
  'class-diagram': 'classDiagram',
  sequence: 'sequenceDiagram',
  sequencediagram: 'sequenceDiagram',
  'sequence-diagram': 'sequenceDiagram',
};
const LANGUAGES = Object.keys(HEADERS);
const MERMAID_HEADERS = ['gantt', 'classDiagram', 'sequenceDiagram'];

function languageOf(pre: HTMLPreElement): string {
  const className =
    pre.querySelector(':scope > code')?.getAttribute('class') ?? '';
  const match = /(?:^|\s)language-([\w+-]+)/.exec(className);
  return match ? match[1].toLowerCase() : '';
}

function toMermaid(code: string, language: string): string {
  // Allow a complete Mermaid diagram or only the body of the diagram.
  const firstWord = code.trimStart().split(/\s+/)[0] ?? '';
  if (MERMAID_HEADERS.includes(firstWord)) return code;
  return `${HEADERS[language]}\n${code}`;
}

export function AdditionalDiagramsAddon({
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
    'additional-diagrams',
    async (code, wrapper, pre) => {
      const mermaid = await getMermaid();
      const id = `additional-diagram-${Math.random()
        .toString(36)
        .slice(2, 10)}`;
      const diagram = toMermaid(code, languageOf(pre));
      try {
        const { svg } = await mermaid.render(id, diagram);
        // Mermaid draws an error picture instead of throwing on a syntax error.
        const element = new DOMParser().parseFromString(
          svg,
          'image/svg+xml',
        ).documentElement;
        if (element.querySelector('.error-icon')) {
          throw new Error('Mermaid could not parse the diagram');
        }
        if (!wrapper.isConnected) return;
        setSanitizedHtml(wrapper, svg);
        wrapper.style.textAlign = 'center';
      } finally {
        // Mermaid works in a helper element in <body>. Remove it after a failure.
        document.getElementById(`d${id}`)?.remove();
      }
    },
  );

  return null;
}

export default AdditionalDiagramsAddon;
