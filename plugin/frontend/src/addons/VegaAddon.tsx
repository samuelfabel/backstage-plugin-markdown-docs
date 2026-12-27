import React from 'react';
import { useCodeBlocks } from './dom';
import { sanitizeAddonElement } from './sanitize';
import { loadVegaEmbed } from './optionalModules';

export function VegaAddon({
  containerRef,
  content,
}: {
  containerRef?: React.RefObject<HTMLElement>;
  content?: string;
}) {
  useCodeBlocks(
    containerRef,
    content,
    ['vega', 'vega-lite'],
    'vega',
    async (code, wrapper) => {
      const spec = JSON.parse(code);
      const embed = await loadVegaEmbed();
      const holder = document.createElement('div');
      await embed(holder, spec, { actions: false, renderer: 'svg' });
      sanitizeAddonElement(holder);
      wrapper.textContent = '';
      wrapper.append(...Array.from(holder.childNodes));
    },
  );

  return null;
}

export default VegaAddon;
