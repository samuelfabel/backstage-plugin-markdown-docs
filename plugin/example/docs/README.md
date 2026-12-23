# markdown-docs demo

One block for each addon. Inline math works too: $a^2 + b^2 = c^2$.

## Mermaid

```mermaid
flowchart LR
  A[Catalog entity] --> B[markdown-docs]
  B --> C[Diagram addons]
```

## Additional diagrams

Gantt chart, bare body:

```gantt
title Plan
dateFormat YYYY-MM-DD
section Work
Task :a1, 2024-01-01, 3d
```

Gantt chart, full Mermaid header:

```gantt
gantt
title Full Plan
dateFormat YYYY-MM-DD
section Work
Task :a2, 2024-02-01, 4d
```

Class diagram, bare body:

```class
class Animal {
  +String name
  +eat()
}
```

Class diagram, full Mermaid header:

```class
classDiagram
class Vehicle {
  +String model
  +drive()
}
```

Sequence diagram, bare body:

```sequence
Alice->>Bob: Hello
```

Sequence diagram, full Mermaid header:

```sequence
sequenceDiagram
Carol->>Dave: Full Hello
```

## KaTeX

```math
e^{i\pi} + 1 = 0
```

## Chemistry and matrix

```chem
2H2 + O2 -> 2H2O
```

```matrix
1 & 2 \\
3 & 4
```

## Theorems, proofs, and algorithms

```theorem
For every prime $p > 2$, $p$ is odd.
```

```proof
If $p > 2$ were even, then $p = 2k$ for some $k > 1$.
```

```algorithm
Compute $n!$ by multiplying $1, 2, \ldots, n$.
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

## Code annotations

```ts
const answer = 42; // (1)
console.log(answer); // (2)
```

1. Set the value.
2. Print it.

## Snippets

Include a file from the documentation source as highlighted code:

--8<-- "snippet-example.ts"

## Block directives

/// tab | First tab
Content from the first tab.
///

/// tab | Second tab
Content from the **second** tab.
///

/// html | div.demo-box [ title = "Demo box" ]
Markdown works inside **HTML blocks**.
///

| Addon | Status |
| ----- | ------ |
| Mermaid | Ready |

/// caption
Addon status table
///

## Cards, badges, buttons, and checklists

/// card | Documentation card
Card body with **Markdown** and a badge [!badge New].
///

/// card | Checklist card
- [ ] First task
- [x] Second task
///

[!badge Stable]{.success} [!badge Warning]{.warning} [!badge Error]{.danger}

[Docs button](https://backstage.io/docs){.md-button}

[!button--primary Primary button](https://backstage.io/docs)

- [ ] Clickable task
- [x] Done task

## Citations, cross references, ruby, and direction {: #citations}

A citation appears here [@doe2020] and another one [@smith2021, p. 42].

See [#citations] for this section.

Phonetic ruby: [漢字]{ruby=かんじ}.

Right-to-left text: [مرحبا]{dir=rtl}.

هذا نص عربي.

/// bibliography | References
[@doe2020]: Doe, J. *Markdown Notes*. 2020.
[@smith2021]: Smith, A. *Docs Guide*. 2021.
///

/// endnotes | Endnotes
///

A paragraph after the endnotes marker.

## Markdown syntax extensions

Inline: ==highlight==, x^2^, H~2~O, ^^inserted^^, ++ctrl+alt+del++, ||spoiler||, and a [[setup|wiki link]].

HTML is short for Hyper Text Markup Language.

[tagged text]{.underline}

Term
: Definition text

[=60% "Progress"]

\*[HTML]: Hyper Text Markup Language

[TOC]

## Extended Markdown syntax

Smart symbols: 1st, 2nd, 1/2, 3/4, and c/o Ada.

Repository links: acme/docs#12 and acme/docs!7, mentions @octocat and @octocat/docs.

Escaped text: \W\e\ \c\a\n\ \e\s\c\a\p\e\ and \*not italic\*.

Better emphasis: *I'm italic. **I'm bold and italic.** I'm also italic.*

<div class="markdown-docs-md-html" markdown="1">
HTML block with **Markdown** and *emphasis*.
</div>

<p markdown="1">Inline *Markdown* in HTML.</p>

<div markdown="span"># *Not* a header</div>

Line one
Line two

a. Alpha one
b. Alpha two

Roman list:

i. Roman one
ii. Roman two

## Math and diagrams without an addon

MathML inline: <math><mrow><msup><mi>x</mi><mn>2</mn></msup><mo>+</mo><mn>1</mn></mrow></math> stays native.

MathML block:

```mathml
<math display="block"><mfrac><mrow><mi>a</mi><mo>+</mo><mi>b</mi></mrow><mn>2</mn></mfrac></math>
```

AsciiMath block:

```asciimath
sqrt(x^2 + y^2)
```

TeX delimiters: \(a^2 + b^2 = c^2\) and display:

\[
\frac{a}{b}
\]

Kroki graph:

```kroki-graphviz
digraph G {
  a -> b;
}
```

## Structurizr

```structurizr
workspace {
  model {
    user = person "User" "Reads documentation"
    docs = softwareSystem "markdown-docs" "Markdown viewer" {
      plugin = container "Frontend plugin" "Renders Markdown"
      backend = container "Backend plugin" "Loads files"
    }
    user -> plugin "opens Documentation tab"
    plugin -> backend "requests content" "HTTPS"
  }
  views {
    systemContext docs context "System context" {
      include *
      autoLayout
    }
    container docs containers "Container view" {
      include *
      autoLayout
    }
  }
}
```

## Observable Plot

```plot
{
  "title": "Docs by team",
  "width": 420,
  "height": 240,
  "x": { "label": "Team" },
  "y": { "label": "Docs", "grid": true },
  "data": {
    "teams": [
      { "team": "Alpha", "docs": 4 },
      { "team": "Beta", "docs": 7 },
      { "team": "Gamma", "docs": 5 }
    ]
  },
  "marks": [
    { "mark": "barY", "data": "teams", "x": "team", "y": "docs", "fill": "team" },
    { "mark": "ruleY", "data": [0] }
  ]
}
```

## Footnotes

GitHub style footnotes need no addon.[^1]

[^1]: Footnotes come from `remark-gfm`.
