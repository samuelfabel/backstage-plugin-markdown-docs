import React from 'react';
import { useCodeBlocks } from './dom';
import { setSanitizedHtml } from './sanitize';
import { loadD2 } from './optionalModules';

export function D2Addon({
  containerRef,
  content,
}: {
  containerRef?: React.RefObject<HTMLElement>;
  content?: string;
}) {
  useCodeBlocks(containerRef, content, ['d2'], 'd2', async (code, wrapper) => {
    const D2 = await loadD2();
    const d2 = new D2();
    try {
      const svg = await d2.renderSVG(code);
      if (!wrapper.isConnected) return;
      setSanitizedHtml(wrapper, svg);
      // Use the viewBox width as the native size, so a small diagram is not
      // stretched to the page width.
      const element = wrapper.querySelector('svg');
      if (element) {
        const { width } = element.viewBox.baseVal;
        if (width > 0) element.style.width = `${width}px`;
        element.style.maxWidth = '100%';
        element.style.height = 'auto';
      }
    } finally {
      await d2.dispose();
    }
  });

  return null;
}

export default D2Addon;
