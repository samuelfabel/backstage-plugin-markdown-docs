# Install the plugin in a Backstage app

This guide adds the markdown-docs frontend and backend plugins to an existing Backstage app. It uses the new backend and frontend systems and copies the plugin packages from this repository as workspaces, as `example-app` does.

## Before you start

You need:

- A working Backstage app with the new backend system and the new frontend system.
- Access to the plugin folders in this repository: `plugin/frontend` and `plugin/backend`.
- Node.js and Yarn available for your app.

## Copy the plugin packages

Run these commands from your Backstage app folder. Replace `<repo>` with the path to this repository.

```sh
cp -r <repo>/plugin/frontend plugins/markdown-docs
cp -r <repo>/plugin/backend plugins/markdown-docs-backend
rm -rf plugins/markdown-docs/node_modules plugins/markdown-docs/dist
rm -rf plugins/markdown-docs-backend/node_modules plugins/markdown-docs-backend/dist
rm -f plugins/markdown-docs/package-lock.json plugins/markdown-docs-backend/package-lock.json
```

The `rm` commands remove install and build files from this repository. Your app must build its own copies.

## Add the packages as workspace dependencies

Add the frontend plugin to `packages/app/package.json` in `dependencies`:

```json
"backstage-plugin-markdown-docs": "workspace:*"
```

Add the backend plugin to `packages/backend/package.json` in `dependencies`:

```json
"backstage-plugin-markdown-docs-backend": "workspace:*"
```

Then install from the app folder:

```sh
yarn install
```

## Install addon libraries

The addon renderers are optional peer dependencies of the frontend plugin. Install only the packages for the addons your docs use. Add them to `packages/app/package.json` in `dependencies`, then run `yarn install`. The `example-app` lists all of them because its demo uses every addon.

| Addon       | Packages to install               |
| ----------- | --------------------------------- |
| Mermaid     | `mermaid`                         |
| AdditionalDiagrams | `mermaid`                  |
| KaTeX       | `katex`                           |
| ChemistryMatrix | `katex`                       |
| TheoremProofAlgorithm | `katex`                    |
| PlantUML    | `plantuml-encoder`                |
| D2          | `@d2lang/d2`                      |
| Graphviz    | `@viz-js/viz`                     |
| Vega        | `vega`, `vega-embed`, `vega-lite` |
| Plot        | `@observablehq/plot`              |
| Structurizr | None                              |
| Admonitions | None                              |
| Markmap     | `@markmap/parse`, `@markmap/view` |
| DBML        | `@dbml/core`                      |
| MDX         | `@mdx-js/mdx`                     |
| CodeLanguages | None                            |
| DiffTerminal | None                             |
| CopyCode    | None                              |
| TextSize    | None                              |

From the app folder, you can also install packages for the addons you want, for example:

```sh
yarn workspace app add mermaid katex
```

If a package is missing, the app still builds. The block stays as source code and shows a notice with the install command. The browser console also logs a warning. See the [built-in addons reference](../reference/addons.md#install-addon-libraries) for the syntax of each block.

## Install the optional addon packages

Two addons ship in separate packages: draw.io and LikeC4. Each package includes its renderer libraries, so you do not install them in the app package. Copy only the addon packages that your docs need.

From your app folder:

```sh
cp -r <repo>/plugin/addons/drawio plugins/markdown-docs-drawio
cp -r <repo>/plugin/addons/likec4 plugins/markdown-docs-likec4
rm -rf plugins/markdown-docs-drawio/node_modules plugins/markdown-docs-drawio/dist
rm -rf plugins/markdown-docs-likec4/node_modules plugins/markdown-docs-likec4/dist
```

Add the packages to `packages/app/package.json` in `dependencies`:

```json
"backstage-plugin-markdown-docs-drawio": "workspace:*",
"backstage-plugin-markdown-docs-likec4": "workspace:*"
```

Then run `yarn install`.

Register each module in `packages/app/src/App.tsx`. The modules attach the addons to the `markdown-docs` plugin:

<!-- prettier-ignore -->
```tsx
import markdownDocsPlugin from 'backstage-plugin-markdown-docs';
import drawioAddonModule from 'backstage-plugin-markdown-docs-drawio';
import likec4AddonModule from 'backstage-plugin-markdown-docs-likec4';

export default createApp({
  features: [
    catalogPlugin,
    markdownDocsPlugin,
    drawioAddonModule,
    likec4AddonModule,
  ],
});
```

Keep the features that your app already uses. Both modules register a `Content` addon: draw.io finds fenced `drawio` blocks and LikeC4 finds fenced `likec4` blocks. For the syntax, see [Separate addon packages](../reference/addons.md#separate-addon-packages).

These packages use versions 1.55.0 of `@likec4/language-services` and `@likec4/diagram` because that release supports React 18.

## Register the backend plugin

Add the backend plugin in `packages/backend/src/index.ts`:

<!-- prettier-ignore -->
```ts
backend.add(import('backstage-plugin-markdown-docs-backend'));
```

## Register the frontend plugin

In `packages/app/src/App.tsx`, import the plugin and add it to the `features` list:

<!-- prettier-ignore -->
```tsx
import markdownDocsPlugin from 'backstage-plugin-markdown-docs';

export default createApp({
  features: [catalogPlugin, markdownDocsPlugin],
});
```

Keep the features that your app already uses and add `markdownDocsPlugin` to the list. The import line is required. Without it, the Documentation page stays empty and the browser console reports `markdownDocsPlugin is not defined`.

## Point an entity at its Markdown files

Add a source annotation to the entity that should show documentation. For example:

```yaml
apiVersion: backstage.io/v1alpha1
kind: Component
metadata:
  name: my-service
  annotations:
    markdown-docs/source: https://github.com/org/repo/tree/main/docs
spec:
  type: service
  lifecycle: production
  owner: my-team
```

You can use a local folder, a single Markdown file, or a remote tree URL. If the entity already has `backstage.io/techdocs-ref`, the plugin can reuse it when `markdown-docs/source` is absent. See the [entity annotations reference](../reference/entity-annotations.md) for all rules.

If the entity is not in the catalog yet, add its location to `app-config.yaml`:

```yaml
catalog:
  locations:
    - type: file
      target: ../../examples/my-service/catalog-info.yaml
```

## Start and verify

Start the app:

```sh
yarn start
```

Open `http://localhost:3000`, open the entity, and select the **Documentation** tab. The tab route is `markdown-docs`, not `docs`, so it can run next to TechDocs.

## Serve the app through a proxy

If you open the app through a proxy or a remote container, set the public base URLs and bind both servers to all interfaces. In `app-config.yaml`:

```yaml
app:
  baseUrl: http://<public-host>:3000
  listen:
    host: 0.0.0.0
backend:
  baseUrl: https://<public-host>
  listen:
    host: 0.0.0.0
```

Also make sure `packages/app/package.json` forwards `/api` to the backend:

```json
"proxy": [{ "context": ["/api"], "target": "http://127.0.0.1:7007" }]
```

Without this proxy entry, `/api` calls return the app HTML and guest sign-in fails.

## Next steps

- Choose the source for each entity with [Choose the documentation source for an entity](choose-documentation-source.md).
- Check the available blocks in the [built-in addons reference](../reference/addons.md).
- Add diagrams with [Add diagrams and charts to Markdown](use-diagrams-and-charts.md).
- Add math with [Add math with KaTeX](use-math.md).
- Check the [HTTP API reference](../reference/http-api.md) and [frontend API reference](../reference/frontend-api.md).
