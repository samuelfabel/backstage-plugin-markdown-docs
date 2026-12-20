# Check the Documentation tab in a Backstage app

For the full product documentation, see [`docs/README.md`](../../docs/README.md).
For a shorter guided walkthrough of the app in this repository, see the
[getting started tutorial](../../docs/tutorials/getting-started.md).

This folder has what you need to try the plugin in a real app:

- `catalog-info.yaml` — a demo entity with `markdown-docs/source`.
- `docs/README.md` — one block for each addon.
- `docs/setup.md` — a second page with one diagram, to check file switching.
- `docs/broken.md` — one broken block per addon. Each addon must show the code
  again and log a warning.

These steps were used with Backstage 1.57 and Node 24. You need Node, Yarn and
network access. `npx @backstage/create-app` stops with "Yarn is not available"
when Yarn is missing; install it first (for example `npm i -g yarn`).

## The app in this repository

The folder `example-app/` is this app, already set up and ready to run. It has
Backstage 1.57, both plugins, both optional addon packages (draw.io and LikeC4),
the demo entity, the import lines from step 4 and the `/api` proxy entry from
the notes below. Its entity points at this folder's
`docs/` with the relative annotation `../../../plugin/example/docs`, so nothing
depends on `/tmp`.

```sh
cd example-app
yarn install
yarn start
```

The app runs copies of `plugin/frontend`, `plugin/backend`,
`plugin/addons/drawio`, and `plugin/addons/likec4` in `example-app/plugins/`.
A copy can go stale. `yarn start`, `yarn tsc`,
`yarn build:all`, `yarn build:backend`, `yarn build-image`, `yarn test`,
`yarn test:all`, `yarn test:e2e`, `yarn lint` and `yarn lint:all` stop with a
list of the differences when a copy does not match this repo. Run `yarn sync:plugins` in
`example-app` to copy the plugin again, then start the app.
`yarn check:plugins` runs the check alone.

Open `http://localhost:3000`, then the component `markdown-docs-demo`, then the
**Documentation** tab. To serve it through a proxy, add your own
`app-config.local.yaml` with the public base URLs, as in the notes below. Git
ignores that file, because `*.local.yaml` is in `.gitignore`.

## 1. Create an app

```sh
npx @backstage/create-app@latest
```

Give the app the name `bsapp`. The command asks for it. Wait until
`yarn install` has finished.

## 2. Copy the plugins into the app

Run these commands in the app folder:

```sh
cp -r <repo>/plugin/frontend plugins/markdown-docs
cp -r <repo>/plugin/backend plugins/markdown-docs-backend
rm -rf plugins/markdown-docs/node_modules plugins/markdown-docs/dist
rm -rf plugins/markdown-docs-backend/node_modules plugins/markdown-docs-backend/dist
rm -f plugins/markdown-docs/package-lock.json plugins/markdown-docs-backend/package-lock.json
```

The `rm` lines remove build output and lockfiles from this repo. The app must
not use them.

The demo docs also have draw.io and LikeC4 blocks. To show them, copy the
two addon packages too and register their modules:

```sh
cp -r <repo>/plugin/addons/drawio plugins/markdown-docs-drawio
cp -r <repo>/plugin/addons/likec4 plugins/markdown-docs-likec4
rm -rf plugins/markdown-docs-drawio/node_modules plugins/markdown-docs-drawio/dist
rm -rf plugins/markdown-docs-likec4/node_modules plugins/markdown-docs-likec4/dist
```

Add `"backstage-plugin-markdown-docs-drawio": "workspace:*"` and
`"backstage-plugin-markdown-docs-likec4": "workspace:*"` to
`packages/app/package.json`, import the two modules, and add them to
`features` as described in
[Install the optional addon packages](../../docs/how-to/install-in-backstage-app.md#install-the-optional-addon-packages).
Without these packages, the draw.io and LikeC4 blocks stay as code.

## 3. Make the app use the plugins

The app uses Yarn workspaces. A copied plugin is a workspace, but the app and
the backend must also list it as a dependency.

`packages/app/package.json`, in `dependencies`:

```json
"backstage-plugin-markdown-docs": "workspace:*"
```

`packages/backend/package.json`, in `dependencies`:

```json
"backstage-plugin-markdown-docs-backend": "workspace:*"
```

Then install:

```sh
yarn install
```

## 4. Register the plugins

Backend, `packages/backend/src/index.ts`:

<!-- prettier-ignore -->
```ts
backend.add(import('backstage-plugin-markdown-docs-backend'));
```

Frontend, `packages/app/src/App.tsx`:

<!-- prettier-ignore -->
```tsx
import markdownDocsPlugin from 'backstage-plugin-markdown-docs';

export default createApp({
  features: [catalogPlugin, navModule, homeModule, markdownDocsPlugin],
});
```

Keep the features that the app already has; add `markdownDocsPlugin` to the
list. The `import` line is required: without it the page stays empty and the
browser console shows `markdownDocsPlugin is not defined`.

## 5. Add the entity

Copy `example/` into the app, then set the docs path in
`examples/markdown-docs/catalog-info.yaml`. The backend reads the folder on the
machine that runs it.

```sh
cp -r <repo>/plugin/example examples/markdown-docs
realpath examples/markdown-docs/docs
```

Put the output of `realpath`, an absolute path, in the `markdown-docs/source`
annotation. A path relative to the backend working directory also works: the
app in `example-app/` uses `../../../plugin/example/docs`. Then add the entity
to `app-config.yaml`:

```yaml
catalog:
  locations:
    - type: file
      target: ../../examples/markdown-docs/catalog-info.yaml
```

## 6. Start the app

```sh
yarn start
```

Open the catalog, then the component `markdown-docs-demo`. Click **ENTER** as a
guest, then open the **Documentation** tab. The URL ends in `/markdown-docs`.
Here you should see every diagram from `docs/README.md`. Click `setup.md`, then
`README.md` again, to check that old diagrams go away. Open `broken.md` to check
that a bad block shows its code again.

## Notes

- The tab path is `markdown-docs`, not `docs`. TechDocs already owns `docs`.
  This way both tabs can run in one app.
- PlantUML needs the public server `https://www.plantuml.com/plantuml`.
- Yarn 4 does not install packages that are younger than `npmMinimalAgeGate`
  (3 days by default). If `vega-embed` is blocked, add `npmMinimalAgeGate: 0` to
  `.yarnrc.yml` and run `yarn install` again.
- Addons log `[markdown-docs] <name> could not render a block` in the browser
  console when they fail. The code block then stays visible.
- The copy button needs clipboard permission for the page origin. A remote or
  preview browser may block the write; allow the permission for that origin.
  When the write is blocked, the button correctly shows **Copy failed**.
- To open the app through a proxy (a remote container, or TLS in front of the
  dev server), set both base URLs to the public address, bind the servers to
  all interfaces, and forward `/api` to the backend:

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

  In `packages/app/package.json`:

  ```json
  "proxy": [{ "context": ["/api"], "target": "http://127.0.0.1:7007" }]
  ```

  Without the `proxy` entry, `/api` calls get the app HTML back and guest
  sign-in fails.
