import React from 'react';
/**
 * Renders ```mdx fenced blocks. Only the block content is compiled: the page
 * around it stays plain Markdown.
 */
export declare function MDXAddon({ containerRef, content, }: {
    containerRef?: React.RefObject<HTMLElement>;
    content?: string;
}): null;
export default MDXAddon;
