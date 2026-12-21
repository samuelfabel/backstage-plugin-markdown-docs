export { default, markdownDocsPlugin } from './plugin';
export { default as searchModule } from './module';
export { createRouter } from './service/router';
export type { RouterDeps } from './service/router';
export {
  MAX_SNIPPET_BYTES,
  createLocalSnippetReader,
  createTreeSnippetReader,
  expandSnippets,
} from './service/snippets';