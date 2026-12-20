export { default, markdownDocsPlugin } from './plugin';
export {
  MAX_SNIPPET_BYTES,
  createLocalSnippetReader,
  createTreeSnippetReader,
  expandSnippets,
  languageForPath,
  resolveSnippetPath,
} from './service/snippets';