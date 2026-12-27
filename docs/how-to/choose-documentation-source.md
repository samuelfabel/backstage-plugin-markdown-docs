# Choose the documentation source for an entity

This guide shows how to point a catalog entity at its Markdown files. You can use a local folder, a local file, a remote repository tree, or a remote Markdown file. You can also reuse the TechDocs annotations that the entity already has.

## Before you start

You need an entity in the Backstage catalog. The markdown-docs frontend and backend plugins must be installed. See [Install the plugin in a Backstage app](install-in-backstage-app.md) if they are not installed yet.

The backend resolves the source from the entity annotations. When two annotations are present, the order is:

1. `markdown-docs/source`
2. `backstage.io/techdocs-ref`
3. `backstage.io/source-location`

`markdown-docs/source` always wins. The full resolution rules are in the [entity annotations reference](../reference/entity-annotations.md).

## Use a local folder

Use a local folder when the backend runs on the same machine as the Markdown files. This is useful for development and for small internal setups.

In the entity YAML, set `markdown-docs/source` to the folder path:

```yaml
apiVersion: backstage.io/v1alpha1
kind: Component
metadata:
  name: my-service
  annotations:
    markdown-docs/source: /srv/docs/my-service
spec:
  type: service
  lifecycle: production
  owner: my-team
```

A relative path is resolved against the working directory of the backend process. In `example-app`, the backend runs from `packages/backend`, so the demo entity uses `../../../plugin/example/docs`.

The backend lists all `.md`, `.mdx`, and `.ipynb` files under the folder, including subfolders. It skips hidden files, hidden folders, and `node_modules`. The file list is sorted.

You can also use a `file://` URL:

```yaml
metadata:
  annotations:
    markdown-docs/source: file:///srv/docs/my-service
```

## Use a single local Markdown file

Set `markdown-docs/source` to a `.md`, `.mdx`, or `.ipynb` file to show only that page:

```yaml
metadata:
  annotations:
    markdown-docs/source: /srv/docs/my-service/README.md
```

The page has no file list. The plugin reads the file directly.

## Use a remote repository tree

Use a repository tree URL when the Markdown files live in GitHub, GitLab, Bitbucket, or another source that your Backstage app can read with its URL reader.

```yaml
metadata:
  annotations:
    markdown-docs/source: https://github.com/org/repo/tree/main/docs
```

The backend asks the Backstage URL reader for the tree. It lists the `.md`, `.mdx`, and `.ipynb` files in the tree and sorts their paths. The paths are relative to the tree you point at.

Examples of tree URLs:

```yaml
# GitHub
markdown-docs/source: https://github.com/org/repo/tree/main/docs

# GitLab
markdown-docs/source: https://gitlab.com/group/repo/-/tree/main/docs

# Bitbucket
markdown-docs/source: https://bitbucket.org/workspace/repo/src/main/docs
```

Your Backstage app must have the matching integration configured. The plugin uses the URL reader from the Backstage backend, so the same credentials and integrations that TechDocs uses also apply here.

## Use a single remote Markdown file

Set `markdown-docs/source` to a direct `.md`, `.mdx`, or `.ipynb` URL:

```yaml
metadata:
  annotations:
    markdown-docs/source: https://raw.githubusercontent.com/org/repo/main/docs/README.md
```

The plugin lists one page and reads the URL with the URL reader. The file name in the page list comes from the URL path. The page has no file list.

## Reuse TechDocs annotations

If the entity already has `backstage.io/techdocs-ref`, you do not need to add `markdown-docs/source`. The backend tries these forms:

- `github:https://github.com/org/repo?path=/docs` uses the URL after the `github:` prefix.
- `gitlab:` and `bitbucket:` work the same way.
- `dir:.` or `dir:docs` uses `backstage.io/source-location` as the base URL and, for `dir:docs`, adds `?path=/docs`.
- A value that contains `://` is used as the source URL directly.

Example with `dir:`:

```yaml
metadata:
  annotations:
    backstage.io/techdocs-ref: dir:docs
    backstage.io/source-location: url:https://github.com/org/repo/tree/main
```

This resolves to `https://github.com/org/repo/tree/main?path=/docs`.

If `dir:` is used without `backstage.io/source-location`, the plugin finds no source.

## Use `backstage.io/source-location` alone

If the entity has no `markdown-docs/source` and no usable `backstage.io/techdocs-ref`, the backend uses `backstage.io/source-location`. It removes an optional `url:` prefix.

```yaml
metadata:
  annotations:
    backstage.io/source-location: url:https://github.com/org/repo/tree/main/docs
```

## Check the result

Open the entity in Backstage and select the **Documentation** tab. The tab path is `markdown-docs`.

The plugin lists the files on the left when the source has more than one file. It opens `README.md` first when that file exists. Otherwise it opens the first file in sorted order. Click another file name to switch pages.

To check the backend response, call the tree endpoint. Add your Backstage credentials if your app requires authentication:

```sh
curl "http://localhost:7007/api/markdown-docs/tree?entityRef=component:default/my-service"
```

A correct response looks like this:

```json
{
  "files": ["README.md", "guides/setup.md"]
}
```

If the tab shows an error, check these common causes:

| Error                                           | Cause                                                                                  |
| ----------------------------------------------- | -------------------------------------------------------------------------------------- |
| `Could not load docs list (404)`                | The entity has no supported source annotation, or the entity is not in the catalog.    |
| `Could not load docs list (500)`                | The backend could not read the folder or URL. Check the backend log.                   |
| `Could not load docs (404)`                     | The selected file does not exist in a local source or a remote tree.                   |
| `Could not load docs (500)`                     | The backend could not read the selected file or the remote URL. Check the backend log. |
| Local folder shows no files or the wrong folder | The relative path is resolved from the backend working directory.                      |
| Remote source fails                             | Check the provider URL, branch name, and Backstage integration.                        |

## Related pages

- [Entity annotations reference](../reference/entity-annotations.md): full resolution rules and file listing rules.
- [HTTP API reference](../reference/http-api.md): request and response details for `/tree` and `/content`.
- [Install the plugin in a Backstage app](install-in-backstage-app.md): setup steps for a new app.
