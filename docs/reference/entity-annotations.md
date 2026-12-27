# Entity annotations reference

The markdown-docs backend reads two pieces of data from the catalog entity: the entity reference and the documentation source annotation. This page describes how the backend resolves the source.

## Source resolution order

The backend checks annotations in this order:

1. `markdown-docs/source`
2. `backstage.io/techdocs-ref`
3. `backstage.io/source-location`

`markdown-docs/source` always wins when it is present.

### `markdown-docs/source`

Use this annotation to set the source directly. The value can be a remote URL, a local directory, or a single Markdown file.

```yaml
metadata:
  annotations:
    markdown-docs/source: https://github.com/org/repo/tree/main/docs
```

### `backstage.io/techdocs-ref`

When `markdown-docs/source` is absent, the backend tries `backstage.io/techdocs-ref`:

- If the value starts with `github:`, `gitlab:`, or `bitbucket:`, the backend removes that prefix and uses the rest as the source URL.
- If the value starts with `dir:`, the backend uses `backstage.io/source-location` as the base URL and adds the subfolder as a path query.
- If the value contains `://`, the backend uses the full value as the source URL.

Examples:

| `backstage.io/techdocs-ref`                     | `backstage.io/source-location`              | Resolved source                                    |
| ----------------------------------------------- | ------------------------------------------- | -------------------------------------------------- |
| `github:https://github.com/org/repo?path=/docs` | Not used                                    | `https://github.com/org/repo?path=/docs`           |
| `dir:.`                                         | `url:https://github.com/org/repo/tree/main` | `https://github.com/org/repo/tree/main`            |
| `dir:docs`                                      | `url:https://github.com/org/repo/tree/main` | `https://github.com/org/repo/tree/main?path=/docs` |
| `https://github.com/org/repo/tree/main/docs`    | Not used                                    | `https://github.com/org/repo/tree/main/docs`       |

If `dir:` is used without `backstage.io/source-location`, the backend finds no source.

### `backstage.io/source-location`

If neither annotation above gives a source, the backend uses `backstage.io/source-location` and removes an optional `url:` prefix.

```yaml
metadata:
  annotations:
    backstage.io/source-location: url:https://github.com/org/repo/tree/main/docs
```

## Supported source types

| Source                         | Example                                          | Behavior                                                                |
| ------------------------------ | ------------------------------------------------ | ----------------------------------------------------------------------- |
| Local directory                | `/srv/docs` or `../../../plugin/example/docs`    | Lists all `.md`, `.mdx`, and `.ipynb` files under the directory, recursively |
| Local directory with `file://` | `file:///srv/docs`                               | Same as a local directory after URL decoding                            |
| Local Markdown file            | `/srv/docs/README.md` or `file:///srv/README.md` | Lists and serves only that file                                         |
| Remote Markdown file           | `https://example.com/docs/README.md`             | Lists one file and reads it with the URL reader                         |
| Remote tree URL                | `https://github.com/org/repo/tree/main/docs`     | Reads the tree with the URL reader and lists its `.md`, `.mdx`, and `.ipynb` files |

Relative local paths are resolved against the backend working directory. In the `example-app`, the backend runs from `packages/backend`, so the demo annotation uses `../../../plugin/example/docs`.

## File listing rules

- Only files ending in `.md`, `.mdx`, or `.ipynb` are treated as documentation.
- Local listings skip hidden files and folders and `node_modules`.
- File paths are sorted before they are returned.
- If a remote tree has no Markdown files, the backend returns all file paths in the tree.
- A remote Markdown file URL can include a query string. The file name comes from the URL path.
- Local content reads reject paths that leave the source directory and paths that are not Markdown files.

## Errors

| Situation                                                      | Response                                              |
| -------------------------------------------------------------- | ----------------------------------------------------- |
| Missing `entityRef` query parameter                            | `400` with `entityRef is required`                    |
| Entity not found in the catalog                                | `404` with `Entity not found`                         |
| No supported annotation on the entity                          | `404` with `No documentation source found for entity` |
| Requested file does not exist in a local source or remote tree | `404` with `File not found: <path>`                   |
| Remote single-file URL cannot be read                          | `500` with the reader error message                   |

## Related pages

- [Install the plugin in a Backstage app](../how-to/install-in-backstage-app.md)
- [Choose the documentation source for an entity](../how-to/choose-documentation-source.md)
- [Built-in addons reference](addons.md)
- [HTTP API reference](http-api.md)
