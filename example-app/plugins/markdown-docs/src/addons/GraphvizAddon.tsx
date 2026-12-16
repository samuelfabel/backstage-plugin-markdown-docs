import React from 'react';
import { useCodeBlocks } from './dom';

let vizPromise: Promise<any> | undefined;

function getViz() {
  if (!vizPromise) {
    vizPromise = import('@viz-js/viz').then(module => module.instance());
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
  useCodeBlocks(containerRef, content, ['dot', 'graphviz'], 'graphviz', async (code, wrapper) => {
    const viz = await getViz();
    const svg = viz.renderSVGElement(code);
    if (wrapper.isConnected) wrapper.appendChild(svg);
  });

  return null;
}

export default GraphvizAddon;
