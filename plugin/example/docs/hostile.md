# Hostile addon inputs

Each block below contains unsafe links, scripts, event handlers, or embedded
objects. Each addon must keep the safe content and remove the unsafe content.

## MathJax

```mathjax
\href{javascript:window.__xss.push('mathjax-link')}{click} \href{https://example.com/mathjax}{safe link} \style{background:url(javascript:window.__xss.push('mathjax-style'));color:red}{x}
```

## Graphviz

```dot
digraph G {
  rankdir=LR;
  safe [label="Safe graph node", URL="https://example.com/graphviz"];
  bad [label="Bad graph node", URL="javascript:window.__xss.push('graphviz-link')"];
  badimage [label="Image graph node", image="data:image/svg+xml;base64,PHN2Zy8+"];
  safe -> bad;
}
```

## Mermaid

```mermaid
flowchart LR
  A[Safe mermaid node] --> B[Bad mermaid node]
  C["<img src=x onerror=window.__xss.push('mermaid-img')>"]
  A --> C
  click A "https://example.com/mermaid"
  click B "javascript:window.__xss.push('mermaid-link')"
```

## MDX

```mdx
# Safe MDX heading

<script>window.__xss.push('mdx-script')</script>

<img
  src="data:image/png;base64,AAAA"
  alt="safe mdx image"
  onError={() => window.__xss.push('mdx-img')}
/>

<img src="data:image/svg+xml;base64,PHN2Zy8+" alt="bad mdx image" />

<a href="javascript:window.__xss.push('mdx-link')">bad mdx link</a>

<a href="data:text/html;base64,PHNjcmlwdD4=">bad data link</a>

<img src="data:text/html;base64,PHNjcmlwdD4=" alt="bad data image" />

<a href="https://example.com/mdx">safe mdx link</a>

<div style={{ backgroundImage: 'url(https://example.com/mdx-bg.png)' }}>
  styled mdx
</div>

<style>@import url("https://example.com/mdx.css");</style>

<iframe src="https://example.com/embed"></iframe>

<svg onLoad={() => window.__xss.push('mdx-svg')}>
  <circle r="5" />
</svg>

<div
  dangerouslySetInnerHTML={{
    __html:
      '<img src="https://example.invalid/mdx-html.png" onerror="window.__xss.push(\'mdx-html\')">',
  }}
/>
```
