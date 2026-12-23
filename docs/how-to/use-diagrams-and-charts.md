# Add diagrams and charts to Markdown

The plugin renders several diagram and chart blocks directly in the Documentation tab. Each renderer is an addon that loads only when a matching fenced block appears on the page. This guide shows how to install the libraries, write each block, and check the result.

## Install the libraries you need

The addon libraries are optional peer dependencies. Install only the packages for the blocks your docs use. Add the packages to `packages/app/package.json` in `dependencies`, then run `yarn install`. You can also run `yarn workspace app add <packages>` from the app folder.

| Block               | Packages to install                                   |
| ------------------- | ----------------------------------------------------- |
| Mermaid             | `mermaid`                                             |
| Additional diagrams | `mermaid`                                             |
| PlantUML            | `plantuml-encoder`                                    |
| D2                  | `@d2lang/d2`                                          |
| Graphviz            | `@viz-js/viz`                                         |
| Vega and Vega-Lite  | `vega`, `vega-embed`, `vega-lite`                     |
| Observable Plot     | `@observablehq/plot`                                  |
| Structurizr         | None                                                  |
| draw.io             | `@maxgraph/core`, `pako`                              |
| LikeC4              | `@likec4/language-services`, `@likec4/diagram` 1.55.0 |
| Markmap             | `@markmap/parse`, `@markmap/view`                     |
| DBML                | `@dbml/core`                                          |

For example, to use Mermaid and D2:

```sh
yarn workspace app add mermaid @d2lang/d2
```

If a library is missing, the app still builds. The block keeps its source code visible and shows a notice with the install command. The browser console also logs `[markdown-docs] <name> could not render a block`.

## Mermaid

Use a fenced block with the `mermaid` language:

````markdown
```mermaid
flowchart LR
  A[Catalog entity] --> B[markdown-docs]
```
````

Mermaid renders the diagram as SVG. The addon uses `securityLevel: 'strict'`. If Mermaid returns its error picture, the addon shows the source code again.

## Additional diagrams

Use `gantt` or `gantt-chart` for a Gantt chart, `class`, `class-diagram`, or `classdiagram` for a class diagram, and `sequence`, `sequence-diagram`, or `sequencediagram` for a sequence diagram:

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

The addon uses Mermaid. Write only the diagram body, or add the Mermaid header (`gantt`, `classDiagram`, `sequenceDiagram`) yourself. If the diagram is invalid, the addon shows the source code again.

## PlantUML

Use a fenced block with the `plantuml` or `puml` language:

````markdown
```plantuml
@startuml
Alice -> Bob: Request
Bob --> Alice: Response
@enduml
```
````

PlantUML needs a Java server. The default server is `https://www.plantuml.com/plantuml`.

To use another server, edit `PLANTUML_SERVER` in the frontend addon file:

- In this repository: `plugin/frontend/src/addons/PlantUMLAddon.tsx`.
- In a Backstage app with copied plugin folders: `plugins/markdown-docs/src/addons/PlantUMLAddon.tsx`.

Change the constant and restart the app:

```ts
export const PLANTUML_SERVER = 'https://plantuml.example.com/plantuml';
```

The addon fetches the SVG to detect error pictures. If your server does not send CORS headers, the browser cannot read the response, so the addon shows the image directly. A syntax error or a server error restores the source code.

## D2

Use a fenced block with the `d2` language:

````markdown
```d2
user -> plugin: opens tab
plugin -> backend: /content
```
````

D2 renders locally in the browser as SVG. Small diagrams keep their native width, capped at the page width.

## Graphviz

Use `dot` or `graphviz` as the fence language:

````markdown
```dot
digraph G {
  rankdir=LR;
  entity -> tree -> content;
}
```
````

Graphviz renders locally with `@viz-js/viz`.

## Vega and Vega-Lite

Use `vega` or `vega-lite` as the fence language. The block must contain valid JSON:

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

The addon renders with `vega-embed`, uses the SVG renderer, and hides the embed actions. Vega needs the `vega` and `vega-lite` packages as well as `vega-embed`.

## Observable Plot

