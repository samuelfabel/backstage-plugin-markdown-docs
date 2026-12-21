export { default, markdownDocsPlugin } from './plugin';
export { createRouter } from './service/router';
export type { RouterDeps } from './service/router';
export {
  MAX_SNIPPET_BYTES,
  createLocalSnippetReader,
  createTreeSnippetReader,
  expandSnippets,
} from './service/snippets';