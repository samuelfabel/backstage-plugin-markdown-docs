import { useEffect } from 'react';
import 'katex/dist/katex.min.css';
import { replaceTextMatches, useCodeBlocks } from './dom';
let katexPromise;
function loadKatex() {
    if (!katexPromise) {
        katexPromise = import('katex').then(module => (module.default ?? module));
    }
    return katexPromise;
}
const INLINE_CONTAINERS = 'p, li, td, th, dd, dt, summary';
export function KaTeXAddon({ containerRef, content, }) {
    // Display math: ```math / ```katex / ```latex / ```tex fenced blocks.
    useCodeBlocks(containerRef, content, ['math', 'katex', 'latex', 'tex'], 'katex', async (code, wrapper) => {
        const katex = await loadKatex();
        // Throw on bad math, so the code block comes back instead of a red error.
        wrapper.innerHTML = katex.renderToString(code, { displayMode: true, throwOnError: true });
    });
    // Inline math: $...$ inside paragraphs, lists and tables.
    useEffect(() => {
        const container = containerRef?.current;
        if (!container)
            return;
        let cancelled = false;
        (async () => {
            const katex = await loadKatex();
            if (cancelled)
                return;
            // React may reuse nodes across documents: clear old markers.
            container.querySelectorAll('[data-md-math-inline]').forEach(node => {
                delete node.dataset.mdMathInline;
            });
            for (const element of Array.from(container.querySelectorAll(INLINE_CONTAINERS))) {
                const host = element;
                if (host.dataset.mdMathInline === 'true')
                    continue;
                if (!/\$[^$\n]+\$/.test(host.textContent || ''))
                    continue;
                // Never touch code blocks or math that is already rendered.
                if (host.querySelector('pre, code, .katex'))
                    continue;
                replaceTextMatches(host, /\$([^$\n]+)\$/g, match => {
                    const span = document.createElement('span');
                    span.innerHTML = katex.renderToString(match[1], { displayMode: false, throwOnError: false });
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
