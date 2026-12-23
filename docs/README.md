# markdown-docs documentation

Use this index to find the page that matches your goal.

## Find a page by goal

| I want to...                                               | Read                                                                                                   |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Learn the plugin step by step                              | [Getting started tutorial](tutorials/getting-started.md)                                               |
| Add the plugin to an existing Backstage app                | [Install in a Backstage app](how-to/install-in-backstage-app.md)                                       |
| Point an entity at a docs folder or file                   | [Choose the documentation source for an entity](how-to/choose-documentation-source.md)                 |
| See all annotation resolution rules                        | [Entity annotations reference](reference/entity-annotations.md)                                        |
| Add diagrams and charts (including draw.io and LikeC4)     | [Add diagrams and charts to Markdown](how-to/use-diagrams-and-charts.md)                               |
| Add math formulas, chemicals, matrices, or proofs          | [Add math with KaTeX](how-to/use-math.md)                                                              |
| Include files from the docs source                         | [Include files (snippets)](reference/markdown-support.md#include-files-snippets)                         |
| Add callout boxes or MDX blocks                            | [Add admonitions and MDX blocks](how-to/use-admonitions-and-mdx.md)                                    |
| Add a copy button or change the text size                  | [Use the copy button and text size controls](how-to/use-copy-code-and-text-size.md)                    |
| Write a custom addon                                       | [Create a custom addon](how-to/create-a-custom-addon.md)                                               |
| Run, build, and test the repository                        | [Develop and test the plugin locally](how-to/develop-and-test-locally.md)                              |
| Check which blocks and Markdown features are supported     | [Built-in addons reference](reference/addons.md) and [Markdown support](reference/markdown-support.md) |
| Call or debug the backend endpoints                        | [HTTP API reference](reference/http-api.md)                                                            |
| Use the frontend package exports                           | [Frontend API reference](reference/frontend-api.md)                                                    |
| Understand how the plugin works and compare it to TechDocs | [Architecture and TechDocs comparison](explanation/architecture.md)                                    |

## Tutorials

- [See the Documentation tab in the example app](tutorials/getting-started.md): run the example app, open the demo entity, and inspect the documentation tab.

## How-to guides

- [Install the plugin in a Backstage app](how-to/install-in-backstage-app.md): copy the plugin packages, add addon libraries, install the optional draw.io and LikeC4 addon packages, register the plugins, and open the Documentation tab.
- [Choose the documentation source for an entity](how-to/choose-documentation-source.md): use a local folder or file, a remote tree or file, TechDocs annotations, or `source-location`.
- [Add diagrams and charts to Markdown](how-to/use-diagrams-and-charts.md): use Mermaid, Gantt, class, and sequence diagrams, PlantUML, D2, Graphviz, Vega, Observable Plot, Structurizr, Markmap, DBML, draw.io, and LikeC4 blocks.
- [Add math with KaTeX](how-to/use-math.md): write display and inline math, chemical formulas, matrices, theorems, proofs, and algorithms, and fix missing-package or syntax problems.
- [Add admonitions and MDX blocks](how-to/use-admonitions-and-mdx.md): add MkDocs and GitHub callout boxes and compile fenced MDX blocks.
- [Use the copy button and text size controls](how-to/use-copy-code-and-text-size.md): copy code blocks and change the documentation text size.
- [Create a custom addon](how-to/create-a-custom-addon.md): write content and settings addons and register them in a Backstage app.
- [Develop and test the plugin locally](how-to/develop-and-test-locally.md): run the example app, sync plugin copies, run typecheck and tests, and check optional addon packages.

## Reference

- [Entity annotations](reference/entity-annotations.md): how the backend resolves the documentation source for an entity.
- [Built-in addons](reference/addons.md): supported fenced blocks, syntax, output, install packages, separate draw.io and LikeC4 addon packages, and error behavior.
- [Markdown support](reference/markdown-support.md): how Markdown, HTML, tables, footnotes, syntax extensions, file snippets, and fenced blocks render.
- [HTTP API](reference/http-api.md): `/tree` and `/content` endpoints, parameters, responses, and errors.
- [Frontend API](reference/frontend-api.md): exports, addon API, `useCodeBlocks`, and `MarkdownBody`.

## Explanation

- [Architecture and TechDocs comparison](explanation/architecture.md): request flow, rendering pipeline, addon model, and when to use markdown-docs instead of TechDocs.

## Start here

New to the plugin? Read the [getting started tutorial](tutorials/getting-started.md), then follow [Install the plugin in a Backstage app](how-to/install-in-backstage-app.md) for your own app.
