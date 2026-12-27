# Add admonitions and MDX blocks

This guide shows how to add callout boxes with the Admonitions addon and how to compile MDX content inside a Markdown page with the MDX addon.

## Add admonitions

The Admonitions addon needs no extra package. Write either MkDocs style or GitHub style.

### MkDocs style

Use `!!!` with a type and an optional title. The body is the next block after the `!!!` line:

```markdown
!!! tip "MkDocs style"

This text is the body of the tip box.
```

### GitHub style

Use a blockquote whose first paragraph starts with `[!TYPE]`:

```markdown
> [!WARNING]
> This text is the body of the warning box.
```

Supported types are `note`, `tip`, `info`, `important`, `warning`, `caution`, `danger`, and `error`. Each type has a color and a default title. An unknown type is left as normal Markdown.

The addon hides the original paragraph or blockquote and inserts a colored box after it. When the page changes, the old boxes are removed.

## Add MDX blocks

The MDX addon compiles only the content inside a fenced `mdx` block. The rest of the page stays plain Markdown.

### Install the MDX library

The MDX addon needs the optional peer dependency `@mdx-js/mdx`. Add it to `packages/app/package.json` in `dependencies`, then run `yarn install`:

```json
"@mdx-js/mdx": "^3.1.1"
```

You can also run:

```sh
yarn workspace app add @mdx-js/mdx
```

If the package is missing, the app still builds. The block stays as source code and shows a notice with the install command.

### Write an MDX block

````markdown
```mdx
# Hello from MDX

The MDX addon compiled this block.
```
````

The addon compiles the block and mounts the result inside the page. A failure restores the source code and logs `[markdown-docs] mdx could not render a block`.

MDX blocks compile and run code in the page, so use them only with trusted documentation. The addon removes unsafe HTML elements, event handlers, unsafe URLs, and `dangerouslySetInnerHTML` props from the rendered output.

The plugin also lists `.mdx` files in a documentation source. Those files go through the normal Markdown renderer. To compile JSX or MDX expressions, put the content inside a fenced `mdx` block.

## Check the result

1. Start `example-app` with `yarn start`.
2. Open the `markdown-docs-demo` entity and select the **Documentation** tab.
3. On `README.md`, confirm that the tip box, the warning box, and the compiled MDX heading appear.
4. Open `broken.md`. Invalid blocks must show their source code again.

## Related pages

- [Built-in addons reference](../reference/addons.md)
- [Markdown support reference](../reference/markdown-support.md)
- [Create a custom addon](create-a-custom-addon.md)
