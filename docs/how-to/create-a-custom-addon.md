# Create a custom addon

The plugin accepts custom addons as extensions of the `markdown-docs` frontend plugin. An addon can change the rendered content or add a control to the Documentation toolbar. This guide shows how to write both kinds and register them in a Backstage app.

## Before you start

You need a Backstage app with the markdown-docs frontend plugin registered. You also need the new frontend system, as in [Install the plugin in a Backstage app](install-in-backstage-app.md).

Addons use the new frontend system. Import `AddonBlueprint` from `backstage-plugin-markdown-docs`.

## Understand the addon contract

An addon is a React component with these props:

```ts
type Props = {
  containerRef?: React.RefObject<HTMLElement>;
  content?: string;
};
```

`containerRef` points at the element that holds the rendered Markdown. `content` is the current Markdown text.

Addons have two locations:

| Location   | Purpose                                                          |
| ---------- | ---------------------------------------------------------------- |
| `Content`  | Changes the rendered Markdown. Return `null` from the component. |
| `Settings` | Adds a control to the toolbar above the documentation.           |

A `Content` addon runs on every page change. It should clean up the DOM that it added before it adds new elements.

## Add a content addon for a fenced block

The exported `useCodeBlocks` helper finds fenced code blocks with the languages you choose. It hides the source block, adds a wrapper element after it, and restores the source block if your render function throws.

Create `packages/app/src/modules/SayAddon.tsx`:

```tsx
import { useCodeBlocks } from 'backstage-plugin-markdown-docs';

export function SayAddon({
  containerRef,
  content,
}: {
  containerRef?: React.RefObject<HTMLElement>;
  content?: string;
}) {
  useCodeBlocks(
    containerRef,
    content,
    ['say'],
    'say',
    async (code, wrapper) => {
      if (!wrapper.isConnected) return;
      wrapper.textContent = `The block says: ${code}`;
    },
  );

  return null;
}
```

`useCodeBlocks` takes these arguments:

```ts
useCodeBlocks(containerRef, content, languages, name, render);
```

- `languages`: fence languages to match. Lowercase names, without the `language-` prefix.
- `name`: name for this addon. It is used in the wrapper class, the `data-md-addon` attribute, and the console warning.
- `render`: function that receives `(code, wrapper, pre)`. It can be async.

Write a block in a page that the entity shows:

````markdown
```say
hello from my addon
```
````

The code block is hidden and the wrapper shows `The block says: hello from my addon`.

If `render` throws, `useCodeBlocks` removes the wrapper, shows the source code again, and logs `[markdown-docs] say could not render a block` in the browser console.

## Add a content addon that changes the whole page

For changes that are not tied to a fenced block, use `useEffect` and clean up the nodes you add:

```tsx
import { useEffect } from 'react';

export function BannerAddon({
  containerRef,
  content,
}: {
  containerRef?: React.RefObject<HTMLElement>;
  content?: string;
}) {
  useEffect(() => {
    const container = containerRef?.current;
    if (!container) return;

    const banner = document.createElement('div');
    banner.className = 'my-banner';
    banner.textContent = 'Checked by my addon';
    banner.style.cssText =
      'border:1px solid #0969da;background:#ddf4ff;padding:0.5rem 0.75rem;border-radius:4px;margin-bottom:0.75rem;';
    container.prepend(banner);

    return () => banner.remove();
  }, [containerRef, content]);

  return null;
}
```

The effect runs again when `content` changes. The cleanup removes the old banner, so the page does not collect duplicate banners.

## Add a settings addon

A `Settings` addon returns a React element for the toolbar. It receives `containerRef`, so it can change the Markdown container:

```tsx
import { Button } from '@material-ui/core';

export function HighlightAddon({
  containerRef,
}: {
  containerRef?: React.RefObject<HTMLElement>;
}) {
  const toggle = () => {
    const container = containerRef?.current;
    if (!container) return;
    container.style.backgroundColor =
      container.style.backgroundColor === 'rgb(255, 250, 204)'
        ? ''
        : 'rgb(255, 250, 204)';
  };

  return <Button onClick={toggle}>Toggle background</Button>;
}
```

Return an element, not `null`. The toolbar renders your component next to the built-in TextSize button.

## Register the addon in the app

Wrap each addon extension in a frontend module with `pluginId: 'markdown-docs'`. Create `packages/app/src/modules/markdownDocsAddons.tsx`:

```tsx
import { createFrontendModule } from '@backstage/frontend-plugin-api';
import { AddonBlueprint } from 'backstage-plugin-markdown-docs';
import { BannerAddon } from './BannerAddon';
import { HighlightAddon } from './HighlightAddon';
import { SayAddon } from './SayAddon';

export const markdownDocsAddonsModule = createFrontendModule({
  pluginId: 'markdown-docs',
  extensions: [
    AddonBlueprint.make({
      name: 'say',
      params: { name: 'Say', location: 'Content', component: SayAddon },
    }),
    AddonBlueprint.make({
      name: 'banner',
      params: { name: 'Banner', location: 'Content', component: BannerAddon },
    }),
    AddonBlueprint.make({
      name: 'highlight',
      params: {
        name: 'Highlight',
        location: 'Settings',
        component: HighlightAddon,
      },
    }),
  ],
});
```

Add the module to the app features in `packages/app/src/App.tsx`:

```tsx
import markdownDocsPlugin from 'backstage-plugin-markdown-docs';
import { markdownDocsAddonsModule } from './modules/markdownDocsAddons';

export default createApp({
  features: [catalogPlugin, markdownDocsPlugin, markdownDocsAddonsModule],
});
```

Keep the modules your app already has. The extension names must be unique inside `pluginId: 'markdown-docs'`. Use names that do not collide with the built-in addons: `mermaid`, `copy-code`, `text-size`, `katex`, `mathjax`, `plantuml`, `d2`, `graphviz`, `vega`, `admonitions`, `markmap`, `dbml`, `mdx`, `code-languages`, `diff-terminal`, `chemistry-matrix`, `theorem-proof-algorithm`, and `additional-diagrams`.

## Test the addon

1. Start the app with `yarn start`.
2. Open an entity with Markdown documentation.
3. Check the block, page change, or toolbar control that your addon changes.
4. Switch between pages. The old DOM changes must disappear.
5. Trigger a render error. The source code must come back and the console must show the addon warning.

## Available exports

The package exports the addon API, the built-in addon components, `useCodeBlocks`, and `MarkdownBody`. See the [frontend API reference](../reference/frontend-api.md) for the full list.

## Related pages

- [Built-in addons reference](../reference/addons.md)
- [Frontend API reference](../reference/frontend-api.md)
- [Install the plugin in a Backstage app](install-in-backstage-app.md)
