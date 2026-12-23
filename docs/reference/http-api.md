# HTTP API reference

The backend serves two endpoints under `/api/markdown-docs`: one for the file list and one for the Markdown text of an entity.

The backend mounts the routes on the Backstage HTTP router. It reads the entity from the catalog with its own service credentials, then reads the source with the Backstage URL reader for remote sources.

## `GET /api/markdown-docs/tree`

Lists the documentation files for one entity.

### Query parameters

| Name        | Required | Description                                                     |
| ----------- | -------- | --------------------------------------------------------------- |
| `entityRef` | Yes      | Catalog entity reference, for example `component:default/demo`. |

### Response

`200 OK` with JSON:

```json
{
  "files": ["README.md", "guides/setup.md"]
}
```

The list contains file paths relative to the source. Local and remote tree files are sorted. A single-file source returns one file name.

### Errors

| Status | Body                                                   | Cause                                          |
| ------ | ------------------------------------------------------ | ---------------------------------------------- |
| `400`  | `{"error":"entityRef is required"}`                    | The query parameter is missing.                |
| `404`  | `{"error":"Entity not found"}`                         | The catalog has no entity with that reference. |
| `404`  | `{"error":"No documentation source found for entity"}` | No supported annotation gives a source.        |
| `500`  | `{"error":"<message>"}`                                | The tree could not be read.                    |

## `GET /api/markdown-docs/content`

Returns the Markdown text for one file.

### Query parameters

| Name        | Required | Description                                                                  |
| ----------- | -------- | ---------------------------------------------------------------------------- |
| `entityRef` | Yes      | Catalog entity reference.                                                    |
| `path`      | Depends  | File path from `/tree`. Not needed for a local or remote single-file source. |

### Response

`200 OK` with `Content-Type: text/markdown` and the file content as UTF-8 text.

Before it returns the text, the backend replaces each `--8<-- "path"` line with a fenced code block that contains the included file. Relative paths resolve from the Markdown file folder, and a leading `/` resolves from the documentation source root. A line range (`path:2:4`) or a named section (`path:name`) selects part of the file. A missing file, a path that leaves the source, a binary file, or a file above 256 KB becomes an HTML error box in the returned Markdown. Add `| markdown` to transclude Markdown instead of a code block, and add `| b64` or `| striphtml` for image embedding or HTML cleanup. See [Include files (snippets)](markdown-support.md#include-files-snippets).

A `drawio` or `likec4` fenced block with a `file="path"` option gets the file text inserted as the block content, with the same path rules and limits. A missing or unsafe file becomes an error box. See [Diagram files](markdown-support.md#diagram-files).

### Errors

| Status | Body                                                   | Cause                                                                                  |
| ------ | ------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| `400`  | `{"error":"entityRef is required"}`                    | The query parameter is missing.                                                        |
| `404`  | `{"error":"Entity not found"}`                         | The catalog has no entity with that reference.                                         |
| `404`  | `{"error":"No documentation source found for entity"}` | No supported annotation gives a source.                                                |
| `404`  | `{"error":"File not found: <path>"}`                   | The requested file is not in a local source or a remote tree, or the path is rejected. |
| `500`  | `{"error":"<message>"}`                                | The file or remote URL could not be read.                                              |

## Source resolution

Both endpoints resolve the source the same way. The order is `markdown-docs/source`, then `backstage.io/techdocs-ref`, then `backstage.io/source-location`. The full rules are in [Entity annotations reference](entity-annotations.md).

## Example request

```sh
curl "http://localhost:7007/api/markdown-docs/tree?entityRef=component:default/markdown-docs-demo"
```

Some Backstage setups require an authorization token on `/api` requests. Add the header that your app uses when a request returns `401` or `403`.

## Related pages

- [Entity annotations reference](entity-annotations.md)
- [Frontend API reference](frontend-api.md)
- [Architecture and TechDocs comparison](../explanation/architecture.md)
