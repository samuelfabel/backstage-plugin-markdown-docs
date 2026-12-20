# Add math with KaTeX

The KaTeX addon renders display math and inline math in Markdown pages. This guide shows how to install KaTeX, write both math forms, and handle errors.

## Install KaTeX

KaTeX is an optional peer dependency. Add it to `packages/app/package.json` in `dependencies`, then run `yarn install`:

```json
"katex": "^0.19.1"
```

You can also run:

```sh
yarn workspace app add katex
```

If `katex` is missing, the app still builds. The math block keeps its source code visible and shows a notice with the install command. Inline math shows the same notice when the page has no display math block. The browser console also logs a warning.

## Write display math

Use a fenced block with `math`, `katex`, `latex`, or `tex` as the language:

````markdown
```math
e^{i\pi} + 1 = 0
```
````

The addon renders display math in display mode. If the formula is invalid, KaTeX throws an error. The addon then shows the source code again and logs `[markdown-docs] katex could not render a block`.

## Write inline math

Put single dollar signs around the formula:

```markdown
Inline math works too: $a^2 + b^2 = c^2$.
```

Inline math runs inside paragraphs, list items, table cells, definition lists, and summary elements. It skips fenced code blocks and math that is already rendered.

Inline math uses `throwOnError: false`. An invalid inline formula renders with KaTeX's error output instead of restoring the text.

## Check the result

1. Start `example-app` with `yarn start`.
2. Open the `markdown-docs-demo` entity and select the **Documentation** tab.
3. Open `README.md`. It has one display math block, and the first paragraph has inline math.
4. Open `broken.md`. The invalid math block must show its source code and log a warning.

To test the missing-library path in this repository, run `yarn verify:optional-addons` in `example-app`. It removes `katex` from `node_modules`, checks the install notice, and restores the package.

## Related pages

- [Built-in addons reference](../reference/addons.md)
- [Add diagrams and charts to Markdown](use-diagrams-and-charts.md)
- [Install the plugin in a Backstage app](install-in-backstage-app.md)