Use `plot` or `observable-plot` as the fence language. The block contains JSON in the plotdown shape:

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

Top-level keys are `Plot.plot` options. `data` maps data set names to arrays or `{ "csv": "..." }`; a top-level array is default data. Each `marks` entry names a Plot mark in `mark`. A `transform` array lists transforms such as `filter`, `stackY`, or `groupX`. The addon converts the JSON and renders with `@observablehq/plot`. Invalid JSON or unknown names restore the source code.

## Structurizr

Use `structurizr` as the fence language. The addon parses a browser-side subset of Structurizr DSL and renders SVG:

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

It supports `person`, `softwareSystem`, `container`, and `component` elements, nested declarations, and relationships. It renders `systemContext`, `container`, `component`, and `systemLandscape` views. `include` and `exclude` accept `*`, element ids, and basic `element.type==...` filters. `autoLayout` is accepted and ignored. A block with several views renders them stacked. It needs no package, CLI, or server.

## Markmap

Use a fenced block with the `markmap` language:

````markdown
```markmap
# markdown-docs
## Frontend
### Addons
## Backend
```
````

Markmap turns headings and list items into mind-map nodes. Other text does not create nodes. If the block has no nodes, the addon shows the source code again.

## DBML

Use a fenced block with the `dbml` language:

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

DBML renders one card per table with field names, types, and a `(PK)` marker. It also lists relations below the cards. It does not draw a relation graph. If the block has no tables, the addon restores the source code.

## draw.io

Use the `drawio` fence. Put draw.io XML in the block, or use `file="path"` to point at a draw.io file in the documentation source. The addon accepts an `<mxfile>` with one page, or a plain `<mxGraphModel>`. Compressed pages work too.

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

To render a file from the documentation repository, leave the block empty and add the `file` option:

````markdown
```drawio file="diagrams/architecture.drawio"
```
````

The path works like a snippet path: a relative path resolves from the Markdown file folder, and a leading `/` resolves from the documentation source root. The backend reads the file and puts its text in the block before the addon runs. A missing file, a path that leaves the source, a binary file, or a file above 256 KB shows an error box.

The addon renders the diagram with `@maxgraph/core`. It does not need the draw.io static viewer file (`viewer.min.js` or `viewer-static.min.js`). The first page of a multi-page file is shown. Built-in shapes and common styles render; custom stencils and draw.io plugins do not. If the XML is invalid, the source code shows again.

## LikeC4

Use the `likec4` fence. The block contains LikeC4 DSL with `specification`, `model`, and optionally `views`, or it points at a file in the documentation source:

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

The `file` option uses the same path rules as draw.io: relative to the Markdown file, or from the source root with a leading `/`. A missing or unsafe file shows an error box.

If the block has no `views` block, the addon adds an `index` view with `include *`. It renders `index` when it exists, otherwise the first view. One block shows one view. Put each extra view in its own block.

The addon parses the DSL and computes the layout in the browser with `@likec4/language-services`, then shows the view with `@likec4/diagram`. It needs no LikeC4 CLI, generated model, or build step. Click the diagram to open the LikeC4 browser overlay. If the DSL is invalid, the source code shows again.

## Check that the blocks work

1. Start the app in `example-app` with `yarn start`.
2. Open the `markdown-docs-demo` entity and select the **Documentation** tab.
3. Open `README.md`. It has valid blocks for the diagram and chart addons, including additional diagrams, DBML, draw.io, LikeC4, Structurizr, and Observable Plot.
4. Open `broken.md`. It has invalid blocks for the addons, including an additional diagram, draw.io, and LikeC4. Each invalid block must show its code again and write a warning to the browser console.
5. Open `setup.md` and then return to `README.md`. The old diagrams from `setup.md` must disappear.

The addons render blocks one at a time. A failure in one block does not stop the other blocks on the same page.

For the syntax reference and behavior details of every addon, see the [built-in addons reference](../reference/addons.md).

## Related pages

- [Built-in addons reference](../reference/addons.md)
- [Add math with KaTeX and MathJax](use-math.md)
- [Install the plugin in a Backstage app](install-in-backstage-app.md)
