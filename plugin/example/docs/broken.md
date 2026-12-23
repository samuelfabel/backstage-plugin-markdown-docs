# Broken blocks

One broken block for each addon. Each addon should show the code block again,
write a `[markdown-docs] … could not render a block` warning to the browser
console, and leave nothing else on the page.

## AdditionalDiagrams

```gantt
this is not ::: valid
```

## Mermaid

```mermaid
flowchart LR
  A[unclosed --> B
```

## KaTeX

```math
\frac{1}
```

## PlantUML

```plantuml
@startuml
this is not plantuml
@enduml
```

## D2

```d2
user ->
```

## Graphviz

```dot
digraph G { -> }
```

## Vega-Lite

```vega-lite
{ "mark": }
```

## DBML

```dbml
Table {
  garbage!!
}
```

## draw.io

```drawio
<mxGraphModel><root><mxCell id="0"
```

## LikeC4

```likec4
model {
  user = actor 'User'
```

## Missing diagram files

```drawio file="diagrams/missing.drawio"
```

```likec4 file="diagrams/missing.likec4"
```

## Markmap

Markmap accepts almost any text. This block has no text, so the map would be
empty; the addon counts that as a failure.

```markmap
-
```

## MDX

```mdx
# Bad MDX

<MyComponent>
```

## Structurizr

```structurizr
workspace {
  model {
    user = person
  }
}
```

## Observable Plot

```plot
{ "marks": [
```

## MathJax

```mathjax
\begin{matrix} a
```
