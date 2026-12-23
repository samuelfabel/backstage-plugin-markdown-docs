# backstage-plugin-markdown-docs

An alternative to Backstage TechDocs that renders Markdown directly, without running
MkDocs in Docker or any build step.

For the full documentation, start at [`docs/README.md`](../docs/README.md).
It links to the [getting started tutorial](../docs/tutorials/getting-started.md),
the [installation guide](../docs/how-to/install-in-backstage-app.md), the
[entity annotations reference](../docs/reference/entity-annotations.md), and the
[built-in addons reference](../docs/reference/addons.md).

## Why

TechDocs requires generating a static site (MkDocs + Docker) and publishing it.
This plugin skips that: it reads Markdown files straight from the source repository
and renders them in the Backstage UI.

## Packages

- `frontend/` — Backstage frontend plugin (`pluginId: markdown-docs`).
- `backend/` — Backstage backend plugin (`pluginId: markdown-docs`).
- `addons/drawio/` — Optional draw.io addon package (`backstage-plugin-markdown-docs-drawio`).
- `addons/likec4/` — Optional LikeC4 addon package (`backstage-plugin-markdown-docs-likec4`).

## Registration

Backend (new backend system), in your `packages/backend/src/index.ts`:

```ts
backend.add(import('backstage-plugin-markdown-docs-backend'));
```

Frontend, in your app (new frontend system), add the plugin to your features:

```ts
import markdownDocsPlugin from 'backstage-plugin-markdown-docs';

export default createApp({
  features: [catalogPlugin, markdownDocsPlugin],
});
```

The plugin adds a **Documentation** tab to catalog entities at
`/catalog/:namespace/:kind/:name/markdown-docs`. The path is not `docs`, so it
can run next to TechDocs.

Then replace/disable the TechDocs frontend content if you want this to be the only docs tab.

## Entity configuration

By default the plugin reuses the `backstage.io/techdocs-ref` annotation (e.g.
`github:https://github.com/org/repo?path=/docs` or `dir:.`). You can also set an
explicit source with:

```yaml
metadata:
  annotations:
    markdown-docs/source: https://github.com/org/repo/tree/main/docs
```

Markdown files (`.md` / `.mdx`) found at the source are listed and rendered. No
MkDocs configuration is required.

The source can also be a local directory, for example `/srv/docs` or
`file:///srv/docs`. A single Markdown file works too. This is useful for local
development and for `dir:.` setups.

To try the plugin in a real app, see [`example/README.md`](example/README.md). It has
the demo entity, sample docs with one block per addon, and the steps.

## Addons

This plugin ships its own addon framework (no MkDocs required). Addons are React
components registered as extensions of the `markdown-docs` frontend plugin and
rendered in named locations around the documentation.

