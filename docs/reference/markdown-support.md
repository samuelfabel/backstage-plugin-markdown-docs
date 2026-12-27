# Markdown support reference

This page describes how the plugin renders Markdown. The Markdown body uses `unified` with `remark` and `rehype` plugins. Addons run after the Markdown becomes HTML.

## Files and pages

- A documentation source lists files ending in `.md`, `.mdx`, or `.ipynb`.
- The plugin opens `README.md` first when it exists. Otherwise it opens the first file in sorted order.
- The file list appears on the left when the source has more than one file. A single-file source has no file list.
- File names in the list are paths relative to the source folder, for example `guides/setup.md`.
- `.mdx` files are listed and read like `.md` files. Compilation of MDX happens only inside a fenced `mdx` block with the MDX addon.
- A `.ipynb` notebook is listed like a Markdown file. Its Markdown cells render as one page, and cell attachments referenced as `attachment:name` become inline images. Code cells do not render.

## Basic Markdown

The plugin renders standard Markdown: headings, paragraphs, links, images, lists, blockquotes, inline code, and fenced code blocks.

The page style adds borders to tables and blockquotes, padding to code blocks, and a maximum width of 100% to images. Images also keep their aspect ratio when the page scales them.

The plugin does not rewrite links or image paths inside Markdown files. Use URLs or paths that work from the Backstage page URL.

## GitHub Flavored Markdown

The plugin enables `remark-gfm`. This adds:

- Tables, including column alignment.
- Task lists with `- [ ]` and `- [x]`. The checkboxes are clickable in the page.
- Strikethrough with `~~text~~`.
- Autolink literals.
- Footnotes with `[^1]` and `[^1]: text`. Footnotes render as an endnotes list at the end of the page by default. Add a `/// endnotes | Endnotes` marker to move that list to the marker position.

Footnotes need no addon.

Example table:

```markdown
| Column | Value |
| ------ | ----- |
| Owner  | team  |
```

## Raw HTML

Raw HTML is parsed and then sanitized with `rehype-sanitize`. The sanitizer uses the default schema with small changes: it keeps `className` and `data-*` attributes on all elements (the addons need the `language-*` class on `code` elements), adds the `u`, `progress`, `label`, and semantic HTML5 tags such as `section` and `article`, and keeps heading `id` values without a prefix so table-of-contents and anchor links work.

Unsafe HTML is removed by the sanitizer. Scripts, event handlers, and `style` attributes are removed. The sanitizer keeps `iframe`, `video`, `audio`, `source`, `track`, and safe SVG elements with a small set of attributes, so you can embed media. Do not rely on custom attributes in Markdown files.

Addon output goes through the same allowlist policy before it enters the page. Rendered diagrams, charts, and math cannot add scripts, event handlers, embedded objects, or unsafe `javascript:`, `vbscript:`, and `data:` URLs. SVG `<style>` content is kept only inside SVG, and `@import` rules and external `url()` values are removed.

## Fenced code blocks

