import { useEffect, useRef } from 'react';
export const addonClassName = (name) => `markdown-docs-block markdown-docs-${name}`;
/**
 * Adds a wrapper element after every fenced code block whose language matches.
 *
 * The original `<pre>` is hidden instead of removed, so React keeps owning the
 * nodes it rendered. If rendering fails, the code block is shown again and the
 * error is logged.
 */
export function useCodeBlocks(containerRef, content, languages, name, render) {
    const languagesKey = languages.join(',');
    const renderRef = useRef(render);
    renderRef.current = render;
    useEffect(() => {
        const container = containerRef?.current;
        if (!container)
            return;
        // Remove what this addon added before, in case React reused the nodes.
        const clear = () => container
            .querySelectorAll(`.markdown-docs-block[data-md-addon="${name}"]`)
            .forEach(node => node.remove());
        clear();
        container.querySelectorAll('pre').forEach(node => {
            const pre = node;
            if (pre.dataset.mdAddon !== name)
                return;
            delete pre.dataset.mdAddon;
            pre.style.display = '';
        });
        const pres = Array.from(container.querySelectorAll('pre'));
        // Render one block at a time: the heavy renderers (Mermaid, D2, …) do not
        // like two renders at once, and one bad block must not break the others.
        let queue = Promise.resolve();
        for (const node of pres) {
            const pre = node;
            if (pre.dataset.mdAddon)
                continue;
            const code = pre.querySelector(':scope > code');
            if (!code)
                continue;
            const match = /(?:^|\s)language-([\w+-]+)/.exec(code.className || '');
            const language = match ? match[1].toLowerCase() : '';
            if (!languages.includes(language))
                continue;
            const text = (code.textContent || '').trim();
            if (!text)
                continue;
            const wrapper = document.createElement('div');
            wrapper.className = addonClassName(name);
            wrapper.dataset.mdAddon = name;
            const note = document.createElement('div');
            note.className = 'markdown-docs-note';
            note.style.cssText = 'font-size:0.85em;color:#666;';
            note.textContent = `Rendering ${name}…`;
            wrapper.appendChild(note);
            pre.dataset.mdAddon = name;
            pre.style.display = 'none';
            pre.after(wrapper);
            queue = queue.then(async () => {
                if (!wrapper.isConnected)
                    return;
                try {
                    await renderRef.current(text, wrapper, pre);
                    note.remove();
                }
                catch (error) {
                    note.remove();
                    wrapper.remove();
                    delete pre.dataset.mdAddon;
                    pre.style.display = '';
                    // eslint-disable-next-line no-console
                    console.warn(`[markdown-docs] ${name} could not render a block`, error);
                }
            });
        }
        return clear;
    }, [containerRef, content, languagesKey, name]);
}
/** Walks the text nodes of `element`, in document order. */
export function textNodesIn(element) {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const nodes = [];
    let node;
    while ((node = walker.nextNode()))
        nodes.push(node);
    return nodes;
}
/** Replaces the text nodes that contain `pattern` with the result of `build`. */
export function replaceTextMatches(element, pattern, build) {
    const regex = new RegExp(pattern.source, pattern.flags.includes('g') ? pattern.flags : `${pattern.flags}g`);
    for (const textNode of textNodesIn(element)) {
        const text = textNode.nodeValue || '';
        regex.lastIndex = 0;
        if (!regex.test(text))
            continue;
        regex.lastIndex = 0;
        const fragment = document.createDocumentFragment();
        let last = 0;
        let match;
        while ((match = regex.exec(text))) {
            if (match.index > last) {
                fragment.appendChild(document.createTextNode(text.slice(last, match.index)));
            }
            fragment.appendChild(build(match));
            last = match.index + match[0].length;
        }
        if (last < text.length) {
            fragment.appendChild(document.createTextNode(text.slice(last)));
        }
        textNode.parentNode?.replaceChild(fragment, textNode);
    }
}
