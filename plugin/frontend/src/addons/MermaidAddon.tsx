import React from 'react';
import { useCodeBlocks } from './dom';
import { setSanitizedHtml } from './sanitize';
import type { MermaidApi } from './optional';
import { loadMermaid } from './optionalModules';

let mermaidPromise: Promise<MermaidApi> | undefined;

function getMermaid() {
  if (!mermaidPromise) {
    mermaidPromise = loadMermaid().then(mermaid => {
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

export function MermaidAddon({
  containerRef,
  content,
}: {
  containerRef?: React.RefObject<HTMLElement>;
  content?: string;
}) {
  useCodeBlocks(
    containerRef,
    content,
    ['mermaid'],
    'mermaid',
    async (code, wrapper) => {
      const mermaid = await getMermaid();
      const id = `mermaid-${Math.random().toString(36).slice(2, 10)}`;
      try {
        const { svg } = await mermaid.render(id, code);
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

export default MermaidAddon;
