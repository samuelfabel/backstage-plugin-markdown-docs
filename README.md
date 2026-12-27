# backstage-plugin-markdown-docs

**backstage-plugin-markdown-docs shows Markdown documentation directly in a Backstage entity page, without MkDocs, Docker, or a static site build.**

**It reads Markdown and MDX files from a local folder or a source repository and shows them in a Documentation tab.** The tab lists all Markdown files and renders the selected file as sanitized HTML. Built-in addons add diagrams, math, charts, admonitions, copy buttons, and other block renderers.

**The plugin meets the need for docs that live beside the code and update without a publishing pipeline.** It reuses the `backstage.io/techdocs-ref` annotation by default, or you can point an entity at a folder or file with `markdown-docs/source`. The tab path is `markdown-docs`, so it can run next to TechDocs.

**It is useful for Backstage teams that keep technical documentation in Git and want a small, direct viewer inside the catalog.** Teams can add more addons or write custom ones without changing the Markdown renderer.

## What the plugin does

- Shows a **Documentation** tab on catalog entities at path `markdown-docs`.
- Lists the `.md`, `.mdx`, and `.ipynb` files in a local folder, a single file, a remote tree, or a remote file. Notebook files render their Markdown cells.
- Resolves the source from `markdown-docs/source`, `backstage.io/techdocs-ref`, or `backstage.io/source-location`.
- Renders GitHub Flavored Markdown, tables, task lists, footnotes, raw HTML (sanitized), and fenced code blocks.
- Adds Markdown syntax extensions without an addon: frontmatter, heading ids, table of contents, abbreviations, definition lists, underline, highlight, insert, superscript, subscript, keyboard keys, spoilers, wiki links, attribute lists, critic markup, emoji shortcodes, smart symbols with ordinals and fractions, progress bars, content tabs, details blocks, and callout directives.
- Folds long code blocks with `fold` or `fold="N"` and groups code blocks or content in tabs with `=== "Title"` sections.
- Adds tab blocks with `/// tab | Title`, captions with `/// caption`, and Markdown inside HTML elements with `/// html | tag .class #id [ attr = value ]`.
- Adds cards with `/// card | Title`, badges with `[!badge Text]`, buttons with `{.md-button}`, and clickable task lists.
- Adds citations and bibliography blocks, cross references, endnotes, ruby readings, automatic text direction, magic links for repository references and mentions, escape all, better emphasis, Markdown inside HTML elements, newline to `<br>`, and alphabetical or Roman fancy lists.
- Highlights fenced code blocks with a built-in highlighter: language classes, code titles, line numbers, highlighted lines, line wrap, `codehilite` and `linenums` classes, tilde fences, and inline highlighting with `#!lang`.
- Highlights R, Julia, MATLAB, diff, and terminal blocks through the CodeLanguages and DiffTerminal addons.
- Includes files or parts of files from the documentation source with `--8<-- "path"` as highlighted code blocks. Paths are relative to the Markdown file or start at the source root with `/`. You can select lines, ranges, or named sections; traversal, missing files, binary files, and files above 256 KB show a visible error. Add `| markdown` to transclude Markdown instead of a code block, `| b64` to embed local images as data URIs, and `| striphtml` to remove HTML comments and event attributes.
- Annotates code blocks with `# (1)`, `// (1)`, `-- (1)`, `% (1)`, or `; (1)` markers followed by an ordered list. The marker comment becomes a badge and the list renders below the code.
- Renders fenced blocks with built-in addons: Mermaid, additional Gantt/class/sequence diagrams, PlantUML, D2, Graphviz, Vega and Vega-Lite, Observable Plot, Structurizr, KaTeX math, MathJax math, chemical formulas and matrices, theorem/proof/algorithm blocks, MkDocs and GitHub admonitions, Markmap mind maps, DBML tables, and MDX.
- Renders draw.io and LikeC4 blocks with built-in addons. Both render in the browser without a static draw.io viewer script or a LikeC4 build step. Both accept a `file="path"` option to load the diagram from a file in the documentation source.
- Renders inline math with `$...$`.
- Renders MathML directly, converts AsciiMath and TeX math delimiters to MathML, renders full TeX in `mathjax` blocks with MathJax, embeds Kroki diagrams with `kroki-<type>` blocks, and shows Marp slide decks with `marp: true` frontmatter.
- Supports MyST and Quarto syntax: targets, roles, divs, cross references, and citations. Adds image attributes, lazy loading, responsive images, galleries, and iframe, video, audio, and SVG embeds, including YouTube and Vimeo.
- Adds a copy button to code blocks and a toolbar button that changes the text size from 100% to 150%.
- Loads addon renderer libraries only when their block appears, and keeps working when a library is missing.
- Accepts custom addons as extensions of the `markdown-docs` frontend plugin.

## Repository layout

| Path              | Description                                                     |
| ----------------- | --------------------------------------------------------------- |
| `plugin/frontend` | Frontend plugin package `backstage-plugin-markdown-docs`        |
| `plugin/backend`  | Backend plugin package `backstage-plugin-markdown-docs-backend` |
| `plugin/example`  | Demo entity and sample Markdown files                           |
| `example-app`     | Backstage app already set up with the plugins and addons        |
| `docs`            | Product documentation for the plugin                            |

## Documentation

- [Documentation index](docs/README.md)

### Tutorials

- [See the Documentation tab in the example app](docs/tutorials/getting-started.md)

### How-to guides

- [Install the plugin in a Backstage app](docs/how-to/install-in-backstage-app.md)
- [Choose the documentation source for an entity](docs/how-to/choose-documentation-source.md)
- [Add diagrams and charts to Markdown](docs/how-to/use-diagrams-and-charts.md)
- [Add math with KaTeX and MathJax](docs/how-to/use-math.md)
- [Add admonitions and MDX blocks](docs/how-to/use-admonitions-and-mdx.md)
- [Use the copy button and text size controls](docs/how-to/use-copy-code-and-text-size.md)
- [Create a custom addon](docs/how-to/create-a-custom-addon.md)
- [Develop and test the plugin locally](docs/how-to/develop-and-test-locally.md)

### Reference

- [Entity annotations](docs/reference/entity-annotations.md)
- [Built-in addons](docs/reference/addons.md)
- [Markdown support](docs/reference/markdown-support.md)
- [HTTP API](docs/reference/http-api.md)
- [Frontend API](docs/reference/frontend-api.md)

### Explanation

- [Architecture and TechDocs comparison](docs/explanation/architecture.md)

## Quick start

The `example-app` folder is the fastest way to try the plugin. It pins Yarn 4 and contains the demo entity and sample docs.

```sh
cd example-app
yarn install
yarn start
```

Open `http://localhost:3000`, sign in as a guest, open the `markdown-docs-demo` component, and select the **Documentation** tab. For the full walkthrough, see the [getting started tutorial](docs/tutorials/getting-started.md).
