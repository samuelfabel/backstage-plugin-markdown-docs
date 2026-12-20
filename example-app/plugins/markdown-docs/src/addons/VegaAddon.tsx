import React from 'react';
import { useCodeBlocks } from './dom';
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
      wrapper.textContent = '';
      await embed(wrapper, spec, { actions: false, renderer: 'svg' });
    },
  );

  return null;
}

export default VegaAddon;
