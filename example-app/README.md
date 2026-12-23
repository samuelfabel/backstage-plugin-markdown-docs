# [Backstage](https://backstage.io)

This is your newly scaffolded Backstage App, Good Luck!

To start the app, run:

```sh
yarn install
yarn start
```

## markdown-docs demo

This app shows the `backstage-plugin-markdown-docs` plugin from this repository.
Run `yarn install` and `yarn start` here, open `http://localhost:3000`, then the
component `markdown-docs-demo` and its **Documentation** tab. The entity reads
its Markdown from `../plugin/example/docs` through the relative annotation in
`examples/markdown-docs/catalog-info.yaml`. See `../plugin/example/README.md`
for the proxy and clipboard notes.

The draw.io and LikeC4 addons are built into the frontend plugin. They render the
draw.io and LikeC4 blocks in the demo docs without a static draw.io viewer
script. The addon renderer libraries, including `@maxgraph/core`, `pako`,
`@likec4/language-services`, and `@likec4/diagram`, are optional peer
dependencies of the plugin. This app lists every addon library in
`packages/app/package.json`, because the demo uses every addon. An app that uses
only some addons needs only their packages. See the
[addons reference](../docs/reference/addons.md#install-addon-libraries).

Full plugin documentation is in [`docs/`](../docs/README.md). Start with the
[getting started tutorial](../docs/tutorials/getting-started.md) or the
[installation guide](../docs/how-to/install-in-backstage-app.md).

### Yarn version

Run the commands in this folder. `example-app` pins Yarn 4 in `.yarnrc.yml`
(`yarnPath`), so `yarn` is 4.13.0 here even when the `yarn` on your PATH is Yarn
1.22. That old yarn also reads `yarnPath` from `.yarnrc.yml`, so it runs the
pinned Yarn 4 too. The repository root is not a Yarn project: it uses npm and
`package-lock.json`. A `yarn` command run there uses Yarn 1 and fails with
"Command prettier not found" and similar errors.

### Plugin packages

The app refers to `../plugin/frontend` and `../plugin/backend` with `portal:`
dependencies in `packages/app/package.json` and `packages/backend/package.json`.
There are no copies inside `example-app`. Changes in `plugin/` apply to the app
directly; run `yarn install` in `example-app` again only when a plugin
`package.json` changes.

`yarn link:plugins` points `plugin/frontend/node_modules` and
`plugin/backend/node_modules` at `example-app/node_modules`, so TypeScript,
Jest and the bundler find packages from the plugin source files. The app
scripts run this step for you.

To check the optional addon libraries, run:

```sh
yarn verify:optional-addons
```

This command moves `katex` out of `node_modules`, runs `yarn tsc`, builds the
frontend and runs `packages/app/src/optional-addons.test.tsx`. The test expects
an install notice for the math blocks and normal DBML output. The command puts
`katex` back at the end.

CI (`.github/workflows/ci.yml`) runs the unit tests, `yarn tsc`, and the
browser tests in `example-app`.
