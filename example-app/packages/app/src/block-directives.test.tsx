import { render } from '@testing-library/react';
import { MarkdownBody } from 'backstage-plugin-markdown-docs';

describe('block directives', () => {
  it('groups /// tab blocks into one set of tabs', () => {
    const content = [
      '/// tab | Python',
      '```python',
      'def greet():',
      '    return "hi"',
      '```',
      '///',
      '',
      '/// tab | JavaScript',
      '```js',
      'function greet() { return "hi"; }',
      '```',
      '///',
    ].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    const groups = container.querySelectorAll('.markdown-docs-tabs');
    expect(groups).toHaveLength(1);
    const inputs = Array.from(
      groups[0].querySelectorAll('input.markdown-docs-tab-input'),
    ) as HTMLInputElement[];
    expect(inputs).toHaveLength(2);
    expect(inputs[0].name).toBe(inputs[1].name);
    expect(inputs[0].checked).toBe(true);
    expect(inputs[1].checked).toBe(false);

    const labels = Array.from(
      groups[0].querySelectorAll('.markdown-docs-tab-label'),
    );
    expect(labels.map(label => label.textContent)).toEqual([
      'Python',
      'JavaScript',
    ]);
    const contents = groups[0].querySelectorAll('.markdown-docs-tab-content');
    expect(contents).toHaveLength(2);
    expect(contents[0].querySelector('.hljs-keyword')?.textContent).toBe('def');
    expect(contents[1].querySelector('.hljs-keyword')?.textContent).toBe(
      'function',
    );
  });

  it('supports select and new options in tab blocks', () => {
    const content = [
      '/// tab | First',
      'First tab.',
      '///',
      '',
      '/// tab | Second',
      'select: true',
      'Second tab.',
      '///',
      '',
      '/// tab | Third',
      'new: true',
      'Third tab.',
      '///',
    ].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    const groups = container.querySelectorAll('.markdown-docs-tabs');
    expect(groups).toHaveLength(2);

    const firstInputs = Array.from(
      groups[0].querySelectorAll('input.markdown-docs-tab-input'),
    ) as HTMLInputElement[];
    expect(firstInputs).toHaveLength(2);
    expect(firstInputs[0].checked).toBe(false);
    expect(firstInputs[1].checked).toBe(true);
    expect(groups[0].textContent).toContain('First tab.');
    expect(groups[0].textContent).toContain('Second tab.');
    expect(groups[0].textContent).not.toContain('select: true');

    expect(
      groups[1].querySelector('.markdown-docs-tab-label')?.textContent,
    ).toBe('Third');
    expect(groups[1].textContent).toContain('Third tab.');
  });

  it('wraps an image in a figure with a caption', () => {
    const content = [
      '![Logo](logo.png)',
      '',
      '/// caption',
      'Fruit **count**',
      '///',
    ].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    const figure = container.querySelector('figure.markdown-docs-figure');
    expect(figure).not.toBeNull();
    expect(figure!.querySelector('img')?.getAttribute('alt')).toBe('Logo');
    const caption = figure!.querySelector('figcaption');
    expect(caption?.textContent).toBe('Fruit count');
    expect(caption?.querySelector('strong')?.textContent).toBe('count');
  });

  it('wraps a table and supports nested captions', () => {
    const tableCaption = [
      '| Fruit | Amount |',
      '| ----- | ------ |',
      '| Apple | 20 |',
      '',
      '/// caption',
      'Fruit count',
      '///',
    ].join('\n');
    const tableRender = render(<MarkdownBody content={tableCaption} />);
    const tableFigure = tableRender.container.querySelector(
      'figure.markdown-docs-figure',
    );
    expect(tableFigure?.querySelector('table')).not.toBeNull();
    expect(tableFigure?.querySelector('figcaption')?.textContent).toBe(
      'Fruit count',
    );

    const nestedContent = [
      '![Logo](logo.png)',
      '',
      '/// caption',
      'Inner',
      '///',
      '',
      '/// caption',
      'Outer',
      '///',
    ].join('\n');
    const { container } = render(<MarkdownBody content={nestedContent} />);

    const figures = container.querySelectorAll('figure');
    expect(figures).toHaveLength(2);
    const outer = figures[0];
    const outerCaption = Array.from(outer.children).find(
      child => child.tagName === 'FIGCAPTION',
    );
    expect(outerCaption?.textContent).toBe('Outer');
    const inner = outer.querySelector('figure');
    expect(inner).not.toBeNull();
    expect(inner!.querySelector('figcaption')?.textContent).toBe('Inner');
    expect(inner!.querySelector('img')).not.toBeNull();
  });

  it('prepends a caption with the < marker', () => {
    const content = [
      '![Logo](logo.png)',
      '',
      '/// caption | <',
      'Top caption',
      '///',
    ].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    const figure = container.querySelector('figure.markdown-docs-figure');
    expect(figure?.firstElementChild?.tagName).toBe('FIGCAPTION');
    expect(figure?.lastElementChild?.querySelector('img')).not.toBeNull();
  });

  it('wraps Markdown in an HTML element with classes, id, and attributes', () => {
    const content = [
      '/// html | div.callout-box #custom [ title = "Info" ] [ data-kind = "note" ]',
      'Markdown **inside** a div.',
      '///',
    ].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    const box = container.querySelector('div#custom.callout-box');
    expect(box).not.toBeNull();
    expect(box?.getAttribute('title')).toBe('Info');
    expect(box?.getAttribute('data-kind')).toBe('note');
    expect(box?.querySelector('strong')?.textContent).toBe('inside');
  });

  it('supports nested block directives and removes event attributes', () => {
    const content = [
      '/// html | section.panel [ onclick = "alert(1)" ]',
      '/// tab | Nested',
      'Nested tab content.',
      '///',
      '///',
    ].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    const panel = container.querySelector('section.panel');
    expect(panel).not.toBeNull();
    expect(panel?.getAttribute('onclick')).toBeNull();
    expect(
      panel?.querySelector('.markdown-docs-tabs .markdown-docs-tab-label')
        ?.textContent,
    ).toBe('Nested');
    expect(panel?.textContent).toContain('Nested tab content.');
  });

  it('does not read directives inside a fenced code block as blocks', () => {
    const content = [
      '```markdown',
      '/// tab | Example',
      'Not a tab.',
      '///',
      '```',
    ].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    expect(container.querySelector('.markdown-docs-tabs')).toBeNull();
    expect(container.querySelector('pre code')?.textContent).toContain(
      '/// tab | Example',
    );
  });
});