Fenced code blocks use backticks or tildes (```js, ~~~python). The renderer keeps the `language-\*`class on the`code` element. Each Content addon finds its blocks by that class.

- Known addon languages become rendered diagrams, math, or other output. The AdditionalDiagrams addon renders `gantt` and `gantt-chart` blocks, `class`, `class-diagram`, and `classdiagram` blocks, and `sequence`, `sequence-diagram`, and `sequencediagram` blocks with Mermaid.
- `mathml` and `mml` blocks pass raw MathML through. `asciimath` and `am` blocks convert AsciiMath to MathML. `kroki-<type>` blocks embed a diagram image from Kroki. `iframe`, `video`, `audio`, `svg`, `youtube`, and `vimeo` blocks embed media. These need no addon.
- Unknown languages stay as normal code blocks.
- `structurizr` blocks render Structurizr DSL diagrams with the Structurizr addon. `plot` and `observable-plot` blocks render Observable Plot charts with the Plot addon. `drawio` and `likec4` blocks render draw.io diagrams and LikeC4 views with the draw.io and LikeC4 addons. Both accept a `file="path"` option to read the diagram from a file in the documentation source. `mathjax` blocks render full TeX with the MathJax addon.
- The CopyCode addon adds a copy button to visible code blocks.

### Code highlighting

A built-in highlighter marks up common languages with `hljs-*` classes. It has no extra package and no build step. Supported language names include:

- JavaScript and TypeScript (`js`, `javascript`, `jsx`, `mjs`, `cjs`, `ts`, `typescript`, `tsx`).
- Python (`python`, `py`).
- HTML and XML (`html`, `xml`, `svg`, `vue`), CSS (`css`, `scss`, `sass`, `less`).
- JSON, YAML (`yaml`, `yml`), and SQL.
- Other C-like languages: Java, C, C++, C#, Go, Rust, Swift, Kotlin, PHP, Scala, Dart, and Groovy.

A language without highlighting rules stays as plain text. The CodeLanguages addon adds highlighting for R (`r`), Julia (`julia`, `jl`), and MATLAB (`matlab`). The DiffTerminal addon adds highlighting for diff (`diff`, `patch`) and terminal (`terminal`, `shell`, `bash`, `sh`, `zsh`, `console`, `shellsession`) blocks. The content is always escaped, so HTML inside a code block can never become page markup. Unknown languages keep the same title, line number, and line highlight options.

Options use the `pymdownx.highlight` and `superfences` style in the fence info string:

| Option          | Example                                         | Result                                                 |
| --------------- | ----------------------------------------------- | ------------------------------------------------------ |
| Title           | ` ```js title="app.js" `                        | Title bar above the code block                         |
| Line numbers    | ` ```js linenos ` or `line_numbers`, `linenums` | Line number column                                     |
| Highlight lines | ` ```js hl_lines="1 3-4" `                      | Marked rows (class `hl`)                               |
| Line wrap       | ` ```js linewrap `                              | Long lines wrap at the page width                      |
| CodeHilite      | ` ```js codehilite `                            | Adds the `codehilite` class to the `pre` element       |
| Fold            | ` ```js fold ` or ` ```js fold="5" `            | Shows the first 10 lines (or 5) with a Show all toggle |

You can also add the options with an attribute list after the block. This matches the Python-Markdown `codehilite` and `attr_list` style:

````markdown
```python
def greet(name):
    return f"Hello {name}"
```

{: .codehilite .linenums hl_lines="2"}
````

The `pre` element gets the `codehilite`, `linenums`, and `linenos` classes. Line numbers use CSS counters. They stay out of the copied text.

### Code folding

Add `fold` to the fence info string to fold a long code block. By default the block shows the first 10 lines and a `Show all` toggle below the code reveals the rest. Use `fold="N"` or `fold=N` to show N lines instead. You can also add `fold` or `fold="N"` in an attribute list after the block, for example `{: fold="5" }`. `collapse` is an alias for `fold`.

A block with N lines or fewer stays open and has no toggle. `fold="0"` disables folding. The folded toggle also works on blocks with a title, line numbers, and highlighted lines.

### Code annotations

A code block followed by an ordered list becomes an annotated block. Add a marker such as `# (1)` or `// (1)` to the end of a code line. The number must match the position of an item in the ordered list that follows the block. The marker comment is removed from the code. A badge shows in its place. The list is rendered below the code block.

Supported comment prefixes at the end of a line: `#`, `//`, `--`, `%`, and `;`. HTML-style comments are not supported.

````markdown
```ts
const answer = 42; // (1)
console.log(answer); // (2)
```

1. Set the value.
2. Print it.
````

If the markers do not match the list, the block stays as normal Markdown and the marker text remains in the code.

### Inline highlighting

Use `pymdownx.inlinehilite` style inside an inline code span:

```markdown
Inline `#!js const a = 1` is highlighted.
```

A plain inline code span without `#!` stays plain.

## Include files (snippets)

A line with `--8<-- "path"` includes the content of a file from the documentation source. The file content becomes a fenced code block, so the existing highlighter adds colors based on the file extension.

```markdown
--8<-- "snippet-example.ts"
```

### Select lines or a named section

Append a selection to the path:

| Directive                | Result                        |
| ------------------------ | ----------------------------- |
| `--8<-- "file.ts"`       | The whole file.               |
| `--8<-- "file.ts:2:4"`   | Lines 2 through 4, inclusive. |
| `--8<-- "file.ts:setup"` | The named section `setup`.    |

For one line, use the same number for the start and end, for example `file.ts:3:3`. Line numbers start at 1 and count physical lines in the file. For a named section, put a start and end marker around the lines in the source file. A comment line works:

```ts
// --8<-- [start:setup]
const setup = true;
// --8<-- [end:setup]
```

The marker lines are removed from the output. A section name starts with a letter and uses only letters, digits, `_`, and `-`. The section must have a start and an end marker.

Path resolution rules:

- A path without a leading `/` resolves from the folder of the Markdown file that contains the directive. For example, in `guides/setup.md`, `--8<-- "code.ts"` reads `guides/code.ts`.
- A path with a leading `/` resolves from the documentation source root. For example, `--8<-- "/shared/values.ts"` reads `shared/values.ts` from the source root.
- The documentation source root is the folder from `markdown-docs/source`, the source tree for a remote repository, or the folder of a single local Markdown file. A leading `/` never points to the filesystem root.
- A path that leaves the source root is rejected. This includes `..` traversal and symbolic links that point outside the folder.

Limits and errors:

- Each included file can be at most 256 KB.
- Only text files are allowed. Binary files and files that are too large show an error box in the page.
- A missing file, an invalid path, or an unsupported source shows an error box in the page. The rest of the document still renders.
- A bad line number, a line end before the start, a range outside the file, a missing section, or a section without an end marker shows an error box in the page.
- The included text always stays as a code block. A Markdown file is not rendered as Markdown and snippet directives inside an included file do not run, so includes cannot recurse.
- A directive inside a normal fenced code block is ignored, so you can show the syntax in examples.
- Snippets need a documentation folder or a file tree. A single remote Markdown file cannot include snippets.

The backend expands the directives in `GET /api/markdown-docs/content` before the Markdown renderer runs. The page uses the same highlighter, CopyCode addon, and code block styles as a normal fenced block.

### Diagram files

A `drawio` or `likec4` fenced block can point at a file in the documentation source with a `file` option. The backend reads the file and inserts its text as the block content before the addon runs:

````markdown
```drawio file="diagrams/architecture.drawio"
```

```likec4 file="/shared/architecture.likec4"
```
````

The path rules are the same as snippets: a relative path resolves from the folder of the Markdown file, and a leading `/` resolves from the documentation source root. The 256 KB limit and the rejection of paths outside the source also apply. A missing or unsafe file shows an error box in place of the block and keeps the rest of the page.

### Transclude Markdown and filters

Add `| markdown` after the path to insert the file as Markdown instead of a code block. The page renders the included Markdown, and snippet directives inside it run relative to the included file. Nesting stops at 8 levels. A file that includes itself shows an error box.

```markdown
--8<-- "guides/partial.md" | markdown
```

Relative links, images, and raw HTML `href` and `src` values in the included file are converted to paths relative to the host document, so they keep working after insertion.

Filters combine with `|`:

| Filter      | Effect                                                                                                                                                                                                                                                                                              |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `markdown`  | Transclude the file as Markdown instead of a code block.                                                                                                                                                                                                                                            |
| `b64`       | Embed relative images in the transcluded Markdown as `data:` URIs. Supports PNG, JPEG, GIF, and WebP images up to 256 KB. External URLs and `data:` URIs stay unchanged. SVG images are not embedded: an SVG keeps its original reference and shows an error box after the included content. A missing, unsafe, or too large image also keeps its original reference and shows an error box. |
| `striphtml` | Remove HTML comments and `on*` attributes from the transcluded Markdown.                                                                                                                                                                                                                            |

`b64` and `striphtml` need the `markdown` filter. An unknown filter shows an error box. Without `markdown`, included text still stays as a code block.

```markdown
--8<-- "partial.md" | markdown | b64 | striphtml
```

## Math

Display math uses a fenced block with `math`, `katex`, `latex`, or `tex`. Inline math uses `$...$`. The ChemistryMatrix addon adds `chem`, `chemistry`, and `mhchem` blocks for chemical formulas, and `matrix` and `matrices` blocks for matrices. It uses `katex` and its `mhchem` extension. The TheoremProofAlgorithm addon adds `theorem`, `teorema`, `proof`, `prova`, `algorithm`, and `algoritmo` blocks with inline and display math. The MathJax addon adds `mathjax` blocks for full TeX, including environments such as `align`. Details are in [Add math with KaTeX and MathJax](../how-to/use-math.md) and the [built-in addons reference](addons.md).

### Math without an addon

MathML works without an addon. Raw `<math>` elements stay in the sanitized HTML, and a `mathml` or `mml` fenced block passes MathML through. An `asciimath` or `am` fenced block converts AsciiMath to MathML.

TeX math delimiters also convert to MathML without an addon. Inline math uses `\(...\)`, and display math uses `\[...\]` or `$$...$$`. The supported TeX subset includes groups, superscripts and subscripts, `\frac`, `\sqrt`, `\text`, `\mathrm`, `\mathbf`, `\mathit`, Greek letters, common operators, and spaces. Delimiters and blocks inside code spans or fenced code stay as code.

````markdown
Raw MathML: <math><msup><mi>x</mi><mn>2</mn></msup></math>

```mathml
<math display="block"><mfrac><mn>1</mn><mn>2</mn></mfrac></math>
```
````

```asciimath
sqrt(x^2 + y^2)
```

Inline TeX: \(a^2 + b^2 = c^2\)

````

## Kroki diagrams

A fenced block with `kroki-<type>` asks Kroki for a diagram image. For example, `kroki-graphviz`, `kroki-mermaid`, or `kroki-plantuml`. The renderer compresses the source with deflate, encodes it with URL-safe base64, and inserts an `<img>` that points to `https://kroki.io/<type>/svg/<encoded>`. The diagram renders when the browser can reach Kroki. The block needs no addon.

```markdown
```kroki-graphviz
digraph G {
  a -> b;
}
````

````

## Slides with Marp

Add `marp: true` to the YAML frontmatter to render a Marp slide deck. A line with `---` starts a new slide. Each slide becomes a `<section class="markdown-docs-slide">` inside a `.markdown-docs-slides` wrapper. A `<!-- _class: lead -->` directive adds classes to the current slide, and a `<!-- class: dark -->` directive adds classes to the current and later slides. A `---` line inside a fenced code block does not split a slide. Without `marp: true`, `---` stays a horizontal rule.

```markdown
---
marp: true
---

# Slide one

---

<!-- _class: lead -->

# Slide two
````

## Admonitions and MDX

Admonitions use `!!! type "Title"`, `> [!TYPE]`, or block directives such as `:::{note}` and `/// admonition | Title`. MDX uses a fenced `mdx` block. Details are in [Add admonitions and MDX blocks](../how-to/use-admonitions-and-mdx.md).

## Block directives

Block directives use `/// name | argument` and end with `///`. Indentation shared by all body lines is removed, and blocks can nest.

### Tab blocks

`/// tab | Title` creates one content tab. Consecutive tab blocks group into one tab set, like the `=== "Title"` content tabs. Add options on the first lines of the block: `select: true` selects the tab by default, and `new: true` starts a new tab group.

````markdown
/// tab | Python

```python
print("hi")
```
````

///

/// tab | JavaScript
select: true

```js
console.log('hi');
```

///

````

### Captions

`/// caption` directly after a block wraps that block in a `<figure>` and adds a `<figcaption>`. Caption content is Markdown. Multiple captions nest figures. Use `/// caption | <` to put the caption before the block.

```markdown
![Logo](logo.png)

/// caption
Fruit **count**
///
````

### HTML blocks

`/// html | tag .class #id [ attr = value ]` wraps Markdown in that HTML element. Selector syntax accepts classes, an ID, and bracket attributes. Event attributes and `style` are removed, and the sanitizer removes unsafe HTML.

```markdown
/// html | div.callout-box #custom [ title = "Info" ]
Markdown **inside** a div.
///
```

## Syntax extensions

The plugin adds these Markdown and MkDocs style features in `MarkdownBody`. No extra package is needed.

| Feature             | Syntax                                                                        | Result                                                 |
| ------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------ | ------------------------------------------ |
| Frontmatter         | `---` YAML or `+++` TOML block at the top                                     | Hidden from the page                                   |
| Heading ids         | Any heading                                                                   | Stable `id` from the heading text                      |
| Table of contents   | `[TOC]`, `[[TOC]]`, or `[[_TOC_]]` on its own line                            | Nested list of links to the headings                   |
| Abbreviations       | `*[HTML]: Hyper Text Markup Language`                                         | Uses become `<abbr title="...">`                       |
| Definition lists    | Term line, then `: definition`                                                | `<dl>`, `<dt>`, and `<dd>`                             |
| Underline           | `[text]{.underline}`                                                          | Underlined text                                        |
| Mark                | `==text==`                                                                    | `<mark>` highlight                                     |
| Insert              | `^^text^^`                                                                    | `<ins>` element                                        |
| Superscript         | `^2^`                                                                         | `<sup>` element                                        |
| Subscript           | `~2~`                                                                         | `<sub>` element                                        |
| Keyboard keys       | `++ctrl+alt+del++`                                                            | `<kbd>` elements                                       |
| Spoiler             | `\|\|text\|\|`                                                                | Text hidden until hover                                |
| Wiki links          | `[[Page]]` or `[[Page\|Label]]`                                               | Link to `Page` with the label                          |
| Inline attributes   | `[text]{.class #id}`                                                          | `<span>` with the attributes                           |
| Attribute lists     | `{: #id .class}` after a block, or at the end of a heading                    | Attributes on that block                               |
| Critic markup       | `{++add++}`, `{--drop--}`, `{==mark==}`, `{~~old~>new~~}`, `{>>note<<}`       | Inline change markup                                   |
| Emoji shortcodes    | `:smile:`, `:rocket:`, `:warning:`                                            | Unicode emoji                                          |
| Smart symbols       | `(tm)`, `(c)`, `(r)`, `+/-`, `-->`, `<--`, `<-->`, `=/=`, `c/o`, `1/2`, `1st` | Unicode symbols and superscript ordinals               |
| Progress bar        | `[=60% "Label"]`                                                              | `<progress>` element                                   |
| Fancy lists         | `1)`, `#.`, `a.`, `A)`, `i.`, and `iv.` ordered markers                       | Ordered list with `type` attribute                     |
| Details blocks      | `/// details \| Title` and `:::{details}` blocks                              | `<details>` and `<summary>`                            |
| Callout directives  | `:::{note}`, `:::{warning}`, `{.callout-tip}`, and `/// admonition \| Title`  | Same boxes as the Admonitions addon                    |
| Content tabs        | `=== "Title"` with the content indented by 4 spaces                           | Tabs that group code blocks or content                 |
| Tab blocks          | `/// tab                                                                      | Title` blocks                                          | Same tabs as content tabs                  |
| Captions            | `/// caption` after a block                                                   | `<figure>` with `<figcaption>`                         |
| HTML blocks         | `/// html                                                                     | div .class #id [ attr = value ]`                       | Wraps Markdown in that element             |
| Cards               | `/// card                                                                     | Title` blocks, grouped into a grid                     | Card panels with a title and Markdown body |
| Badges              | `[!badge Text]` or `[!badge Text]{.success}`                                  | Inline badge with a variant                            |
| Buttons             | `[Label](url){.md-button}` or `[!button Label](url)`                          | Styled link button                                     |
| Clickable tasks     | `- [ ]` and `- [x]` task lists                                                | Enabled checkboxes that toggle                         |
| Citations           | `[@key]`, `[@a; @b]`, and `[@key, p. 42]`                                     | Superscript links to the bibliography                  |
| Bibliography        | `/// bibliography \| References` with `[@key]: text` lines                    | Numbered reference list                                |
| Cross references    | `[#id]` or `[#id\|Label]` after a heading with that id                        | Link to the heading                                    |
| Endnotes            | `/// endnotes \| Endnotes` marker with `[^1]` footnotes                       | Moves the footnote list to the marker                  |
| Ruby                | `[漢字]{ruby=かんじ}`                                                         | `<ruby>` with `<rt>` reading                           |
| Text direction      | Auto per block; `[text]{dir=rtl}` and `{: dir=rtl }`                          | `dir="auto"` and explicit `dir`                        |
| MathML              | `<math>` or a `mathml` / `mml` fenced block                                   | Native MathML kept by the sanitizer                    |
| AsciiMath           | `asciimath` or `am` fenced block                                              | MathML output                                          |
| TeX math delimiters | `\(...\)`, `\[...\]`, and `$$...$$`                                           | MathML output without an addon                         |
| Kroki diagrams      | `kroki-<type>` fenced block                                                   | Diagram image from `https://kroki.io`                  |
| Marp slides         | `marp: true` frontmatter and `---` slide separators                           | Stacked `section` slides                               |
| Image attributes    | `![alt](pic.png){#id .class width=640 srcset="..." sizes="..."}`              | Image attributes kept by the sanitizer                 |
| Image gallery       | `/// gallery \| Title` or `::: {.gallery}`                                    | Grid of figures with captions                         |
| Media embed         | Fenced `iframe`, `video`, `audio`, `svg`, `youtube`, `vimeo`; bare media URL | Media element in a responsive wrapper                  |
| MyST/Quarto div     | `::: {.class #id width="50%"}` with `:::`                                     | `<div>` with classes and attributes                    |
| MyST target         | `(label)=` before a block                                                     | Sets the `id` on that block                            |
| MyST role           | `{ref}`Label <target>``                                                       | Link to the target                                     |
| Quarto reference    | `@fig-id`, `@tbl-id`, `@sec-id`, `@eq-id`, `@lst-id`                          | Numbered link to the id                                |
| Quarto citation     | `@key` when the key is in a bibliography block                                | Same citation as `[@key]`                              |
| Magic links         | `user/repo#12`, `user/repo!7`, `user/repo@hash`, `@user`, `@provider:user`    | Provider links with `magiclink-*` classes              |
| Escape all          | `\W`, `\ `, `\*not italic\*`, and `\` at line end                             | Literal characters, non-breaking space, and line break |
| Better emphasis     | CommonMark rules such as `foo_bar_baz` and `***both***`                       | Emphasis and strong text                               |
| Markdown in HTML    | `markdown="1"`, `markdown="block"`, and `markdown="span"` attributes          | Markdown parsed inside HTML elements                   |
| Line breaks         | Newline inside a paragraph, list item, or cell                                | `<br>` element                                         |

Inline syntax does not run inside code spans, fenced code blocks, HTML tags, link targets, or `$...$` math. The attribute list accepts `class`, `id`, `title`, `target`, `rel`, `dir`, `lang`, and `data-*` keys. Other keys, including `style`, are removed by the sanitizer.

### Content tabs and code groups

Consecutive `=== "Title"` sections form one tab group. Each section starts with the header line and holds Markdown indented by four spaces or one tab. This groups code blocks or other content under tabs:

````markdown
=== "Python"
`python
    def greet():
        return "hi"
    `

=== "JavaScript"
`js
    function greet() {
      return "hi";
    }
    `
````

Use `===+ "Title"` to select a tab by default. The first tab is selected when no tab has `+`. Use `===! "Title"` to start a new group when two groups would otherwise touch. Headers inside a fenced code block stay as code. One tab renders one panel at a time, and the tabs work with the keyboard.

### Cards, badges, buttons, and clickable checklists

`/// card | Title` creates a card with a title and a Markdown body. Consecutive card blocks form one grid. Add `new: true` on the first line of a card to start a new grid. Cards accept nested blocks such as tabs, lists, and admonitions.

```markdown
/// card | Documentation card
Card body with **Markdown**.
///
```

`[!badge Text]` creates an inline badge. Add an attribute list to change its color: `.success`, `.warning`, `.danger`, or `.info`.

```markdown
[!badge New] [!badge Stable]{.success}
```

A link with the `.md-button` class becomes a button. Add `.md-button--primary` for a filled primary button. The `[!button Label](url)` shortcut also creates a button, and `[!button--primary Label](url)` creates a primary button.

```markdown
[Read the guide](https://backstage.io/docs){.md-button}
[Open API](https://backstage.io/docs){.md-button .md-button--primary}
[!button Shortcut](https://backstage.io/docs)
```

GFM task lists with `- [ ]` and `- [x]` render enabled checkboxes. Click a checkbox to toggle it. The change stays in the current page; it is not saved.

```markdown
- [ ] Open task
- [x] Done task
```

### Citations, cross references, endnotes, ruby, and text direction

A citation uses `[@key]`. Multiple citations use `;` between keys. Add a locator after a comma. A citation becomes a superscript link to the matching bibliography entry. An unknown key stays as text. Citations inside code stay as code.

```markdown
Recent work [@doe2020; @smith2021, p. 42] agrees.
```

Add a bibliography block with one definition per line. The title is optional. Definitions are numbered in order. The entry text accepts Markdown. Entries are collected from all bibliography blocks in the document, so citations can come before the block.

```markdown
/// bibliography | References
[@doe2020]: Doe, J. _Markdown Notes_. 2020.
[@smith2021]: Smith, A. _Docs Guide_. 2021.
///
```

A cross reference uses `[#id]` to link to a heading id. Add a label with `[#id|Label]`. A heading id comes from the heading text or from an attribute list such as `## Setup {: #setup}`. The label defaults to the heading text.

```markdown
See [#setup] for the setup steps.
```

GFM footnotes `[^1]` collect at the end of the page. Add a `/// endnotes | Endnotes` marker to move the footnote list to that place. The title defaults to `Endnotes`.

```markdown
/// endnotes | Endnotes
///
```

Ruby adds a phonetic reading to text. Use `[base]{ruby=reading}`. The reading can use quotes when it has spaces.

```markdown
[漢字]{ruby=かんじ}
```

Paragraphs, headings, lists, blockquotes, table cells, and captions get `dir="auto"` so the browser picks text direction from the content. An explicit `dir` attribute wins over automatic direction. Set it with an inline attribute list on text, or a block attribute list on a block.

```markdown
Inline [مرحبا]{dir=rtl} text.

Paragraph text.
{: dir=rtl }
```

### Smart symbols, magic links, and inline extras

Smart symbols replace `(tm)`, `(c)`, `(r)`, `+/-`, arrows, `=/=`, care of `c/o`, common fractions such as `1/2` and `3/4`, and ordinal numbers such as `1st` and `2nd` with a superscript suffix.

```markdown
1st place, 1/2 cup, c/o Ada.
```

Magic links turn repository references and mentions into links. The default provider is GitHub. Add `github:`, `gitlab:`, or `bitbucket:` before a reference to use another provider. `#N` links to an issue, `!N` links to a pull request or merge request, `?N` links to a GitHub discussion, `@hash` links to a commit, and `@hash1...hash2` links to a compare view. Mentions accept `@user`, `@user/repo`, `@provider:user`, and `@provider:user/repo`; `@x:user` links to X. Links receive `magiclink`, `magiclink-<kind>`, and `magiclink-<provider>` classes. A bare `#1` or repository name without `user/repo` stays as text, and links inside code or existing links are left alone.

```markdown
See acme/docs#12, acme/docs!7, and acme/docs@abcdef1.
Ask @octocat about @octocat/docs and gitlab:group/project#4.
```

Escape all treats a backslash before any character as a literal character. `\ ` produces a non-breaking space, and a backslash at the end of a line produces a line break. Escaped text is restored after other syntax passes, so `\[\@doe2020]` stays as text instead of a citation or mention. Code spans and fenced blocks keep their backslashes.

```markdown
\W\e\ can\ escape\ \*anything\* and \@octocat.
```

Better emphasis uses the CommonMark emphasis rules. Intraword underscores such as `foo_bar_baz` do not become emphasis, while `*I'm italic. **I'm bold and italic.** I'm also italic.*` nests emphasis and strong text.

`md_in_html` parses Markdown inside HTML elements. `markdown="1"` or `markdown="block"` parses block content on block elements, and `markdown="span"` parses inline content. The `markdown` attribute is removed from the output. `pre`, `script`, `style`, `textarea`, `option`, `canvas`, and `math` are ignored.

```html
<div markdown="1">This is **Markdown** inside HTML.</div>

<p markdown="1">Inline *Markdown* in HTML.</p>

<div markdown="span"># *Not* a header</div>
```

`nl2br` turns a newline inside a paragraph, list item, blockquote, table cell, caption, or heading into a `<br>` element. Fenced code blocks and inline code keep their newlines.

Alphabetical and Roman fancy lists use `a.`, `A.`, `a)`, `A)`, `i.`, `iv.`, and `I.` markers. The list gets the matching `<ol type="a|A|i|I">` attribute and a `markdown-docs-list` class. The starting value is kept, so `c.` starts an alphabetical list at 3. A single uppercase letter needs two spaces after the marker. `#.` and `#)` stay decimal ordered list markers.

```markdown
a. Alpha one
b. Alpha two

A Roman list:

i. Roman one
ii. Roman two
```

### MyST, Quarto, and Jupyter Markdown

MyST and Quarto divs use three or more colons, a brace attribute list, and a closing `:::` line. The attribute list accepts classes, an ID, and `width`, `height`, `title`, `lang`, `dir`, and `role` values. Event attributes and `style` are removed. Blocks can nest.

```markdown
::: {.columns #layout}
::: {.column width="50%"}
Left column.
:::
:::
```

A MyST target is a line with `(label)=`. It sets the `id` of the next block, such as a heading or an image. A MyST role uses `{ref}`, `{doc}`, `{numref}`, or `{eq}` with a target, for example `` {ref}`the intro <sec-intro>` ``. The label before `<target>` is optional.

```markdown
(sec-intro)=
## Introduction

See {ref}`the intro <sec-intro>`.
```

Quarto cross references use `@` before an id that starts with `fig-`, `tbl-`, `sec-`, `eq-`, or `lst-`. The link text shows the number of the target, such as `Figure 1` or `Section 2`. The target gets its id from a heading attribute list, an image attribute list, or a block attribute list. A Quarto citation uses `@key`, where `key` is a definition in a bibliography block. An unknown key stays as text.

```markdown
See @fig-chart and @tbl-data.

![Chart](chart.png){#fig-chart}
```

Jupyter notebooks use the same page view. The backend reads each `.ipynb` file and joins its Markdown cells. A cell attachment, such as `![Logo](attachment:logo.png)`, becomes a `data:` image. Only PNG, JPEG, GIF, and WebP attachments convert.

### Images, galleries, and media embeds

An image attribute list goes after the image. It accepts classes, an ID, and `width`, `height`, `srcset`, `sizes`, `loading`, `decoding`, `alt`, and `title` values. Images get `loading="lazy"` and `decoding="async"` by default. Set `loading=eager` to load an image at once.

```markdown
![Responsive image](pic.png){#fig-pic .rounded width=640 srcset="pic-480.png 480w, pic-960.png 960w" sizes="(max-width: 600px) 480px, 640px"}
```

A gallery uses a `/// gallery | Title` block or a `::: {.gallery}` div with Markdown images inside. Each image becomes a figure in a grid. The image alt text becomes the caption.

```markdown
/// gallery | Photos
![Sunset](sunset.jpg)

![Beach](beach.jpg)
///
```

Media embeds use a fenced block with one URL or ID. `iframe` takes an absolute `http` or `https` URL. `video` and `audio` take a media URL and get controls. `youtube` and `vimeo` take a URL or an ID. A paragraph that contains only a YouTube or Vimeo URL also becomes an embed. Frames load with `loading="lazy"`. Unsafe `src` schemes such as `data:` and `javascript:` are rejected for media elements. Safe `data:image/png`, `data:image/jpeg`, `data:image/gif`, and `data:image/webp` sources stay allowed for inline images. Relative and protocol-relative `iframe` URLs and backslash sources are rejected. Protocol-relative URLs are also rejected for `video` and `audio`. Raw HTML iframes get an empty `sandbox` attribute, which removes all permissions.

```iframe
https://example.com/embed
```

```video
https://example.com/clip.mp4
```

```audio
https://example.com/sound.mp3
```

```youtube
https://www.youtube.com/watch?v=dQw4w9WgXcQ
```

```vimeo
https://vimeo.com/123456
```

A fenced `svg` block inserts raw SVG. The sanitizer removes scripts, event handlers, and unsafe elements, and keeps common SVG shapes and attributes. Wrap the SVG in `<div class="markdown-docs-embed markdown-docs-svg">` and scale it to the page width.

## Not supported yet

These items from the MkDocs, pymdownx, and Markdown extension list still need work:

- Quarto shortcodes such as `{{< video >}}` and executable code-cell options (`#|`).
- MyST substitutions such as `{{ name }}`.
- Jupyter code cells. Only Markdown cells render.

## Unsupported or plain blocks

A fenced block with an unknown language stays as code. If an addon fails on a block, the original source code comes back instead of an empty box. The addon also writes a warning to the browser console:

```text
[markdown-docs] <name> could not render a block
```

## Related pages

- [Built-in addons reference](addons.md)
- [Frontend API reference](frontend-api.md)
- [Add diagrams and charts to Markdown](../how-to/use-diagrams-and-charts.md)
