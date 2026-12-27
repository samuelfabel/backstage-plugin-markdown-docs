import React, { useEffect } from 'react';
import { replaceTextMatches, useCodeBlocks } from './dom';
import { setSanitizedHtml } from './sanitize';
import { AddonPackageMissingError, type KatexApi } from './optional';
import { loadKatex } from './optionalModules';

let katexPromise: Promise<KatexApi> | undefined;

function getKatex() {
  if (!katexPromise) {
    katexPromise = loadKatex();
  }
  return katexPromise;
}

const INLINE_CONTAINERS = 'p, li, td, th, dd, dt, summary';
const NOTICE_STYLE =
  'border:1px solid #d32f2f;background:#fdecea;color:#8b0000;border-radius:4px;padding:0.5rem 0.75rem;font-size:0.9em;';

function showInlineMathNotice(container: HTMLElement, message: string) {
  const notice = document.createElement('div');
  notice.className = 'markdown-docs-block markdown-docs-addon-missing';
  notice.dataset.mdMathMissing = 'true';
  notice.setAttribute('role', 'alert');
  notice.style.cssText = NOTICE_STYLE;
  notice.textContent = message;
  container.appendChild(notice);
}

export function KaTeXAddon({
  containerRef,
  content,
}: {
  containerRef?: React.RefObject<HTMLElement>;
  content?: string;
}) {
  // Display math: ```math / ```katex / ```latex / ```tex fenced blocks.
  useCodeBlocks(
    containerRef,
    content,
    ['math', 'katex', 'latex', 'tex'],
    'katex',
    async (code, wrapper) => {
      const katex = await getKatex();
      // Throw on bad math, so the code block comes back instead of a red error.
      setSanitizedHtml(
        wrapper,
        katex.renderToString(code, {
          displayMode: true,
          throwOnError: true,
          trust: false,
        }),
      );
    },
  );

  // Inline math: $...$ inside paragraphs, lists and tables.
  useEffect(() => {
    const container = containerRef?.current;
    if (!container) return;
    let cancelled = false;

    (async () => {
      // React may reuse nodes across documents: clear old markers and notices.
      container.querySelectorAll('[data-md-math-inline]').forEach(node => {
        delete (node as HTMLElement).dataset.mdMathInline;
      });
      container
        .querySelectorAll('[data-md-math-missing="true"]')
        .forEach(node => node.remove());

      const hosts: HTMLElement[] = [];
      for (const element of Array.from(
        container.querySelectorAll(INLINE_CONTAINERS),
      )) {
        const host = element as HTMLElement;
        if (host.dataset.mdMathInline === 'true') continue;
        if (!/\$[^$\n]+\$/.test(host.textContent || '')) continue;
        // Never touch code blocks or math that is already rendered.
        if (host.querySelector('pre, code, .katex')) continue;
        hosts.push(host);
      }
      // Load KaTeX only when the page has inline math.
      if (hosts.length === 0) return;

      let katex: KatexApi;
      try {
        katex = await getKatex();
      } catch (error) {
        if (error instanceof AddonPackageMissingError) {
          const hasDisplayMath = Array.from(
            container.querySelectorAll('pre > code'),
          ).some(code =>
            /(?:^|\s)language-(math|katex|latex|tex)(?:\s|$)/.test(
              code.className || '',
            ),
          );
          if (!hasDisplayMath) showInlineMathNotice(container, error.message);
        }
        // eslint-disable-next-line no-console
        console.warn('[markdown-docs] katex could not load', error);
        return;
      }
      if (cancelled) return;

      for (const host of hosts) {
        replaceTextMatches(host, /\$([^$\n]+)\$/g, match => {
          const span = document.createElement('span');
          setSanitizedHtml(
            span,
            katex.renderToString(match[1], {
              displayMode: false,
              throwOnError: false,
              trust: false,
            }),
          );
          const fragment = document.createDocumentFragment();
          fragment.appendChild(span);
          return fragment;
        });
        host.dataset.mdMathInline = 'true';
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [containerRef, content]);

  return null;
}

export default KaTeXAddon;
