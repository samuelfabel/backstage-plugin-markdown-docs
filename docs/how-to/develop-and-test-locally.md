# Develop and test the plugin locally

This guide shows how to run the repository app, sync the plugin copies, and run the checks that the repository provides.

## Before you start

You need:

- Node.js 24 or a compatible version. `example-app` declares Node `^24.15.0 || ^26.13.0`.
- Yarn. `example-app` pins Yarn 4.13.0 in `.yarnrc.yml`.
- Network access for the first `yarn install`.

Run commands in the `example-app` folder. The repository root is not a Yarn project: it uses npm and `package-lock.json`.

## Install and start the app

```sh
cd example-app
yarn install
yarn start
```

The frontend runs on `http://localhost:3000`. The backend runs on `http://localhost:7007`.

Open the app, select **Enter** to sign in as a guest, open the `markdown-docs-demo` component, and select the **Documentation** tab. The URL ends in `/markdown-docs`.

## Sync the plugin copies

`example-app` runs copies of the plugin packages:

| Repository package     | App copy                                    |
| ---------------------- | ------------------------------------------- |
| `plugin/frontend`      | `example-app/plugins/markdown-docs`         |
| `plugin/backend`       | `example-app/plugins/markdown-docs-backend` |
| `plugin/addons/drawio` | `example-app/plugins/markdown-docs-drawio`  |
| `plugin/addons/likec4` | `example-app/plugins/markdown-docs-likec4`  |

Edit the packages in `plugin/`, not the copies. Then copy them into the app:

```sh
yarn sync:plugins
```

`yarn start`, `yarn tsc`, `yarn build:all`, `yarn build:backend`, `yarn build-image`, `yarn test`, `yarn test:all`, `yarn test:e2e`, `yarn lint`, and `yarn lint:all` run `yarn check:plugins` first. The check lists each difference and exits with code 1 when a copy is out of date.

Run the check alone with:

```sh
yarn check:plugins
```

The check script has unit tests:

```sh
yarn test:checker
```

A pre-commit hook in `.githooks/pre-commit` runs the same check. Install it once with:

```sh
git config core.hooksPath .githooks
```

## Run the typecheck and tests

```sh
yarn tsc
yarn test
```

`yarn tsc` checks the app and the plugin copies. `yarn test` runs the Backstage test suite for the app.

To run only the optional addon test:

```sh
CI=true yarn workspace app test optional-addons --runInBand
```

## Run the browser tests

The browser tests use Playwright. They open the demo documentation page and check the draw.io and LikeC4 blocks, the source code shown for broken blocks, and the syntax highlighting of fenced and inline code.

`playwright.config.ts` uses the `chrome` channel by default. Install Chrome and its system packages once:

```sh
yarn playwright install --with-deps chrome
```

Then run the tests from `example-app`:

```sh
yarn test:e2e
```

To use another browser channel, set `PLAYWRIGHT_CHANNEL`. For example, install the bundled Chromium and run the tests with it:

```sh
yarn playwright install chromium
PLAYWRIGHT_CHANNEL=chromium yarn test:e2e
```

Playwright builds the app with `yarn workspace app build` and starts the backend on `http://localhost:7007`. The backend serves the built app and the API. Playwright does not use the dev server on `http://localhost:3000`, because it uses about 3 GB of memory. Stop any server on port 7007 first. Playwright runs the tests one at a time to keep memory low on small machines. To test an app that is already running at another URL, set `PLAYWRIGHT_URL`. The HTML report is in `e2e-test-report/`.

## Check the optional addon libraries

The built-in addon renderer libraries are optional peer dependencies. To check the missing-package path, run:

```sh
yarn verify:optional-addons
```

This command:

1. Moves `katex` out of `node_modules`.
2. Runs `yarn tsc`.
3. Builds the frontend with `yarn workspace app build`.
4. Runs `packages/app/src/optional-addons.test.tsx`.
5. Restores `katex`.

The test checks that a math block shows the install notice while DBML, whose library is still installed, renders its output.

## Build the app

```sh
yarn build:all
```

The build runs the plugin copy check first. To build only the backend:

```sh
yarn build:backend
```

## Change the PlantUML server

PlantUML uses the public server by default. To use another server, edit `PLANTUML_SERVER` in `plugin/frontend/src/addons/PlantUMLAddon.tsx`, run `yarn sync:plugins`, and start the app again.

## Check the documentation links

After you edit files in `docs/` or a README, run Prettier from the repository root:

```sh
node example-app/node_modules/prettier/bin-prettier.js --write \
  --config example-app/node_modules/@backstage/cli/config/prettier.json \
  README.md docs plugin/README.md plugin/example/README.md example-app/README.md
```

Check that every relative Markdown link points at an existing file before you finish.

## Related pages

- [See the Documentation tab in the example app](../tutorials/getting-started.md)
- [Install the plugin in a Backstage app](install-in-backstage-app.md)
- [Choose the documentation source for an entity](choose-documentation-source.md)
