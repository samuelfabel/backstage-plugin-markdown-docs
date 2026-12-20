import React, { useEffect, useRef } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { useCodeBlocks } from './dom';
import { loadMdxEvaluate } from './optionalModules';

/**
 * Renders ```mdx fenced blocks. Only the block content is compiled: the page
 * around it stays plain Markdown.
 */
export function MDXAddon({
  containerRef,
  content,
}: {
  containerRef?: React.RefObject<HTMLElement>;
  content?: string;
}) {
  const roots = useRef<Root[]>([]);

  useEffect(() => {
    return () => {
      roots.current.forEach(root => root.unmount());
      roots.current = [];
    };
  }, [content]);

  useCodeBlocks(
    containerRef,
    content,
    ['mdx'],
    'mdx',
    async (code, wrapper) => {
      const evaluateSync = await loadMdxEvaluate();
      const { default: MDXContent } = evaluateSync(code, {
        Fragment: React.Fragment,
        jsx: React.createElement,
        jsxs: React.createElement,
      } as any);
      if (!wrapper.isConnected) return;
      wrapper.textContent = '';
      const root = createRoot(wrapper);
      roots.current.push(root);
      root.render(React.createElement(MDXContent));
    },
  );

  return null;
}

export default MDXAddon;
