import { fireEvent, render } from '@testing-library/react';
import { MarkdownBody } from 'backstage-plugin-markdown-docs';

describe('relative URLs', () => {
  it('rewrites relative link and image URLs against the source path', () => {
    const content = [
      '[Other](./other.md#section)',
      '',
      '![Diagram](./img.png)',
    ].join('\n');

    const { container } = render(
      <MarkdownBody
        content={content}
        entityRef="component:default/demo"
        sourcePath="docs/guide.md"
      />,
    );

    const link = container.querySelector('a');
    expect(link?.getAttribute('href')).toBe(
      '/api/markdown-docs/content?entityRef=component%3Adefault%2Fdemo&path=docs%2Fother.md#section',
    );

    const image = container.querySelector('img');
    expect(image?.getAttribute('src')).toBe(
      '/api/markdown-docs/content?entityRef=component%3Adefault%2Fdemo&path=docs%2Fimg.png',
    );
  });

  it('keeps absolute and fragment URLs unchanged', () => {
    const content = [
      '[External](https://example.com)',
      '',
      '[Section](#section)',
    ].join('\n');

    const { container } = render(
      <MarkdownBody
        content={content}
        entityRef="component:default/demo"
        sourcePath="docs/guide.md"
      />,
    );

    expect(
      container.querySelector('a[href="https://example.com"]'),
    ).not.toBeNull();
    expect(container.querySelector('a[href="#section"]')).not.toBeNull();
  });

  it('opens a relative Markdown link inside the docs tab', () => {
    const onSelectFile = jest.fn();
    const content = '[Other](./other.md#section)';

    const { container } = render(
      <MarkdownBody
        content={content}
        entityRef="component:default/demo"
        sourcePath="docs/guide.md"
        onSelectFile={onSelectFile}
      />,
    );

    const link = container.querySelector('a');
    expect(link).not.toBeNull();
    fireEvent.click(link!);

    expect(onSelectFile).toHaveBeenCalledWith('docs/other.md');
  });
});
