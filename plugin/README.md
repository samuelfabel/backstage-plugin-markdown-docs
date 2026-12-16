# backstage-plugin-markdown-docs

An alternative to Backstage TechDocs that renders Markdown directly, without running
MkDocs in Docker or any build step.

## Why

TechDocs requires generating a static site (MkDocs + Docker) and publishing it.
This plugin skips that: it reads Markdown files straight from the source repository
and renders them in the Backstage UI.

## Packages

- `frontend/` — Backstage frontend plugin (`pluginId: markdown-docs`).
- `backend/` — Backstage backend plugin (`pluginId: markdown-docs`).

## Registration

Backend (new backend system), in your `packages/backend/src/index.ts`:

```ts
backend.add(import('@backstage/plugin-markdown-docs-backend'));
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

Built-in addons:

- `Mermaid` (Content) — renders fenced ```mermaid code blocks as diagrams.
- `KaTeX` (Content) — renders fenced ```math/```katex/```latex/```tex and inline `$...$` math.
- `PlantUML` (Content) — renders fenced ```plantuml/```puml blocks with a PlantUML server.
- `D2` (Content) — renders fenced ```d2 blocks.
- `Graphviz` (Content) — renders fenced ```dot/```graphviz blocks.
- `Vega` (Content) — renders fenced ```vega/```vega-lite blocks.
- `Admonitions` (Content) — renders `!!! type "Title"` and `> [!TYPE]` blocks.
- `Markmap` (Content) — renders fenced ```markmap blocks as mind maps.
- `DBML` (Content) — renders fenced ```dbml blocks as table cards and relations.
- `MDX` (Content) — compiles fenced ```mdx blocks, so the page stays Markdown.
- `CopyCode` (Content) — adds a copy button to code blocks.
- `TextSize` (Settings) — adjusts the documentation font size.

Footnotes (`[^1]` and `[^1]: text`) are part of GitHub Flavored Markdown and
need no addon. Structurizr DSL has no browser renderer, so it needs the
Structurizr CLI or server; this plugin shows those blocks as normal code.

### How rendering works

The plugin renders Markdown to sanitized HTML and keeps the `language-*`
class on fenced code blocks. Each addon finds its blocks by that class and
replaces them with a rendered element. If a renderer fails, the original code
block stays visible and the error goes to the browser console.

PlantUML needs a server. The default is `https://www.plantuml.com/plantuml`;
change `PLANTUML_SERVER` in `addons/PlantUMLAddon.tsx` to use your own.

Registering a custom addon (new frontend system):

```ts
import { createFrontendModule } from '@backstage/frontend-plugin-api';
import { AddonBlueprint } from 'backstage-plugin-markdown-docs/alpha';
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
`useCodeBlocks` helper from `addons/dom.ts`: it finds the block, hides the code,
and shows the original block again if rendering fails. Heavy renderers are
loaded with a dynamic `import()` only when their first block appears.

Available locations: `Content` (mutate rendered markdown) and `Settings` (toolbar).

## Endpoints

- `GET /api/markdown-docs/tree?entityRef=...` → `{ files: string[] }`
- `GET /api/markdown-docs/content?entityRef=...&path=...` → Markdown text