The addon renderer libraries are optional peer dependencies. Install only the
packages for the addons your docs use. For example, run
`yarn workspace app add mermaid katex` in a Backstage app to add Mermaid and
KaTeX. If a package is missing, the app still builds. The block stays as code
and shows a notice with the install command. The browser console also logs a
warning. See the
[addons reference](../docs/reference/addons.md#install-addon-libraries) for the
full package list.

Built-in addons:

- `Mermaid` (Content) — renders fenced `mermaid` code blocks as diagrams. Needs `mermaid`.
- `AdditionalDiagrams` (Content) — renders fenced `gantt`, `class`, `sequence` blocks as Gantt, class, and sequence diagrams with Mermaid. Needs `mermaid`.
- `KaTeX` (Content) — renders fenced `math`, `katex`, `latex`, `tex` and inline `$...$` math. Needs `katex`.
- `ChemistryMatrix` (Content) — renders fenced `chem`, `chemistry`, `mhchem`, `matrix`, `matrices` blocks with KaTeX and `mhchem`. Needs `katex`.
- `TheoremProofAlgorithm` (Content) — renders fenced `theorem`, `teorema`, `proof`, `prova`, `algorithm`, `algoritmo` blocks with KaTeX math. Needs `katex`.
- `CodeLanguages` (Content) — highlights fenced `r`, `julia`, `jl`, `matlab` blocks and inline `#!lang` code. Needs no extra package.
- `DiffTerminal` (Content) — highlights fenced diff and terminal blocks. Needs no extra package.
- `PlantUML` (Content) — renders fenced `plantuml`, `puml` blocks with a PlantUML server. Needs `plantuml-encoder`.
- `D2` (Content) — renders fenced `d2` blocks. Needs `@d2lang/d2`.
- `Graphviz` (Content) — renders fenced `dot`, `graphviz` blocks. Needs `@viz-js/viz`.
- `Vega` (Content) — renders fenced `vega`, `vega-lite` blocks. Needs `vega`, `vega-embed`, and `vega-lite`.
- `Plot` (Content) — renders fenced `plot`, `observable-plot` blocks with Observable Plot. Needs `@observablehq/plot`.
- `Structurizr` (Content) — renders fenced `structurizr` blocks as SVG diagrams. Needs no extra package.
- `Admonitions` (Content) — renders `!!! type "Title"` and `> [!TYPE]` blocks. Needs no extra package.
- `Markmap` (Content) — renders fenced `markmap` blocks as mind maps. Needs `@markmap/parse` and `@markmap/view`.
- `DBML` (Content) — renders fenced `dbml` blocks as table cards and relations. Needs `@dbml/core`.
- `MDX` (Content) — compiles fenced `mdx` blocks, so the page stays Markdown. Needs `@mdx-js/mdx`.
- `CopyCode` (Content) — adds a copy button to code blocks. Needs no extra package.
- `TextSize` (Settings) — adjusts the documentation font size. Needs no extra package.

Two addons ship as separate packages so their renderers do not load for apps that do not use them:

- `backstage-plugin-markdown-docs-drawio` — renders fenced `drawio` blocks in the browser with `@maxgraph/core`. It does not need a static draw.io viewer script.
- `backstage-plugin-markdown-docs-likec4` — parses, lays out, and renders fenced `likec4` blocks in the browser. It needs no LikeC4 CLI or build step.

Each package exports a frontend module that registers the addon. Add the modules to the `features` list of your app:

```tsx
import drawioAddonModule from 'backstage-plugin-markdown-docs-drawio';
import likec4AddonModule from 'backstage-plugin-markdown-docs-likec4';

export default createApp({
  features: [
    catalogPlugin,
    markdownDocsPlugin,
    drawioAddonModule,
    likec4AddonModule,
  ],
});
```

See [Install the optional addon packages](../docs/how-to/install-in-backstage-app.md#install-the-optional-addon-packages) for the copy and dependency steps.

Footnotes (`[^1]` and `[^1]: text`) are part of GitHub Flavored Markdown and
need no addon. Heading ids, table of contents, abbreviations, definition lists, underline,
mark, insert, superscript, subscript, keyboard keys, spoilers, wiki links,
attribute lists, critic markup, emoji shortcodes, smart symbols (including
ordinals and fractions), progress bars, content tabs, tab blocks, captions,
HTML blocks, Markdown inside HTML elements, cards, badges, buttons, clickable
task lists, citations and bibliography blocks, cross references, endnotes, ruby
readings, text direction, magic links for repository references and mentions,
escape all, better emphasis, newline to `<br>`, alphabetical and Roman fancy
lists, details blocks, and callout directives also work without an addon. Native
MathML, AsciiMath blocks, TeX math delimiters, Kroki diagram blocks, and Marp
slides also work without an addon.
Fenced code
blocks are highlighted with a built-in highlighter, including titles, line
numbers, highlighted lines, line wrap, `fold` folding, `codehilite`/`linenums`
classes, tilde fences, and inline `#!lang` highlighting. A code block followed by an ordered
list can use `# (1)`, `// (1)`, `-- (1)`, `% (1)`, or `; (1)` markers for code
annotations. Files from the documentation source
can be included with `--8<-- "path"` on its own line. Append `:2:4` for a line
range, or `:name` for a section between
`--8<-- [start:name]` and `--8<-- [end:name]` markers. The backend expands the
directive to a highlighted code block before rendering. Relative paths resolve
from the Markdown file, a leading `/` resolves from the source root, and path
traversal, missing files, binary files, and files above 256 KB show an error
box. Add `| markdown` to transclude Markdown instead of a code block, with
optional `| b64` to embed local images as data URIs and `| striphtml` to remove
HTML comments and event attributes. See the
[Markdown support reference](../docs/reference/markdown-support.md). Structurizr
DSL blocks and Observable Plot charts render with the Structurizr and Plot
addons.

### How rendering works

The plugin renders Markdown to sanitized HTML and keeps the `language-*`
class on fenced code blocks. Each addon finds its blocks by that class, hides
the source block, and adds a rendered element. If a renderer fails, the original
code block stays visible and the error goes to the browser console.

PlantUML needs a server. The default is `https://www.plantuml.com/plantuml`;
change `PLANTUML_SERVER` in `src/addons/PlantUMLAddon.tsx` to use your own.

Registering a custom addon (new frontend system):

```ts
import { createFrontendModule } from '@backstage/frontend-plugin-api';
import { AddonBlueprint } from 'backstage-plugin-markdown-docs';
import { MyAddon } from './MyAddon';

export const myAddonModule = createFrontendModule({
  pluginId: 'markdown-docs',
  extensions: [
    AddonBlueprint.make({
      name: 'my-addon',
      params: { name: 'MyAddon', location: 'Content', component: MyAddon },
    }),
  ],
});
```

Addon components receive `containerRef` (ref to the rendered markdown container)
and `content` (the current markdown string). `Content`-location addons should
return `null` and mutate the DOM via `useEffect`. For fenced code blocks, use the
`useCodeBlocks` helper from `src/addons/dom.ts`: it finds the block, hides the code,
and shows the original block again if rendering fails. Heavy renderers are
loaded with a dynamic `import()` only when their first block appears.

Available locations: `Content` (mutate rendered markdown) and `Settings` (toolbar).

## Endpoints

- `GET /api/markdown-docs/tree?entityRef=...` → `{ files: string[] }`
- `GET /api/markdown-docs/content?entityRef=...&path=...` → Markdown text, with snippet directives expanded
