# markdown-docs demo

One block for each addon. Inline math works too: $a^2 + b^2 = c^2$.

## Mermaid

```mermaid
flowchart LR
  A[Catalog entity] --> B[markdown-docs]
  B --> C[Diagram addons]
```

## KaTeX

```math
e^{i\pi} + 1 = 0
```

## PlantUML

```plantuml
@startuml
Alice -> Bob: Request
Bob --> Alice: Response
@enduml
```

## D2

```d2
user -> plugin: opens tab
plugin -> backend: /content
```

## Graphviz

```dot
digraph G {
  rankdir=LR;
  entity -> tree -> content;
}
```

## Vega-Lite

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

## draw.io

```drawio
<mxfile>
  <diagram id="demo" name="Demo">
    <mxGraphModel>
      <root>
        <mxCell id="0" />
        <mxCell id="1" parent="0" />
        <mxCell id="docs" value="Docs folder" style="rounded=1;whiteSpace=wrap;fillColor=#dae8fc;strokeColor=#6c8ebf;" vertex="1" parent="1">
          <mxGeometry x="40" y="40" width="130" height="50" as="geometry" />
        </mxCell>
        <mxCell id="app" value="Backstage" style="rounded=1;whiteSpace=wrap;fillColor=#d5e8d4;strokeColor=#82b366;" vertex="1" parent="1">
          <mxGeometry x="250" y="40" width="140" height="50" as="geometry" />
        </mxCell>
        <mxCell id="edge" value="renders" style="edgeStyle=orthogonalEdgeStyle;" edge="1" parent="1" source="docs" target="app">
          <mxGeometry relative="1" as="geometry" />
        </mxCell>
      </root>
    </mxGraphModel>
  </diagram>
</mxfile>
```

## LikeC4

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

## Markmap

```markmap
# markdown-docs
## Frontend
### Addons
### MarkdownBody
## Backend
### /tree
### /content
```

## DBML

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

## Admonitions

!!! tip "MkDocs style"

This text is the body of the tip box.

> [!WARNING]
> This text is the body of the warning box.

## MDX

```mdx
# Hello from MDX

The MDX addon compiled this block.
```

## Code block

The CopyCode addon adds a button to every code block. Highlighted code uses `hljs-*` classes.

```js title="demo.js" linenos hl_lines="2"
const message = 'copy me';
console.log(message);
```

Inline highlighting works too: `#!js const a = 1`.

## Markdown syntax extensions

Inline: ==highlight==, x^2^, H~2~O, ^^inserted^^, ++ctrl+alt+del++, ||spoiler||, and a [[setup|wiki link]].

HTML is short for Hyper Text Markup Language.

[tagged text]{.underline}

Term
: Definition text

[=60% "Progress"]

\*[HTML]: Hyper Text Markup Language

[TOC]

## Footnotes

GitHub style footnotes need no addon.[^1]

[^1]: Footnotes come from `remark-gfm`.
