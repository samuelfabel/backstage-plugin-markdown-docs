import React, { useEffect, useRef } from 'react';
import { flushSync } from 'react-dom';
import { createRoot, Root } from 'react-dom/client';
import { useCodeBlocks } from './dom';
import { loadMdxEvaluate } from './optionalModules';
import {
  isAllowedAddonTag,
  isSafeAddonImageUrl,
  isSafeAddonLinkUrl,
  sanitizeAddonCss,
  sanitizeAddonElement,
} from './sanitize';

function sanitizeJsxProps(
  type: unknown,
  props: Record<string, unknown> | null,
): Record<string, unknown> | null {
  if (typeof type === 'string' && !isAllowedAddonTag(type)) return null;
  if (!props) return props;
  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(props)) {
    const lower = key.toLowerCase();
    if (lower === 'dangerouslysetinnerhtml' || lower.startsWith('on')) {
      continue;
    }
    if (lower === 'style' && value && typeof value === 'object' && !Array.isArray(value)) {
      const style: Record<string, unknown> = {};
      for (const [name, raw] of Object.entries(value)) {
        if (typeof raw === 'string') style[name] = sanitizeAddonCss(raw);
        else if (typeof raw === 'number') style[name] = raw;
      }
      clean.style = style;
      continue;
    }
    if (lower === 'href' || lower === 'xlinkhref') {
      if (isSafeAddonLinkUrl(value)) clean[key] = value;
      continue;
    }
    if (lower === 'src') {
      if (isSafeAddonImageUrl(value)) clean[key] = value;
      continue;
    }
    if (
      ['srcset', 'poster', 'action', 'formaction', 'srcdoc'].includes(lower)
    ) {
      continue;
    }
    clean[key] = value;
  }
  return clean;
}

function safeJsx(
  type: unknown,
  props: Record<string, unknown> | null,
  key?: unknown,
) {
  const clean = sanitizeJsxProps(type, props);
  if (clean === null) return null;
  if (key !== undefined) clean.key = key;
  return React.createElement(type as any, clean);
}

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
        jsx: safeJsx,
        jsxs: safeJsx,
      } as any);
      if (!wrapper.isConnected) return;
      wrapper.textContent = '';
      const root = createRoot(wrapper);
      roots.current.push(root);
      flushSync(() => {
        root.render(React.createElement(MDXContent));
      });
      sanitizeAddonElement(wrapper);
    },
  );

  return null;
}

export default MDXAddon;
