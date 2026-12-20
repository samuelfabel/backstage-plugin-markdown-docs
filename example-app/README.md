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

The demo registers the two addon packages in `packages/app/src/App.tsx`. They render the draw.io and LikeC4 blocks in the demo docs without a static draw.io viewer script. The addon renderer libraries for the built-in addons are optional peer dependencies of the plugin.
This app lists every addon package in `packages/app/package.json`, because the
demo uses every addon. An app that uses only some addons needs only their
packages. See the [addons reference](../docs/reference/addons.md#install-addon-libraries).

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

### Plugin copies

`plugins/markdown-docs`, `plugins/markdown-docs-backend`,
`plugins/markdown-docs-drawio`, and `plugins/markdown-docs-likec4` are copies of
`../plugin/frontend`, `../plugin/backend`, `../plugin/addons/drawio`, and
`../plugin/addons/likec4`. A copy can go stale. `yarn start`,
`yarn tsc`, `yarn build:all`, `yarn build:backend`, `yarn build-image`,
`yarn test`, `yarn test:all`, `yarn test:e2e`, `yarn lint` and `yarn lint:all`
first run `yarn check:plugins`. The check lists each difference and exits with code 1, so
the app does not start and the build does not pass with an old copy. To copy the
plugin again, run:

```sh
yarn sync:plugins
```

The checker also has unit tests:

```sh
yarn test:checker
```

To check the optional addon libraries, run:

```sh
yarn verify:optional-addons
```

This command moves `katex` out of `node_modules`, runs `yarn tsc`, builds the
frontend and runs `packages/app/src/optional-addons.test.tsx`. The test expects
an install notice for the math blocks and normal DBML output. The command puts
`katex` back at the end.

A pre-commit hook in `.githooks/pre-commit` runs the same check before each
commit. The hook is not installed until you set
`git config core.hooksPath .githooks`.

CI (`.github/workflows/ci.yml`) runs the check, the unit tests, `yarn tsc`,
and the browser tests in `example-app`.
