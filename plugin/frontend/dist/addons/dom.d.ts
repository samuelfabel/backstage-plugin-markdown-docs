import { RefObject } from 'react';
export type CodeBlockRender = (code: string, wrapper: HTMLElement, pre: HTMLPreElement) => void | Promise<void>;
export declare const addonClassName: (name: string) => string;
/**
 * Adds a wrapper element after every fenced code block whose language matches.
 *
 * The original `<pre>` is hidden instead of removed, so React keeps owning the
 * nodes it rendered. If rendering fails, the code block is shown again and the
 * error is logged.
 */
export declare function useCodeBlocks(containerRef: RefObject<HTMLElement> | undefined, content: string | undefined, languages: string[], name: string, render: CodeBlockRender): void;
/** Walks the text nodes of `element`, in document order. */
export declare function textNodesIn(element: Node): Text[];
/** Replaces the text nodes that contain `pattern` with the result of `build`. */
export declare function replaceTextMatches(element: Node, pattern: RegExp, build: (match: RegExpExecArray) => DocumentFragment): void;
