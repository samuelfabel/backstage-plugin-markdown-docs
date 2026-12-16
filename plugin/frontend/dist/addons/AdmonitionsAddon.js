import { useEffect } from 'react';
import { addonClassName } from './dom';
const TYPES = {
    note: { color: '#0969da', title: 'Note' },
    tip: { color: '#1a7f37', title: 'Tip' },
    info: { color: '#0969da', title: 'Info' },
    important: { color: '#8250df', title: 'Important' },
    warning: { color: '#9a6700', title: 'Warning' },
    caution: { color: '#9a6700', title: 'Caution' },
    danger: { color: '#cf222e', title: 'Danger' },
    error: { color: '#cf222e', title: 'Error' },
};
function buildBox(type, title, body) {
    const meta = TYPES[type] ?? { color: '#666', title: type };
    const box = document.createElement('div');
    box.className = addonClassName('admonition');
    box.dataset.mdAddon = 'admonition';
    box.style.cssText = `border-left:4px solid ${meta.color};background:#f6f8fa;border-radius:4px;padding:0.5rem 1rem;margin:0.75rem 0;`;
    const heading = document.createElement('strong');
    heading.style.color = meta.color;
    heading.textContent = title || meta.title;
    box.appendChild(heading);
    body.querySelectorAll('p').forEach(paragraph => {
        paragraph.style.margin = '0.25rem 0';
    });
    box.appendChild(body);
    return box;
}
export function AdmonitionsAddon({ containerRef, content, }) {
    useEffect(() => {
        const container = containerRef?.current;
        if (!container)
            return;
        // Clear what the previous pass left.
        container.querySelectorAll('.markdown-docs-block[data-md-addon="admonition"]').forEach(node => node.remove());
        container.querySelectorAll('[data-md-admonition-source]').forEach(node => {
            const source = node;
            delete source.dataset.mdAdmonitionSource;
            source.style.display = '';
        });
        // GitHub style: > [!NOTE] body
        for (const node of Array.from(container.querySelectorAll('blockquote'))) {
            const blockquote = node;
            if (blockquote.dataset.mdAdmonitionSource === 'true')
                continue;
            const firstParagraph = blockquote.querySelector('p');
            if (!firstParagraph)
                continue;
            const match = /^\s*\[!(\w+)\]/.exec(firstParagraph.textContent || '');
            if (!match)
                continue;
            const type = match[1].toLowerCase();
            if (!TYPES[type])
                continue;
            // Work on a clone, so inline math and links stay rendered.
            const clone = blockquote.cloneNode(true);
            const cloneParagraph = clone.querySelector('p');
            if (cloneParagraph) {
                const first = cloneParagraph.firstChild;
                if (first && first.nodeType === Node.TEXT_NODE) {
                    first.nodeValue = (first.nodeValue || '').replace(/^\s*\[!\w+\]\s*/, '');
                    if (!first.nodeValue)
                        first.parentNode?.removeChild(first);
                }
                if (!cloneParagraph.textContent?.trim())
                    cloneParagraph.remove();
            }
            const body = document.createElement('div');
            while (clone.firstChild)
                body.appendChild(clone.firstChild);
            blockquote.dataset.mdAdmonitionSource = 'true';
            blockquote.style.display = 'none';
            blockquote.after(buildBox(type, undefined, body));
        }
        // MkDocs style: !!! type "Title", with the next block as the body.
        for (const node of Array.from(container.querySelectorAll('p'))) {
            const paragraph = node;
            if (paragraph.dataset.mdAdmonitionSource === 'true')
                continue;
            const match = /^\s*!!!\s*(\w+)(?:\s+"([^"]*)")?\s*$/s.exec(paragraph.textContent || '');
            if (!match)
                continue;
            const type = match[1].toLowerCase();
            if (!TYPES[type])
                continue;
            const next = paragraph.nextElementSibling;
            const hasBody = next && /^(P|UL|OL|PRE|TABLE|DIV|BLOCKQUOTE)$/.test(next.tagName);
            paragraph.dataset.mdAdmonitionSource = 'true';
            paragraph.style.display = 'none';
            const body = document.createElement('div');
            if (hasBody && next) {
                // Clone before hiding, so the copy does not carry the hidden style.
                body.appendChild(next.cloneNode(true));
                next.dataset.mdAdmonitionSource = 'true';
                next.style.display = 'none';
            }
            paragraph.after(buildBox(type, match[2], body));
        }
    }, [containerRef, content]);
    return null;
}
export default AdmonitionsAddon;
