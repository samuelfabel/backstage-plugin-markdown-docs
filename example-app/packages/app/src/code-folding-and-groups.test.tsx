import { render } from '@testing-library/react';
import { MarkdownBody } from 'backstage-plugin-markdown-docs';

describe('code folding', () => {
  it('folds a long block after ten lines by default and keeps a title', () => {
    const code = Array.from(
      { length: 12 },
      (_, index) => `const value${index + 1} = ${index + 1};`,
    );
    const content = [
      '```js fold title="app.js"',
      ...code,
      '```',
    ].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    const wrapper = container.querySelector(
      '.markdown-docs-code-block.markdown-docs-foldable',
    );
    expect(wrapper).not.toBeNull();
    expect(
      wrapper!.querySelector('.markdown-docs-code-title')?.textContent,
    ).toBe('app.js');

    const input = wrapper!.querySelector(
      'input.markdown-docs-fold-input',
    ) as HTMLInputElement;
    expect(input).not.toBeNull();
    expect(input.type).toBe('checkbox');
    expect(input.checked).toBe(false);

    const label = wrapper!.querySelector('.markdown-docs-fold-label');
    expect(label?.getAttribute('for')).toBe(input.id);
    expect(label?.textContent).toContain('Show all (12 lines)');
    expect(label?.textContent).toContain('Show less');

    const lines = wrapper!.querySelectorAll('.markdown-docs-code-line');
    expect(lines).toHaveLength(12);
    expect(lines[9].classList.contains('markdown-docs-fold-hidden')).toBe(
      false,
    );
    expect(lines[10].classList.contains('markdown-docs-fold-hidden')).toBe(
      true,
    );
    expect(lines[11].classList.contains('markdown-docs-fold-hidden')).toBe(
      true,
    );
    expect(wrapper!.querySelector('.hljs-keyword')?.textContent).toBe('const');
  });

  it('uses a custom visible line count with fold="N"', () => {
    const content = [
      '```python fold="3"',
      'a = 1',
      'b = 2',
      'c = 3',
      'd = 4',
      'e = 5',
      '```',
    ].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    const wrapper = container.querySelector('.markdown-docs-foldable');
    expect(wrapper).not.toBeNull();
    expect(
      wrapper!.querySelector('.markdown-docs-fold-label')?.textContent,
    ).toContain('Show all (5 lines)');
    const lines = wrapper!.querySelectorAll('.markdown-docs-code-line');
    expect(lines).toHaveLength(5);
    expect(lines[2].classList.contains('markdown-docs-fold-hidden')).toBe(
      false,
    );
    expect(lines[3].classList.contains('markdown-docs-fold-hidden')).toBe(
      true,
    );
    expect(lines[4].classList.contains('markdown-docs-fold-hidden')).toBe(
      true,
    );
  });

  it('accepts the fold option in an attribute list', () => {
    const content = [
      '```js',
      'const a = 1;',
      'const b = 2;',
      'const c = 3;',
      '```',
      '{: fold="2" }',
    ].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    const wrapper = container.querySelector('.markdown-docs-foldable');
    expect(wrapper).not.toBeNull();
    const lines = wrapper!.querySelectorAll('.markdown-docs-code-line');
    expect(lines).toHaveLength(3);
    expect(lines[1].classList.contains('markdown-docs-fold-hidden')).toBe(
      false,
    );
    expect(lines[2].classList.contains('markdown-docs-fold-hidden')).toBe(
      true,
    );
  });

  it('leaves short blocks and fold="0" blocks open', () => {
    const short = ['```js fold="5"', 'const a = 1;', 'const b = 2;', '```'].join(
      '\n',
    );
    const first = render(<MarkdownBody content={short} />);
    expect(first.container.querySelector('.markdown-docs-foldable')).toBeNull();
    expect(
      first.container.querySelector('input.markdown-docs-fold-input'),
    ).toBeNull();
    expect(first.container.querySelector('pre code')).not.toBeNull();

    const disabled = [
      '```js fold="0"',
      ...Array.from({ length: 12 }, (_, index) => `const v${index} = ${index};`),
      '```',
    ].join('\n');
    const second = render(<MarkdownBody content={disabled} />);
    expect(second.container.querySelector('.markdown-docs-foldable')).toBeNull();
  });
});

