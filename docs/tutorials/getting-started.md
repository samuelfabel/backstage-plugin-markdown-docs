# See the Documentation tab in the example app

In this tutorial, we will start the Backstage app in `example-app` and open the demo documentation. We will check file switching, rendered blocks, and the fallback for broken blocks.

## Before you start

You need:

- Node.js 24 or a compatible version. The app declares Node `^24.15.0 || ^26.13.0`.
- Yarn. The app pins Yarn 4.13.0 in `.yarnrc.yml`.
- Network access for `yarn install`.
- A browser.

## Start the example app

Run the commands from the repository root:

```sh
cd example-app
yarn install
yarn start
```

The app starts the frontend on `http://localhost:3000` and the backend on `http://localhost:7007`. Wait until the frontend build reports success. The app uses the plugin packages in `plugin/` directly, so changes in `plugin/` need no copy step. Run `yarn install` again only when a plugin `package.json` changes.

## Open the demo documentation

1. Open `http://localhost:3000` in a browser.
2. Select **Enter** to sign in as a guest.
3. Open the `markdown-docs-demo` component in the catalog.
4. Select the **Documentation** tab. The URL ends in `/markdown-docs`.

The plugin reads the Markdown files from `plugin/example/docs`. The demo entity sets that path in its `markdown-docs/source` annotation.

## Check the rendered blocks

The demo has five pages:

- `README.md` has one block for each addon, such as Mermaid, additional diagrams, KaTeX, chemical formulas and matrices, theorem, proof, and algorithm blocks, PlantUML, D2, Graphviz, Vega-Lite, Observable Plot, Structurizr, draw.io, LikeC4, Markmap, DBML, admonitions, MDX, code blocks, and an included snippet. The draw.io and LikeC4 blocks point at files in `plugin/example/docs/diagrams/`.
- `additional-diagrams.md` has six Gantt, class, and sequence diagrams.
- `snippets.md` includes source files as highlighted code and shows snippet errors.
- `setup.md` has one Mermaid diagram.
- `broken.md` has one invalid block for each addon, including an invalid additional diagram, draw.io, LikeC4, Structurizr, and Observable Plot. It also has draw.io and LikeC4 blocks that point at missing files.

Do these checks:

1. On `README.md`, confirm that the diagrams, math, charts, tables, callout boxes, and the highlighted snippet render.
2. Select `snippets.md`. Confirm that the included files show as highlighted code and that the missing and blocked paths show error boxes.
3. Select `additional-diagrams.md`. Confirm that the six diagrams render.
4. Select `setup.md`. Confirm that only its Mermaid diagram is visible.
5. Select `README.md` again. Confirm that the old diagrams from `setup.md` are gone.
6. Open `broken.md`. Confirm that each invalid block shows its source code again instead of an empty box.

When a block fails, the addon also writes a `[markdown-docs] ... could not render a block` warning to the browser console.

## Next steps

- To add the plugin to your own app, see [Install the plugin in a Backstage app](../how-to/install-in-backstage-app.md).
- To choose the documentation source for an entity, see [Entity annotations](../reference/entity-annotations.md).
- To check the supported fenced blocks, see [Built-in addons](../reference/addons.md).
- For more setup notes, including proxy and clipboard details, see [`plugin/example/README.md`](../../plugin/example/README.md).
