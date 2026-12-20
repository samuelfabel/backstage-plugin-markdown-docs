import { RefObject, useEffect, useRef } from 'react';
import { AddonPackageMissingError } from './optional';

export type CodeBlockRender = (
  code: string,
  wrapper: HTMLElement,
  pre: HTMLPreElement,
) => void | Promise<void>;

export const addonClassName = (name: string) =>
  `markdown-docs-block markdown-docs-${name}`;

/** Returns the source text of a code block with its line breaks. */
export function codeText(code: Element): string {
  const lines = code.querySelectorAll(':scope > .markdown-docs-code-line');
  if (lines.length > 0) {
    return Array.from(lines)
      .map(line => line.textContent ?? '')
      .join('\n');
  }
  return code.textContent ?? '';
}

/**
 * Adds a wrapper element after every fenced code block whose language matches.
 *
 * The original `<pre>` is hidden instead of removed, so React keeps owning the
 * nodes it rendered. If rendering fails, the code block is shown again and the
 * error is logged.
 */
export function useCodeBlocks(
  containerRef: RefObject<HTMLElement> | undefined,
  content: string | undefined,
  languages: string[],
  name: string,
  render: CodeBlockRender,
) {
  const languagesKey = languages.join(',');
  const renderRef = useRef(render);
  renderRef.current = render;

  useEffect(() => {
    const container = containerRef?.current;
    if (!container) return;

    // Remove what this addon added before, in case React reused the nodes.
    const clear = () =>
      container
        .querySelectorAll(`.markdown-docs-block[data-md-addon="${name}"]`)
        .forEach(node => node.remove());

    clear();
    container.querySelectorAll('pre').forEach(node => {
      const pre = node as HTMLPreElement;
      if (pre.dataset.mdAddon !== name) return;
      delete pre.dataset.mdAddon;
      pre.style.display = '';
    });

    const pres = Array.from(container.querySelectorAll('pre'));

    // Render one block at a time: the heavy renderers (Mermaid, D2, …) do not
    // like two renders at once, and one bad block must not break the others.
    let queue: Promise<void> = Promise.resolve();

    for (const node of pres) {
      const pre = node as HTMLPreElement;
      if (pre.dataset.mdAddon) continue;

      const code = pre.querySelector(':scope > code');
      if (!code) continue;

      const match = /(?:^|\s)language-([\w+-]+)/.exec(code.className || '');
      const language = match ? match[1].toLowerCase() : '';
      if (!languages.includes(language)) continue;

      const text = codeText(code).trim();
      if (!text) continue;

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
        if (!wrapper.isConnected) return;
        try {
          await renderRef.current(text, wrapper, pre);
          note.remove();
        } catch (error) {
          note.remove();
          if (error instanceof AddonPackageMissingError) {
            // Keep the code visible and show how to install the package.
            wrapper.className =
              'markdown-docs-block markdown-docs-addon-missing';
            wrapper.dataset.mdAddon = name;
            wrapper.setAttribute('role', 'alert');
            wrapper.style.cssText =
              'border:1px solid #d32f2f;background:#fdecea;color:#8b0000;border-radius:4px;padding:0.5rem 0.75rem;font-size:0.9em;';
            wrapper.textContent = error.message;
          } else {
            wrapper.remove();
          }
          delete pre.dataset.mdAddon;
          pre.style.display = '';
          // eslint-disable-next-line no-console
          console.warn(
            `[markdown-docs] ${name} could not render a block`,
            error,
          );
        }
      });
    }

    return clear;
  }, [containerRef, content, languagesKey, name]);
}

/** Walks the text nodes of `element`, in document order. */
export function textNodesIn(element: Node): Text[] {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  let node: Node | null;
  while ((node = walker.nextNode())) nodes.push(node as Text);
  return nodes;
}

/** Replaces the text nodes that contain `pattern` with the result of `build`. */
export function replaceTextMatches(
  element: Node,
  pattern: RegExp,
  build: (match: RegExpExecArray) => DocumentFragment,
): void {
  const regex = new RegExp(
    pattern.source,
    pattern.flags.includes('g') ? pattern.flags : `${pattern.flags}g`,
  );

  for (const textNode of textNodesIn(element)) {
    const text = textNode.nodeValue || '';
    regex.lastIndex = 0;
    if (!regex.test(text)) continue;
    regex.lastIndex = 0;

    const fragment = document.createDocumentFragment();
    let last = 0;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text))) {
      if (match.index > last) {
        fragment.appendChild(
          document.createTextNode(text.slice(last, match.index)),
        );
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
