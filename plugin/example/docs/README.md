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

The CopyCode addon adds a button to every code block.

```js
console.log('copy me');
```

## Footnotes

GitHub style footnotes need no addon.[^1]

[^1]: Footnotes come from `remark-gfm`.
