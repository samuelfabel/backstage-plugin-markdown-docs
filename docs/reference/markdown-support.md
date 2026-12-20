# Markdown support reference

This page describes how the plugin renders Markdown. The Markdown body uses `unified` with `remark` and `rehype` plugins. Addons run after the Markdown becomes HTML.

## Files and pages

- A documentation source lists files ending in `.md` or `.mdx`.
- The plugin opens `README.md` first when it exists. Otherwise it opens the first file in sorted order.
- The file list appears on the left when the source has more than one file. A single-file source has no file list.
- File names in the list are paths relative to the source folder, for example `guides/setup.md`.
- `.mdx` files are listed and read like `.md` files. Compilation of MDX happens only inside a fenced `mdx` block with the MDX addon.

## Basic Markdown

The plugin renders standard Markdown: headings, paragraphs, links, images, lists, blockquotes, inline code, and fenced code blocks.

The page style adds borders to tables and blockquotes, padding to code blocks, and a maximum width of 100% to images.

The plugin does not rewrite links or image paths inside Markdown files. Use URLs or paths that work from the Backstage page URL.

## GitHub Flavored Markdown

The plugin enables `remark-gfm`. This adds:

- Tables, including column alignment.
- Task lists with `- [ ]` and `- [x]`.
- Strikethrough with `~~text~~`.
- Autolink literals.
- Footnotes with `[^1]` and `[^1]: text`.

Footnotes need no addon.

Example table:

```markdown
| Column | Value |
| ------ | ----- |
| Owner  | team  |
```

## Raw HTML

Raw HTML is parsed and then sanitized with `rehype-sanitize`. The sanitizer uses the default schema with small changes: it keeps `className` on all elements (the addons need the `language-*` class on `code` elements), adds the `u` and `progress` tags, and keeps heading `id` values without a prefix so table-of-contents and anchor links work.

Unsafe HTML is removed by the sanitizer. Do not rely on inline scripts, embedded frames, or custom attributes in Markdown files.

## Fenced code blocks

