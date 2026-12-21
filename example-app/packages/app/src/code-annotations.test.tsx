import { render } from '@testing-library/react';
import { MarkdownBody } from 'backstage-plugin-markdown-docs';

describe('code annotations', () => {
  it('strips markers and renders an annotation list', () => {
    const content = [
      '```ts',
      'const answer = 42; // (1)',
      'console.log(answer); // (2)',
      '```',
      '',
      '1. Set the value.',
      '2. Print it.',
    ].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    const wrapper = container.querySelector('.markdown-docs-annotated-code');
    expect(wrapper).not.toBeNull();

    const code = wrapper!.querySelector('pre code');
    expect(code?.textContent).toContain('const answer = 42;');
    expect(code?.textContent).not.toContain('// (1)');
    expect(code?.textContent).not.toContain('// (2)');
    expect(
      wrapper!.querySelectorAll(
        '.markdown-docs-code-line .markdown-docs-annotation-marker',
      ),
    ).toHaveLength(2);

    const list = wrapper!.querySelector('ol.markdown-docs-annotations');
    expect(list).not.toBeNull();
    const items = list!.querySelectorAll('li');
    expect(items).toHaveLength(2);
    expect(items[0].textContent).toContain('(1)');
    expect(items[0].textContent).toContain('Set the value.');
    expect(items[1].textContent).toContain('(2)');
    expect(items[1].textContent).toContain('Print it.');

    expect(container.querySelectorAll('ol')).toHaveLength(1);
    expect(container.querySelector('.hljs-keyword')?.textContent).toBe('const');
  });

  it('keeps the code and list unchanged when markers do not match', () => {
    const content = [
      '```ts',
      'const answer = 42; // (2)',
      '```',
      '',
      '1. Set the value.',
    ].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    expect(container.querySelector('.markdown-docs-annotated-code')).toBeNull();
    expect(container.querySelector('pre code')?.textContent).toContain(
      '// (2)',
    );
    expect(container.querySelector('ol')?.textContent).toContain(
      'Set the value.',
    );
  });
});
