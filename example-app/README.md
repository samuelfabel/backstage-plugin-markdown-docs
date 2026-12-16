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

### Yarn version

Run the commands in this folder. `example-app` pins Yarn 4 in `.yarnrc.yml`
(`yarnPath`), so `yarn` is 4.13.0 here even when the `yarn` on your PATH is Yarn
1.22. That old yarn also reads `yarnPath` from `.yarnrc.yml`, so it runs the
pinned Yarn 4 too. The repository root is not a Yarn project: it uses npm and
`package-lock.json`. A `yarn` command run there uses Yarn 1 and fails with
"Command prettier not found" and similar errors.

### Plugin copies

`plugins/markdown-docs` and `plugins/markdown-docs-backend` are copies of
`../plugin/frontend` and `../plugin/backend`. A copy can go stale. `yarn start`,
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

A pre-commit hook in `.githooks/pre-commit` runs the same check before each
commit. The hook is not installed until you set
`git config core.hooksPath .githooks`.

CI (`.github/workflows/ci.yml`) runs the check, the unit tests and
`yarn tsc` in `example-app`.
