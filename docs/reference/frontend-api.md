# Frontend API reference

The frontend package is `backstage-plugin-markdown-docs`. It exports the frontend plugin, the Documentation page, the addon API, the built-in addon components, and the Markdown body.

## Imports

```ts
import markdownDocsPlugin, {
  plugin,
  MarkdownDocs,
  AddonBlueprint,
  MarkdownDocsAddonLocations,
  markdownDocsAddonsApiRef,
  useCodeBlocks,
  MarkdownBody,
  MermaidAddon,
} from 'backstage-plugin-markdown-docs';
```

The package exports the addon API from its main entry point. Import it from `backstage-plugin-markdown-docs` in app modules and custom addon files.

## Plugin export

The default export and the named `plugin` export are the same frontend plugin. It registers:

- The `markdown-docs` page on entity pages at path `markdown-docs`.
- The addon API extension with ID `api:markdown-docs/addons`.

The page shows a **Documentation** tab on catalog entities.

## `MarkdownDocs`

The page component. It reads the entity reference from the Backstage route, loads the file list from the `markdown-docs` plugin API (`GET /api/markdown-docs/tree`), and loads the selected file from `GET /api/markdown-docs/content`.

It shows these states:

| State              | Text                                  |
| ------------------ | ------------------------------------- |
| Loading file list  | `Loading documentation…`              |
| Loading file       | `Loading…`                            |
| File list error    | `Could not load docs list (<status>)` |
| File content error | `Could not load docs (<status>)`      |

## Addon API

The addon API is a set of exports for custom addons:

| Export                       | Kind      | Description                                      |
| ---------------------------- | --------- | ------------------------------------------------ |
| `MarkdownDocsAddonLocations` | Object    | Location constants `Settings` and `Content`.     |
| `AddonBlueprint`             | Blueprint | Registers an addon extension on `markdown-docs`. |
| `markdownDocsAddonsApiRef`   | ApiRef    | Reads the registered addons from the addon API.  |

`AddonBlueprint` parameters:

| Name        | Type                      | Description                                                 |
| ----------- | ------------------------- | ----------------------------------------------------------- |
| `name`      | `string`                  | Display name of the addon.                                  |
| `location`  | `'Content' \| 'Settings'` | Where the addon renders.                                    |
| `component` | Component                 | React component that receives `containerRef` and `content`. |

The component props are:

```ts
type MarkdownDocsAddonComponentProps = {
  containerRef?: React.RefObject<HTMLElement>;
  content?: string;
};
```

`Settings` addons return a React element. `Content` addons return `null` and change the DOM.

## `useCodeBlocks`

```ts
useCodeBlocks(containerRef, content, languages, name, render);
```

Finds fenced code blocks with a matching `language-*` class and calls `render(code, wrapper, pre)` for each one.

| Parameter      | Type                                            | Description                                                    |
| -------------- | ----------------------------------------------- | -------------------------------------------------------------- |
| `containerRef` | `RefObject<HTMLElement>`                        | Element that holds the rendered Markdown.                      |
| `content`      | `string`                                        | Current Markdown text. The hook runs again when it changes.    |
| `languages`    | `string[]`                                      | Fence languages to match, for example `['vega-lite', 'vega']`. |
| `name`         | `string`                                        | Addon name for the wrapper attribute and console warnings.     |
| `render`       | `(code, wrapper, pre) => void \| Promise<void>` | Builds the output inside `wrapper`.                            |

Behavior:

- The source `pre` element is hidden when the addon starts to render a block.
- A wrapper element is added after the source block.
- If `render` throws, the source block shows again. For an error other than a missing addon package, the wrapper is removed. For a missing addon package, the wrapper shows the install notice. In both cases the console logs `[markdown-docs] <name> could not render a block`.
- Before it calls `render`, the hook checks that the wrapper is still in the page.

## `MarkdownBody`

```tsx
<MarkdownBody content={markdownText} />
```

Renders Markdown text to sanitized HTML with `remark` and `rehype`. It applies the table, blockquote, code, and image styles. It is exported for custom pages that need the same Markdown rendering without the entity page wrapper.

Optional props:

| Parameter    | Type     | Description                                                        |
| ------------ | -------- | ------------------------------------------------------------------ |
| `entityRef`  | `string` | Entity reference used to build URLs for relative links and images. |
| `sourcePath` | `string` | Path of the current Markdown file, used to resolve relative URLs.  |

## Built-in addon components

These components are registered by the plugin and are also exported for custom modules:

- `MermaidAddon`
- `AdditionalDiagramsAddon`
- `CopyCodeAddon`
- `TextSizeAddon`
- `KaTeXAddon`
- `MathJaxAddon`
- `PlantUMLAddon`
- `DrawioAddon`
- `LikeC4Addon`
- `D2Addon`
- `GraphvizAddon`
- `VegaAddon`
- `PlotAddon`
- `StructurizrAddon`
- `AdmonitionsAddon`
- `MarkmapAddon`
- `DBMLAddon`
- `MDXAddon`
- `CodeLanguagesAddon`
- `DiffTerminalAddon`
- `ChemistryMatrixAddon`
- `TheoremProofAlgorithmAddon`

See the [built-in addons reference](addons.md) for their blocks and syntax.

## Related pages

- [Create a custom addon](../how-to/create-a-custom-addon.md)
- [Built-in addons reference](addons.md)
- [Markdown support reference](markdown-support.md)
