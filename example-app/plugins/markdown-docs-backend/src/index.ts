export { default, markdownDocsPlugin } from './plugin';
export { default as searchModule } from './module';
export { MarkdownDocsCollatorFactory } from './collator';
export type { MarkdownDocsCollatorOptions } from './collator';
export { createRouter } from './service/router';
export type { RouterDeps } from './service/router';
export {
  MAX_SNIPPET_BYTES,
  MAX_SNIPPET_DEPTH,
  createLocalBinaryReader,
  createLocalSnippetReader,
  createTreeBinaryReader,
  createTreeSnippetReader,
  expandSnippets,
} from './service/snippets';
export type {
  BinaryReader,
  ExpandSnippetsOptions,
  SnippetReader,
  SnippetResult,
} from './service/snippets';