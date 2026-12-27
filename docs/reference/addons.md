# Built-in addons reference

Addons are React components registered as extensions of the `markdown-docs` frontend plugin. The plugin loads each addon only when its block appears on the page.

This page covers the addons that ship in `backstage-plugin-markdown-docs`, including [draw.io](#drawio) and [LikeC4](#likec4). Their renderer libraries are optional peer dependencies, so apps that do not use them do not install them.

Addons render in two locations:

- **Content**: finds matching blocks in the rendered Markdown, hides the source block, and adds the rendered element.
- **Settings**: adds a control to the Documentation toolbar.

## Install addon libraries

The renderer libraries are optional peer dependencies of `backstage-plugin-markdown-docs`. Install only the packages for the addons your docs use. Add the packages to `packages/app/package.json` in `dependencies`, then run `yarn install`. You can also run `yarn workspace app add <packages>` from the app folder.

| Addon                 | Packages to install                                   |
| --------------------- | ----------------------------------------------------- |
| Mermaid               | `mermaid`                                             |
| AdditionalDiagrams    | `mermaid`                                             |
| KaTeX                 | `katex`                                               |
| MathJax               | `mathjax-full`                                        |
| ChemistryMatrix       | `katex`                                               |
| TheoremProofAlgorithm | `katex`                                               |
| PlantUML              | `plantuml-encoder`                                    |
| D2                    | `@d2lang/d2`                                          |
| Graphviz              | `@viz-js/viz`                                         |
| Vega                  | `vega`, `vega-embed`, `vega-lite`                     |
| Plot                  | `@observablehq/plot`                                  |
| Structurizr           | None                                                  |
| draw.io               | `@maxgraph/core`, `pako`                              |
| LikeC4                | `@likec4/language-services`, `@likec4/diagram` 1.55.0 |
| Admonitions           | None                                                  |
| Markmap               | `@markmap/parse`, `@markmap/view`                     |
| DBML                  | `@dbml/core`                                          |
| MDX                   | `@mdx-js/mdx`                                         |
| CodeLanguages         | None                                                  |
| DiffTerminal          | None                                                  |
| CopyCode              | None                                                  |
| TextSize              | None                                                  |

For example, to render Mermaid diagrams and math, run:

```sh
yarn workspace app add mermaid katex
```

Install the packages before you build the app. If a package is missing, the app still builds. The addon keeps the source code visible and shows a notice with the install command, for example `yarn workspace app add katex`. The browser console also logs `[markdown-docs] <name> could not render a block`. Inline math shows the same notice when the page has no display math block, and logs `[markdown-docs] katex could not load`.

The `example-app` in this repository uses every addon. It lists all the packages above in `packages/app/package.json`. Run `yarn verify:optional-addons` in `example-app` to test the missing-package path with `katex` removed from `node_modules`.

draw.io and LikeC4 use the same optional peer dependency pattern. Skipping their packages keeps the bundle and the browser load smaller.

## Supported blocks

| Addon                 | Location | Input                                                                                                                      | Output                                               |
| --------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| Mermaid               | Content  | Fenced `mermaid`                                                                                                           | Diagram as SVG                                       |
| AdditionalDiagrams    | Content  | Fenced `gantt`, `gantt-chart`, `class-diagram`, `classdiagram`, `class`, `sequence-diagram`, `sequencediagram`, `sequence` | Gantt, class, and sequence diagrams as SVG           |
| KaTeX                 | Content  | Fenced `math`, `katex`, `latex`, `tex`; inline `$...$`                                                                     | Math formulas                                        |
| MathJax               | Content  | Fenced `mathjax`                                                                                                           | Full TeX as SVG with MathJax                         |
| ChemistryMatrix       | Content  | Fenced `chem`, `chemistry`, `mhchem`, `matrix`, `matrices`                                                                 | Chemical formulas and matrices with KaTeX            |
| TheoremProofAlgorithm | Content  | Fenced `theorem`, `teorema`, `proof`, `prova`, `algorithm`, `algoritmo`                                                    | Theorem, proof, and algorithm blocks with KaTeX math |
| PlantUML              | Content  | Fenced `plantuml`, `puml`                                                                                                  | Diagram image from a PlantUML server                 |
| D2                    | Content  | Fenced `d2`                                                                                                                | Diagram as SVG                                       |
| Graphviz              | Content  | Fenced `dot`, `graphviz`                                                                                                   | Graph as SVG                                         |
| Vega                  | Content  | Fenced `vega`, `vega-lite`                                                                                                 | Chart rendered with `vega-embed`                     |
| Plot                  | Content  | Fenced `plot`, `observable-plot`                                                                                           | Chart rendered with Observable Plot                  |
| Structurizr           | Content  | Fenced `structurizr`                                                                                                       | Structurizr views as SVG                             |
| Admonitions           | Content  | `!!! type "Title"` or `> [!TYPE]`                                                                                          | Colored callout box                                  |
| Markmap               | Content  | Fenced `markmap`                                                                                                           | Mind map as SVG                                      |
| DBML                  | Content  | Fenced `dbml`                                                                                                              | Table cards and a list of relations                  |
| MDX                   | Content  | Fenced `mdx`                                                                                                               | Compiled MDX content                                 |
| CodeLanguages         | Content  | Fenced `r`, `julia`, `jl`, `matlab`; inline `#!r`                                                                          | Syntax highlighting with `hljs-*`                    |
| DiffTerminal          | Content  | Fenced `diff`, `patch`, `terminal`, `shell`, `bash`, `sh`, `zsh`, `console`, `shellsession`                                | Diff additions/removals and terminal prompts/output  |
| CopyCode              | Content  | Any visible fenced code block                                                                                              | Copy button in the top-right corner                  |
| TextSize              | Settings | Toolbar button                                                                                                             | Cycles the documentation text size                   |
| draw.io               | Content  | Fenced `drawio`, or `drawio file="path"`                                                                                   | Diagram as SVG rendered with maxGraph                |
| LikeC4                | Content  | Fenced `likec4`, or `likec4 file="path"`                                                                                   | LikeC4 view rendered in a shadow root                |

## Fenced block examples

### Mermaid

````markdown
```mermaid
flowchart LR
  A[Catalog entity] --> B[markdown-docs]
```
````

Mermaid renders a diagram as SVG. It uses `securityLevel: 'strict'`. If Mermaid returns an error picture, the addon treats it as a failure.

### AdditionalDiagrams

The AdditionalDiagrams addon renders Gantt charts, class diagrams, and sequence diagrams with Mermaid. It uses the same `mermaid` package as the Mermaid addon.

````markdown
```gantt
title Plan
dateFormat YYYY-MM-DD
section Work
Task :a1, 2024-01-01, 3d
```

```class
class Animal {
  +String name
  +eat()
}
```

```sequence
Alice->>Bob: Hello
```
````

Use `gantt` or `gantt-chart` for Gantt charts, `class`, `class-diagram`, or `classdiagram` for class diagrams, and `sequence`, `sequence-diagram`, or `sequencediagram` for sequence diagrams. Write only the diagram body, or add the Mermaid header (`gantt`, `classDiagram`, `sequenceDiagram`) yourself.

If `mermaid` is missing, the addon shows the install notice. If the diagram is invalid, the addon restores the source code and logs `[markdown-docs] additional-diagrams could not render a block`.

### KaTeX

Display math:

````markdown
```math
e^{i\pi} + 1 = 0
```
````

Inline math uses single dollar signs:

```markdown
Inline math works too: $a^2 + b^2 = c^2$.
```

Inline math runs inside paragraphs, list items, table cells, definition lists, and summary elements. It skips code blocks and existing rendered math. Display math throws on invalid input. Inline math renders errors with `throwOnError: false`.

### MathJax

The MathJax addon renders a fenced `mathjax` block with the full MathJax TeX engine, including AMS environments and macros. It writes an SVG into the page.

````markdown
```mathjax
\begin{align}
a^2 + b^2 &= c^2 \\
\int_0^1 x^2 \, dx &= \frac{1}{3}
\end{align}
```
````

MathJax loads `mathjax-full` and its TeX packages, so it renders more TeX syntax than the built-in math support. Use it when a formula needs an environment such as `align`, or when you want MathJax output. If `mathjax-full` is missing, the addon shows the install notice. A TeX error restores the source code and logs `[markdown-docs] mathjax could not render a block`.

### PlantUML

````markdown
```plantuml
@startuml
Alice -> Bob: Request
Bob --> Alice: Response
@enduml
```
````

PlantUML needs a Java server. The default server is `https://www.plantuml.com/plantuml`. To use another server, change `PLANTUML_SERVER` in `plugin/frontend/src/addons/PlantUMLAddon.tsx`.

The addon fetches the SVG to detect error pictures. If the server has no CORS headers, the browser cannot read the response and loads the image directly. A syntax error or a server error restores the original code block.

### D2

````markdown
```d2
user -> plugin: opens tab
plugin -> backend: /content
```
````

D2 renders locally in the browser as SVG. Small diagrams keep their native width, capped at the page width.

### Graphviz

````markdown
```dot
digraph G {
  rankdir=LR;
  entity -> tree -> content;
}
```
````

Graphviz renders locally with `@viz-js/viz`. Both `dot` and `graphviz` fences work.

### Vega and Vega-Lite

````markdown
```vega-lite
{
  "$schema": "https://vega.github.io/schema/vega-lite/v5.json",
  "data": { "values": [{ "x": "A", "y": 3 }, { "x": "B", "y": 7 }] },
  "mark": "bar",
  "encoding": {
    "x": { "field": "x", "type": "nominal" },
    "y": { "field": "y", "type": "quantitative" }
  }
}
```
````

Vega blocks must contain valid JSON. The addon renders with `vega-embed`, uses the SVG renderer, and hides the embed actions.

### Observable Plot

````markdown
```plot
{
  "title": "Docs by team",
  "data": {
    "teams": [
      { "team": "Alpha", "docs": 4 },
      { "team": "Beta", "docs": 7 }
    ]
  },
  "marks": [
    { "mark": "barY", "data": "teams", "x": "team", "y": "docs", "fill": "team" }
  ]
}
```
````

Plot blocks contain JSON in the plotdown shape. Top-level keys are `Plot.plot` options. `data` maps data set names to arrays, or to `{ "csv": "..." }`; a top-level array is used as default data. Each `marks` entry names a Plot mark in `mark`. A `transform` array lists transforms such as `filter`, `stackY`, or `groupX`. The addon converts the JSON to Plot options and renders with `@observablehq/plot`. Invalid JSON, an unknown mark or transform, or a missing data set restores the source code and logs `[markdown-docs] plot could not render a block`.

### Structurizr

````markdown
```structurizr
workspace {
  model {
    user = person "User" "Reads documentation"
    docs = softwareSystem "markdown-docs" "Markdown viewer" {
      plugin = container "Frontend plugin" "Renders Markdown"
    }
    user -> plugin "opens Documentation tab"
  }
  views {
    systemContext docs context "System context" {
      include *
    }
  }
}
```
````

The Structurizr addon parses the DSL and renders SVG in the browser. It needs no package, CLI, or server. It supports `person`, `softwareSystem`, `container`, and `component` elements, nested declarations, and relationships. It renders `systemContext`, `container`, `component`, and `systemLandscape` views. View `include` and `exclude` lines accept `*`, element ids, and basic `element.type==...` filters. `autoLayout` is accepted and ignored; the addon applies a simple layered layout. A block with several views renders them stacked. Invalid DSL restores the source code and logs `[markdown-docs] structurizr could not render a block`.

### Admonitions

MkDocs style:

```markdown
!!! tip "MkDocs style"

This text is the body of the tip box.
```

GitHub style:

```markdown
> [!WARNING]
> This text is the body of the warning box.
```

Supported types: `note`, `tip`, `info`, `important`, `warning`, `caution`, `danger`, and `error`.

- In MkDocs style, the body is the next block after the `!!!` line. The title is optional.
- In GitHub style, the first paragraph of the blockquote must start with `[!TYPE]`.
- Unknown types are left as normal Markdown.

### Markmap

````markdown
```markmap
# markdown-docs
## Frontend
### Addons
## Backend
```
````

Markmap turns headings and list items into mind-map nodes. Other text does not create nodes. If the map has no nodes, the addon restores the code block.

### DBML

````markdown
```dbml
Table users {
  id integer [pk]
  email varchar
}

Table posts {
  id integer [pk]
  user_id integer
}

Ref: posts.user_id > users.id
```
````

DBML renders one card per table with field names, types, and a `(PK)` marker. It also adds a list of relations below the cards. It does not draw a relation graph. If the block has no tables, the addon restores the code block.

### MDX

````markdown
```mdx
# Hello from MDX

The MDX addon compiled this block.
```
````

MDX compiles only the content inside the fenced block. The rest of the page stays plain Markdown. MDX blocks compile and run code in the page, so use them only with trusted documentation. The addon removes unsafe HTML elements, event handlers, unsafe URLs, and `dangerouslySetInnerHTML` props from the rendered output.

### CodeLanguages

The CodeLanguages addon adds syntax highlighting for R, Julia, and MATLAB code blocks. It runs in the browser without an extra package.

````markdown
```r
values <- c(1, 2, 3)
mean(values)
```

```julia
println("hello")
```

```matlab
x = [1 2 3];
disp(mean(x))
```
````

Use `r`, `julia`, `jl`, or `matlab` as the fence language. Inline code with `#!r`, `#!julia`, or `#!matlab` is highlighted too. The addon keeps the block title, line numbers, line wrap, and highlighted lines.

### ChemistryMatrix

The ChemistryMatrix addon renders chemical formulas and matrices with KaTeX and its `mhchem` extension. It uses the same `katex` package as the KaTeX addon.

````markdown
```chem
2H2 + O2 -> 2H2O
```

```matrix
1 & 2 \\
3 & 4
```
````

Use `chem`, `chemistry`, or `mhchem` for chemical formulas. A bare formula is wrapped in `\ce{...}`. You can also write `\ce{...}` or `\pu{...}` commands directly.

Use `matrix` or `matrices` for matrices. Rows without an environment are wrapped in a `bmatrix`. Write `\\` at the end of a row and `&` between columns. A full LaTeX environment, such as `\begin{pmatrix}...\end{pmatrix}`, is rendered as written.

If `katex` is missing, the addon shows the install notice. If the formula or matrix is invalid, the addon restores the source code and logs `[markdown-docs] chemistry-matrix could not render a block`.

### TheoremProofAlgorithm

The TheoremProofAlgorithm addon renders theorem, proof, and algorithm blocks. It uses KaTeX for inline `$...$` and display `$$...$$` math. It uses the same `katex` package as the KaTeX addon.

````markdown
```theorem
For every prime $p > 2$, $p$ is odd.
```

```proof
If $p > 2$ were even, then $p = 2k$ for some $k > 1$.
```

```algorithm
Compute $n!$ by multiplying $1, 2, \ldots, n$.
```
````

Use `theorem` or `teorema` for theorems, `proof` or `prova` for proofs, and `algorithm` or `algoritmo` for algorithms. The block shows a label and keeps line breaks and plain text. Inline math uses `$...$`; display math uses `$$...$$`.

If `katex` is missing, the addon shows the install notice. If the math is invalid, the addon restores the source code and logs `[markdown-docs] theorem-proof-algorithm could not render a block`.

### DiffTerminal

The DiffTerminal addon renders diff blocks and terminal sessions without an extra package.

````markdown
```diff
--- a/app.js
+++ b/app.js
@@ -1,2 +1,2 @@
-const answer = 41;
+const answer = 42;
 console.log(answer);
```

```terminal
$ echo "hello"
hello
$ ls -la
```
````

For diff blocks, added lines have the `hljs-addition` class, removed lines have the `hljs-deletion` class, file and hunk headers have `hljs-meta`, and unchanged lines have `hljs-context`. For terminal blocks, prompt lines get `hljs-prompt` and the command keeps shell highlighting, while output lines get `hljs-output`. Use `terminal`, `shell`, `bash`, `sh`, `zsh`, `console`, or `shellsession` for terminal blocks. Shell scripts without prompts keep normal shell highlighting. The addon keeps the block title, line numbers, line wrap, and highlighted lines.

## draw.io

Write draw.io XML in a fenced `drawio` block, or point the block at a draw.io file in the documentation source with `file="path"`. The block can contain an `<mxfile>` with one or more pages, or a plain `<mxGraphModel>`. Compressed `<diagram>` pages work too.

````markdown
```drawio
<mxGraphModel>
  <root>
    <mxCell id="0" />
    <mxCell id="1" parent="0" />
    <mxCell id="a" value="Docs" style="rounded=1;whiteSpace=wrap;" vertex="1" parent="1">
      <mxGeometry x="40" y="40" width="120" height="50" as="geometry" />
    </mxCell>
    <mxCell id="b" value="Backstage" style="rounded=1;whiteSpace=wrap;" vertex="1" parent="1">
      <mxGeometry x="240" y="40" width="140" height="50" as="geometry" />
    </mxCell>
    <mxCell id="e" value="renders" edge="1" parent="1" source="a" target="b">
      <mxGeometry relative="1" as="geometry" />
    </mxCell>
  </root>
</mxGraphModel>
```
````

````markdown
```drawio file="diagrams/architecture.drawio"
```
````

The addon renders the first page with `@maxgraph/core`. It does not load the draw.io `viewer.min.js` or `viewer-static.min.js` script, and the app does not need a static file from draw.io. Built-in shapes and common draw.io styles render as SVG. Custom stencils, draw.io plugins, and pages after the first page are not rendered. An invalid block or one with no cells restores the source code and logs `[markdown-docs] drawio could not render a block`.

## LikeC4

Write LikeC4 DSL in a fenced `likec4` block, or point it at a LikeC4 file in the documentation source with `file="path"`:

````markdown
```likec4
specification {
  element actor
  element system
  element component
}

model {
  user = actor 'User'
  docs = system 'Docs' {
    plugin = component 'markdown-docs'
  }
  user -> plugin 'opens the Documentation tab'
}

views {
  view index {
    include *
  }
}
```
````

````markdown
```likec4 file="diagrams/architecture.likec4"
```
````

The addon parses the DSL and computes the layout in the browser with `@likec4/language-services`. It then renders one view with `@likec4/diagram`. It needs no LikeC4 CLI, generated model file, or Vite plugin.

- When the block has no `views` block, the addon adds a default `index` view that includes every element.
- When the model has an `index` view, the addon shows it. Otherwise it shows the first view.
- One block renders one view. Put each view you want in its own block.
- Click the diagram to open the LikeC4 browser overlay. Panning and zooming are off.
- An invalid model restores the source code and logs `[markdown-docs] likec4 could not render a block`.

The layout runs in the browser, so a large model takes more time before the diagram appears. The addon uses LikeC4 1.55.0 because that release supports React 18.

## Page-level addons

### CopyCode

CopyCode adds a copy button to every visible code block. It skips blocks hidden by diagram addons. The button tooltip and accessible label are `Copy code`, `Copied`, and `Copy failed`.

The clipboard API needs permission for the page origin. A remote or preview browser can block the write. In that case, the button shows `Copy failed`.

### TextSize

TextSize adds a toolbar button. Each click increases the text size by 10%, from 100% to 150%, then returns to 100%.

## Markdown features without an addon

- GitHub Flavored Markdown is supported by `remark-gfm`, including tables, task lists, and footnotes. Footnotes use `[^1]` and `[^1]: text`.
- Raw HTML is parsed and then sanitized with `rehype-sanitize`.
- Markdown syntax extensions (frontmatter, heading ids, table of contents, abbreviations, definition lists, underline, mark, insert, superscript, subscript, keyboard keys, spoilers, wiki links, attribute lists, critic markup, emoji shortcodes, smart symbols with ordinals and fractions, progress bars, fancy list markers, alphabetical and Roman fancy lists, content tabs, tab blocks, captions, HTML blocks, Markdown inside HTML elements, cards, badges, buttons, clickable task lists, citations and bibliography blocks, cross references, endnotes, ruby readings, text direction, magic links for repository references and mentions, escape all, better emphasis, newline to `<br>`, details blocks, and callout directives) work without an addon. Syntax highlighting for fenced blocks (`title`, `linenos`, `hl_lines`, `linewrap`, `fold`, `codehilite`, `linenums`), inline highlighting with `#!lang`, and tilde fences also work without an addon. See the [Markdown support reference](markdown-support.md).
- File snippets use `--8<-- "path"` on its own line and become highlighted code blocks. A path can select a line range or a named section. Add `| markdown` to transclude Markdown instead, with optional `| b64` to embed local images as data URIs and `| striphtml` to remove HTML comments and event attributes. The backend expands them before rendering. See [Include files (snippets)](markdown-support.md#include-files-snippets).
- Markdown inside HTML elements, citations, cross references, endnotes, ruby readings, text direction, MyST targets and roles, Quarto divs and cross references, image attributes, lazy images, galleries, and iframe, video, audio, SVG, YouTube, and Vimeo embeds also work without an addon. Jupyter `.ipynb` notebooks render their Markdown cells.
- Items that still need work are listed under [Not supported yet](markdown-support.md#not-supported-yet).

## Rendering behavior and errors

The Markdown body renders to sanitized HTML and keeps the `language-*` class on fenced code blocks. Each Content addon finds its blocks by that class.

- Heavy renderers, `mathjax-full`, and `katex` CSS load with a weak dynamic `import()` only when their first block appears. The bundler makes a separate chunk when the package is installed and only warns when it is missing. The renderer packages are optional peer dependencies; see [Install addon libraries](#install-addon-libraries).
- Blocks render one at a time, so one bad block does not stop the others.
- If a renderer fails, the addon removes its output and shows the original code block again.
- The browser console receives `[markdown-docs] <name> could not render a block`.

## Custom addons

A custom addon is a React component that receives `containerRef` and `content`. Content addons should return `null` and change the DOM in `useEffect`.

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

For fenced code blocks, use the exported `useCodeBlocks` helper. It finds the matching block, hides the code, and restores it when rendering fails.

## Related pages

- [Entity annotations reference](entity-annotations.md)
- [See the Documentation tab in the example app](../tutorials/getting-started.md)
- [Use the copy button and text size controls](../how-to/use-copy-code-and-text-size.md)
- [Add diagrams and charts to Markdown](../how-to/use-diagrams-and-charts.md)
- [Add math with KaTeX and MathJax](../how-to/use-math.md)
- [Add admonitions and MDX blocks](../how-to/use-admonitions-and-mdx.md)
- [Create a custom addon](../how-to/create-a-custom-addon.md)
- [Markdown support reference](markdown-support.md)
````
