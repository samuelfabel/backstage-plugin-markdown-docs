import React from 'react';
import { useCodeBlocks } from './dom';
import { sanitizeAddonElement } from './sanitize';
import type { VizApi } from './optional';
import { loadViz } from './optionalModules';

let vizPromise: Promise<VizApi> | undefined;

function getViz() {
  if (!vizPromise) {
    vizPromise = loadViz();
  }
  return vizPromise;
}

export function GraphvizAddon({
  containerRef,
  content,
}: {
  containerRef?: React.RefObject<HTMLElement>;
  content?: string;
}) {
  useCodeBlocks(
    containerRef,
    content,
    ['dot', 'graphviz'],
    'graphviz',
    async (code, wrapper) => {
      const viz = await getViz();
      const svg = viz.renderSVGElement(code);
      sanitizeAddonElement(svg);
      if (wrapper.isConnected) wrapper.appendChild(svg);
    },
  );

  return null;
}

export default GraphvizAddon;
