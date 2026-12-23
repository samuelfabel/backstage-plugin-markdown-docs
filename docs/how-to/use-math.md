# Add math with KaTeX and MathJax

The KaTeX addon renders display math and inline math in Markdown pages. The MathJax addon renders `mathjax` blocks with the full MathJax TeX engine. This guide shows how to install both packages, write each math form, and handle errors.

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

## Write full TeX with MathJax

The MathJax addon renders a fenced `mathjax` block with the full MathJax TeX engine, including AMS environments and macros.

### Install MathJax

MathJax is an optional peer dependency. Add `mathjax-full` to `packages/app/package.json` in `dependencies`, then run `yarn install`:

```json
"mathjax-full": "^3.2.2"
```

You can also run:

```sh
yarn workspace app add mathjax-full
```

If `mathjax-full` is missing, the app still builds. The block keeps its source code visible and shows a notice with the install command. The browser console also logs a warning.

### Write a mathjax block

````markdown
```mathjax
\begin{align}
a^2 + b^2 &= c^2 \\
\int_0^1 x^2 \, dx &= \frac{1}{3}
\end{align}
```
````

The addon writes an SVG into the page. Use `mathjax` blocks when a formula needs MathJax TeX syntax that the built-in math support does not cover, such as the `align` environment. If the TeX input is invalid, the addon shows the source code again and logs `[markdown-docs] mathjax could not render a block`.

## Write chemical formulas and matrices

The ChemistryMatrix addon uses the same `katex` package. It adds chemical formula and matrix blocks:

````markdown
```chem
2H2 + O2 -> 2H2O
```

```matrix
1 & 2 \\
3 & 4
```
````

- Use `chem`, `chemistry`, or `mhchem` for chemical formulas. A bare formula is wrapped in `\ce{...}`. You can also write `\ce{...}` or `\pu{...}` commands directly.
- Use `matrix` or `matrices` for matrices. Rows without an environment are wrapped in a `bmatrix`. Write `\\` at the end of a row and `&` between columns. A full LaTeX environment, such as `\begin{pmatrix}...\end{pmatrix}`, is rendered as written.
- If a formula or matrix is invalid, the addon shows the source code again and logs `[markdown-docs] chemistry-matrix could not render a block`.

## Write theorems, proofs, and algorithms

The TheoremProofAlgorithm addon uses the same `katex` package. It renders theorem, proof, and algorithm blocks:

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

- Use `theorem` or `teorema` for theorems, `proof` or `prova` for proofs, and `algorithm` or `algoritmo` for algorithms.
- Inline math uses `$...$`. Display math uses `$$...$$`.
- The block shows a label and keeps line breaks and plain text.
- If the math is invalid, the addon shows the source code again and logs `[markdown-docs] theorem-proof-algorithm could not render a block`.

## Check the result

1. Start `example-app` with `yarn start`.
2. Open the `markdown-docs-demo` entity and select the **Documentation** tab.
3. Open `README.md`. It has one display math block, a MathJax block, a chemical formula block, a matrix block, theorem/proof/algorithm blocks, and inline math in the first paragraph.
4. Open `broken.md`. The invalid math and MathJax blocks must show their source code and log a warning.

To test the missing-library path in this repository, run `yarn verify:optional-addons` in `example-app`. It removes `katex` from `node_modules`, checks the install notice, and restores the package.

## Related pages

- [Built-in addons reference](../reference/addons.md)
- [Add diagrams and charts to Markdown](use-diagrams-and-charts.md)
- [Install the plugin in a Backstage app](install-in-backstage-app.md)
