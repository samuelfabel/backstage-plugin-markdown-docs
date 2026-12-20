# Use the copy button and text size controls

Two built-in addons change the page controls without rendering a content block. They need no extra packages.

## Copy code from a block

The CopyCode addon adds a copy button to every visible fenced code block. It skips blocks hidden by diagram addons.

Write a normal fenced code block:

````markdown
```js
console.log('copy me');
```
````

Select the copy icon in the top-right corner of the block. The button tooltip and accessible label are:

- `Copy code` when it is ready.
- `Copied` after a successful copy.
- `Copy failed` when the browser blocks the write.

The button returns to `Copy code` after 1500 ms.

The clipboard API needs permission for the page origin. A remote or preview browser can block the write. In that case, the button shows `Copy failed`. Allow clipboard permission for the origin if you need the button to work there.

## Change the documentation text size

The TextSize addon adds a toolbar button above the documentation. Each click increases the text size by 10%, from 100% to 150%. The next click after 150% returns to 100%.

The addon applies the size to the Markdown body only, not to the rest of the Backstage app. The size starts at 100% when the Documentation tab opens again.

## Check the result

1. Start `example-app` with `yarn start`.
2. Open the `markdown-docs-demo` entity and select the **Documentation** tab.
3. Select the copy icon on the `js` code block in `README.md`. The tooltip and accessible label must change to `Copied` or `Copy failed`.
4. Select the text size button in the toolbar several times. The text must grow by 10% each time and return to 100% after 150%.

## Related pages

- [Built-in addons reference](../reference/addons.md)
- [Markdown support reference](../reference/markdown-support.md)
- [Create a custom addon](create-a-custom-addon.md)
