# Architecture and TechDocs comparison

This page explains how the plugin works and when to use it instead of TechDocs.

## Parts of the plugin

The repository contains two Backstage plugins:

| Part            | Package                                  | Role                                                                                                |
| --------------- | ---------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Frontend plugin | `backstage-plugin-markdown-docs`         | Adds the Documentation tab, loads files, renders Markdown and blocks, including draw.io and LikeC4. |
| Backend plugin  | `backstage-plugin-markdown-docs-backend` | Finds the source for an entity, lists files, and reads file content.                                |

The demo entity in `plugin/example` and the app in `example-app` show both parts in use.

## Request flow

```text
Browser
  Documentation tab (markdown-docs page)
        |
        | GET /api/markdown-docs/tree?entityRef=...
        | GET /api/markdown-docs/content?entityRef=...&path=...
        v
Backend plugin
  Catalog client -> entity annotations -> source URL
        |
        | local path, or Backstage URL reader for remote sources
        v
Source files (.md, .mdx, .ipynb)
```

1. The user opens the **Documentation** tab of an entity. The route path is `markdown-docs`.
2. The frontend asks the backend for the file list.
3. The backend reads the entity from the catalog and resolves the source URL from the annotations. It lists local files or reads a remote tree.
4. The frontend selects `README.md` when it exists, or the first file in sorted order.
5. The frontend asks the backend for the file text. The backend reads the local file or the remote file. It replaces each `--8<-- "path"` snippet directive with a fenced code block, or with Markdown content when the directive uses the `| markdown` filter. It then returns `text/markdown`. A bad snippet becomes an error box in the text.
6. The frontend converts the Markdown to sanitized HTML. Built-in addons then find their blocks by language class and replace them with rendered output.

The frontend keeps the file list and the selected file in page state. The backend reads the source on each request and keeps no copy.

## Rendering pipeline

The Markdown body uses `unified`:

1. `remark-parse` reads the Markdown text.
2. `remark-gfm` adds tables, task lists, strikethrough, and footnotes.
3. `remark-rehype` converts the tree to HTML.
4. `rehype-raw` parses raw HTML.
5. `rehype-sanitize` removes unsafe HTML and keeps `className` on `code` and `span`.
6. `rehype-stringify` writes the HTML string.

The page sets the HTML in the Markdown container. Addons run as React components that receive that container and the Markdown text.

## Addon model

Addons are extensions of the `markdown-docs` frontend plugin. They use the new frontend system and the `AddonBlueprint`. Each addon has a location:

- **Content** addons render blocks inside the Markdown container. They look for fenced code blocks, hide the source block, and add output after it.
- **Settings** addons render controls in the toolbar.

Built-in addons register with the same blueprint that custom addons use. A custom addon needs no change to the Markdown renderer or the backend. The draw.io and LikeC4 addons are built-in addons and use the same blueprint.

Renderer libraries for the built-in addons are optional peer dependencies. The plugin imports each renderer with a weak dynamic import when its first block appears. When the package is missing, the build still succeeds, the source block stays visible, and the addon shows an install notice.

The draw.io addon uses `@maxgraph/core` to draw draw.io XML in the browser. It does not load the draw.io viewer static script. The LikeC4 addon uses `@likec4/language-services` to parse the DSL and compute the Graphviz layout in the browser, then `@likec4/diagram` to show the view. Neither addon needs a docs build step. Their renderer libraries are optional peer dependencies.

A `drawio` or `likec4` block can point at a file in the documentation source with `file="path"`. The backend reads the file and inserts its text into the block before the renderer runs, using the same path rules as snippets.

## Markdown and MDX

The plugin reads `.md` and `.mdx` files as text. It reads `.ipynb` notebooks and joins their Markdown cells into text, with cell attachments as `data:` images. The Markdown body renders the text with the `remark` pipeline above.

The MDX addon compiles only the content inside a fenced `mdx` block. The rest of the file goes through the normal Markdown pipeline. This keeps MDX compilation opt-in for each block.

File snippets use the same renderer. The backend replaces each `--8<-- "path"` line with a normal fenced code block, with the fence language taken from the file extension. The path can also select a line range or a named section. The existing highlighter and code block addons then handle it. Without the `markdown` filter, included text stays as code, so a Markdown file is not parsed and directives inside it do not run.

With the `| markdown` filter, the backend transcludes the file as Markdown. Relative URLs are converted to the host document path, nested directives run relative to the included file, and a cycle or deep nesting becomes an error box. The `| b64` filter embeds relative images as data URIs, and `| striphtml` removes HTML comments and event attributes.

## Compare with TechDocs

| Topic             | markdown-docs                                                                                                           | TechDocs                                                  |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| Output            | Rendered in the browser from Markdown text                                                                              | Static site generated by MkDocs and served as an artifact |
| Build pipeline    | None for the docs content                                                                                               | Needs a docs build step and a publisher                   |
| Source location   | Local path, single file, or remote tree URL                                                                             | Git repository location, usually through `techdocs-ref`   |
| Tab path          | `markdown-docs`                                                                                                         | `docs`                                                    |
| Configuration     | One annotation                                                                                                          | `mkdocs.yml`, `app-config.yaml`, and a publisher          |
| Navigation        | List of `.md`, `.mdx`, and `.ipynb` files                                                                                | MkDocs navigation and theme                               |
| Markdown features | GitHub Flavored Markdown, raw HTML, and built-in addons                                                                 | MkDocs Markdown extensions and Python plugins             |
| Diagrams and math | Browser addons: Mermaid, PlantUML, D2, Graphviz, Vega, Observable Plot, Structurizr, KaTeX, MathJax, draw.io, LikeC4, and others | MkDocs plugins that run during the docs build             |
| Search            | None in the page                                                                                                        | MkDocs search plugin                                      |
| Extra runtime     | None beyond the Backstage app                                                                                           | Built docs and the TechDocs reader                        |

## When to use markdown-docs

Use markdown-docs when:

- The docs already live in Markdown files beside the code.
- You want to avoid a docs build and publish pipeline.
- The documentation fits in one level of files with simple navigation.
- You want to show diagrams, math, or small interactive blocks from the browser.
- You want to reuse an existing `backstage.io/techdocs-ref` annotation without a MkDocs setup.

Use TechDocs when you need the full MkDocs feature set, such as a custom theme, MkDocs plugins, search, or a versioned docs site.

Both plugins can run in the same Backstage app because their tab paths differ: `docs` for TechDocs and `markdown-docs` for this plugin.

## Related pages

- [HTTP API reference](../reference/http-api.md)
- [Frontend API reference](../reference/frontend-api.md)
- [Entity annotations reference](../reference/entity-annotations.md)
- [Built-in addons reference](../reference/addons.md)
