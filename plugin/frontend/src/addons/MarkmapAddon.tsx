import React from 'react';
import { useCodeBlocks } from './dom';
import { loadMarkmap } from './optionalModules';

export function MarkmapAddon({
  containerRef,
  content,
}: {
  containerRef?: React.RefObject<HTMLElement>;
  content?: string;
}) {
  useCodeBlocks(
    containerRef,
    content,
    ['markmap'],
    'markmap',
    async (code, wrapper) => {
      const { parse, Markmap } = await loadMarkmap();
      const { root } = parse(code);
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('width', '100%');
      svg.setAttribute('height', '400px');
      svg.style.maxWidth = '100%';
      wrapper.appendChild(svg);

      const markmap = Markmap.create(svg, root);
      markmap.fit();
      // Only headings and list items become nodes. Other text draws an empty
      // map, so show the code instead of an empty box. The map keeps its CSS in
      // a <style> element, so look for drawn nodes, not for text.
      if (!svg.querySelector('text, image')) {
        markmap.destroy();
        throw new Error('Markmap found nothing to draw in this block');
      }
    },
  );

  return null;
}

export default MarkmapAddon;