Fenced code blocks use backticks or tildes (```js, ~~~python). The renderer keeps the `language-\*`class on the`code` element. Each Content addon finds its blocks by that class.

- Known addon languages become rendered diagrams, math, or other output.
- Unknown languages stay as normal code blocks.
- Structurizr DSL stays as a normal code block because the plugin has no browser renderer for it.
- The CopyCode addon adds a copy button to visible code blocks.

### Code highlighting

A built-in highlighter marks up common languages with `hljs-*` classes. It has no extra package and no build step. Supported language names include:

- JavaScript and TypeScript (`js`, `javascript`, `jsx`, `mjs`, `cjs`, `ts`, `typescript`, `tsx`).
- Python (`python`, `py`), shell (`bash`, `sh`, `shell`, `zsh`, `console`).
- HTML and XML (`html`, `xml`, `svg`, `vue`), CSS (`css`, `scss`, `sass`, `less`).
- JSON, YAML (`yaml`, `yml`), SQL, diff (`diff`, `patch`).
- Other C-like languages: Java, C, C++, C#, Go, Rust, Swift, Kotlin, PHP, Scala, Dart, and Groovy.

A language without highlighting rules stays as plain text. The content is always escaped, so HTML inside a code block can never become page markup. Unknown languages keep the same title, line number, and line highlight options.

Options use the `pymdownx.highlight` and `superfences` style in the fence info string:

| Option          | Example                                         | Result                                           |
| --------------- | ----------------------------------------------- | ------------------------------------------------ |
| Title           | ` ```js title="app.js" `                        | Title bar above the code block                   |
| Line numbers    | ` ```js linenos ` or `line_numbers`, `linenums` | Line number column                               |
| Highlight lines | ` ```js hl_lines="1 3-4" `                      | Marked rows (class `hl`)                         |
| Line wrap       | ` ```js linewrap `                              | Long lines wrap at the page width                |
| CodeHilite      | ` ```js codehilite `                            | Adds the `codehilite` class to the `pre` element |

You can also add the options with an attribute list after the block. This matches the Python-Markdown `codehilite` and `attr_list` style:

````markdown
```python
def greet(name):
    return f"Hello {name}"
```

{: .codehilite .linenums hl_lines="2"}
````

The `pre` element gets the `codehilite`, `linenums`, and `linenos` classes. Line numbers use CSS counters. They stay out of the copied text.

### Inline highlighting

Use `pymdownx.inlinehilite` style inside an inline code span:

```markdown
Inline `#!js const a = 1` is highlighted.
```

A plain inline code span without `#!` stays plain.

## Math

Display math uses a fenced block with `math`, `katex`, `latex`, or `tex`. Inline math uses `$...$`. Details are in [Add math with KaTeX](../how-to/use-math.md) and the [built-in addons reference](addons.md).

## Admonitions and MDX

Admonitions use `!!! type "Title"`, `> [!TYPE]`, or block directives such as `:::{note}` and `/// admonition | Title`. MDX uses a fenced `mdx` block. Details are in [Add admonitions and MDX blocks](../how-to/use-admonitions-and-mdx.md).

## Syntax extensions

The plugin adds these Markdown and MkDocs style features in `MarkdownBody`. No extra package is needed.

| Feature            | Syntax                                                                       | Result                               |
| ------------------ | ---------------------------------------------------------------------------- | ------------------------------------ |
| Frontmatter        | `---` YAML or `+++` TOML block at the top                                    | Hidden from the page                 |
| Heading ids        | Any heading                                                                  | Stable `id` from the heading text    |
| Table of contents  | `[TOC]`, `[[TOC]]`, or `[[_TOC_]]` on its own line                           | Nested list of links to the headings |
| Abbreviations      | `*[HTML]: Hyper Text Markup Language`                                        | Uses become `<abbr title="...">`     |
| Definition lists   | Term line, then `: definition`                                               | `<dl>`, `<dt>`, and `<dd>`           |
| Underline          | `[text]{.underline}`                                                         | Underlined text                      |
| Mark               | `==text==`                                                                   | `<mark>` highlight                   |
| Insert             | `^^text^^`                                                                   | `<ins>` element                      |
| Superscript        | `^2^`                                                                        | `<sup>` element                      |
| Subscript          | `~2~`                                                                        | `<sub>` element                      |
| Keyboard keys      | `++ctrl+alt+del++`                                                           | `<kbd>` elements                     |
| Spoiler            | `\|\|text\|\|`                                                               | Text hidden until hover              |
| Wiki links         | `[[Page]]` or `[[Page\|Label]]`                                              | Link to `Page` with the label        |
| Inline attributes  | `[text]{.class #id}`                                                         | `<span>` with the attributes         |
| Attribute lists    | `{: #id .class}` after a block, or at the end of a heading                   | Attributes on that block             |
| Critic markup      | `{++add++}`, `{--drop--}`, `{==mark==}`, `{~~old~>new~~}`, `{>>note<<}`      | Inline change markup                 |
| Emoji shortcodes   | `:smile:`, `:rocket:`, `:warning:`                                           | Unicode emoji                        |
| Smart symbols      | `(tm)`, `(c)`, `(r)`, `+/-`, `-->`, `<--`, `<-->`, `=/=`                     | Unicode symbols                      |
| Progress bar       | `[=60% "Label"]`                                                             | `<progress>` element                 |
| Fancy lists        | `1)` and `#.` ordered markers                                                | Normal ordered list                  |
| Details blocks     | `/// details \| Title` and `:::{details}` blocks                             | `<details>` and `<summary>`          |
| Callout directives | `:::{note}`, `:::{warning}`, `{.callout-tip}`, and `/// admonition \| Title` | Same boxes as the Admonitions addon  |

Inline syntax does not run inside code spans, fenced code blocks, HTML tags, link targets, or `$...$` math. The attribute list accepts `class`, `id`, `title`, `target`, `rel`, `dir`, `lang`, and `data-*` keys. Other keys, including `style`, are removed by the sanitizer.

## Not supported yet

These items from the MkDocs, pymdownx, and Markdown extension list still need work:

- Code annotations, code folding, and code groups.
- Embedded content and includes (`snippets`, transclusion, `pymdownx.b64`, `pymdownx.pathconverter`, `pymdownx.striphtml`).
- Tab blocks and other block directives (`pymdownx.blocks.tab`, `pymdownx.blocks.caption`, `pymdownx.blocks.html`, cards, badges, buttons, interactive checklists).
- Citations, bibliography, cross references, endnotes, phonetic ruby, bidirectional text control, and auto direction.
- `pymdownx.smartsymbols` ordinal replacements, `pymdownx.magiclink` repository references, `pymdownx.escapeall`, `pymdownx.betterem`, `md_in_html`, `nl2br`, and alphabetical or Roman fancy lists.
- Diagram and math renderers without an addon: Kroki, Structurizr DSL, Observable Plot, MathJax, MathML, AsciiMath, Marp, MyST and Quarto full syntax, and Jupyter Markdown.
- Image galleries, responsive images, lazy loading, SVG/iframe/video/audio embeddings, and YouTube or Vimeo embeds.

## Unsupported or plain blocks

A fenced block with an unknown language stays as code. If an addon fails on a block, the original source code comes back instead of an empty box. The addon also writes a warning to the browser console:

```text
[markdown-docs] <name> could not render a block
```

## Related pages

- [Built-in addons reference](addons.md)
- [Frontend API reference](frontend-api.md)
- [Add diagrams and charts to Markdown](../how-to/use-diagrams-and-charts.md)