describe('code groups and content tabs', () => {
  it('groups consecutive code blocks under tabs', () => {
    const content = [
      '=== "Python"',
      '    ```python',
      '    def greet():',
      '        return "hi"',
      '    ```',
      '',
      '=== "JavaScript"',
      '    ```js',
      '    function greet() { return "hi"; }',
      '    ```',
    ].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    const group = container.querySelector('.markdown-docs-tabs');
    expect(group).not.toBeNull();
    const inputs = Array.from(
      group!.querySelectorAll('input.markdown-docs-tab-input'),
    ) as HTMLInputElement[];
    expect(inputs).toHaveLength(2);
    expect(inputs[0].type).toBe('radio');
    expect(inputs[0].name).toBe(inputs[1].name);
    expect(inputs[0].checked).toBe(true);
    expect(inputs[1].checked).toBe(false);

    const labels = Array.from(
      group!.querySelectorAll('.markdown-docs-tab-label'),
    );
    expect(labels.map(label => label.textContent)).toEqual([
      'Python',
      'JavaScript',
    ]);
    expect(labels[0].getAttribute('for')).toBe(inputs[0].id);
    expect(labels[1].getAttribute('for')).toBe(inputs[1].id);

    const contents = group!.querySelectorAll('.markdown-docs-tab-content');
    expect(contents).toHaveLength(2);
    expect(contents[0].querySelector('.hljs-keyword')?.textContent).toBe('def');
    expect(contents[1].querySelector('.hljs-keyword')?.textContent).toBe(
      'function',
    );
  });

  it('selects the tab marked with ===+ and supports other content', () => {
    const content = [
      '=== "First"',
      '    Alpha **text**.',
      '',
      '===+ "Second"',
      '    Beta paragraph.',
    ].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    const inputs = Array.from(
      container.querySelectorAll('input.markdown-docs-tab-input'),
    ) as HTMLInputElement[];
    expect(inputs).toHaveLength(2);
    expect(inputs[0].checked).toBe(false);
    expect(inputs[1].checked).toBe(true);
    const contents = container.querySelectorAll('.markdown-docs-tab-content');
    expect(contents[0].querySelector('strong')?.textContent).toBe('text');
    expect(contents[1].textContent).toContain('Beta paragraph.');
  });

  it('starts a new tab group with ===!', () => {
    const content = [
      '=== "Group A"',
      '    Alpha.',
      '',
      '===! "Group B"',
      '    Beta.',
    ].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    const groups = container.querySelectorAll('.markdown-docs-tabs');
    expect(groups).toHaveLength(2);
    expect(
      groups[0].querySelector('.markdown-docs-tab-label')?.textContent,
    ).toBe('Group A');
    expect(
      groups[1].querySelector('.markdown-docs-tab-label')?.textContent,
    ).toBe('Group B');
  });

  it('keeps fence options on the code block inside each tab', () => {
    const content = [
      '=== "One"',
      '    ```js title="one.js"',
      '    const one = 1;',
      '    ```',
      '',
      '=== "Two"',
      '    ```js fold="1"',
      '    const two = 2;',
      '    const three = 3;',
      '    ```',
    ].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    const contents = container.querySelectorAll('.markdown-docs-tab-content');
    expect(
      contents[0].querySelector('.markdown-docs-code-title')?.textContent,
    ).toBe('one.js');
    const folded = contents[1].querySelector('.markdown-docs-foldable');
    expect(folded).not.toBeNull();
    const lines = folded!.querySelectorAll('.markdown-docs-code-line');
    expect(lines).toHaveLength(2);
    expect(lines[1].classList.contains('markdown-docs-fold-hidden')).toBe(
      true,
    );
  });

  it('does not read tabs inside a fenced code block as tabs', () => {
    const content = [
      '````markdown',
      '=== "Example"',
      '    Not a tab.',
      '````',
    ].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    expect(container.querySelector('.markdown-docs-tabs')).toBeNull();
    expect(container.querySelector('pre code')?.textContent).toContain(
      '=== "Example"',
    );
  });
});
