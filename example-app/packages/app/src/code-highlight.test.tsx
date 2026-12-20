import { render } from '@testing-library/react';
import { MarkdownBody } from 'backstage-plugin-markdown-docs';

const jsBlock = [
  '```js title="app.js" linenos linewrap hl_lines="1 3"',
  'const answer = 42;',
  '// show the value',
  'console.log(`value: ${answer}`);',
  '```',
].join('\n');

describe('fenced code highlighting', () => {
  it('highlights js blocks with title, line numbers, and highlighted lines', () => {
    const { container } = render(<MarkdownBody content={jsBlock} />);

    expect(
      container.querySelector('.markdown-docs-code-title')?.textContent,
    ).toBe('app.js');
    const pre = container.querySelector('pre');
    expect(pre?.className).toContain('linenos');
    expect(pre?.className).toContain('linewrap');
    expect(pre?.className).toContain('markdown-docs-pre');

    const lines = container.querySelectorAll('.markdown-docs-code-line');
    expect(lines).toHaveLength(3);
    expect(lines[0].classList.contains('hl')).toBe(true);
    expect(lines[1].classList.contains('hl')).toBe(false);
    expect(lines[2].classList.contains('hl')).toBe(true);

    expect(container.querySelector('.hljs-keyword')?.textContent).toBe('const');
    expect(container.querySelector('.hljs-number')?.textContent).toBe('42');
    expect(container.querySelector('.hljs-comment')?.textContent).toBe(
      '// show the value',
    );
    expect(container.querySelector('.hljs-title')?.textContent).toBe('log');
    expect(pre?.textContent).toContain('const answer = 42;');
  });

  it('renders an unknown language as plain text', () => {
    const content = [
      '```unknownlang',
      '<script>alert("x")</script>',
      'const a = 1;',
      '```',
    ].join('\n');
    const { container } = render(<MarkdownBody content={content} />);

    expect(container.querySelector('script')).toBeNull();
    const code = container.querySelector('pre code');
    expect(code?.textContent).toContain('<script>alert("x")</script>');
    expect(code?.querySelector('.hljs-keyword')).toBeNull();
    expect(container.innerHTML).toContain('&lt;script&gt;');
  });

  it('escapes HTML inside a highlighted block', () => {
    const content = [
      '```js',
      'const html = "<img src=x onerror=alert(1)>";',
      '```',
    ].join('\n');
    const { container } = render(<MarkdownBody content={content} />);

    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('.hljs-string')?.textContent).toBe(
      '"<img src=x onerror=alert(1)>"',
    );
    expect(container.innerHTML).not.toContain('<img');
  });

  it('supports codehilite classes and attribute lists', () => {
    const content = [
      '```python',
      'def greet(name):',
      '    return f"Hello {name}"',
      '```',
      '{: .codehilite .linenums hl_lines="2"}',
    ].join('\n');
    const { container } = render(<MarkdownBody content={content} />);

    const pre = container.querySelector('pre');
    expect(pre?.className).toContain('codehilite');
    expect(pre?.className).toContain('linenums');
    expect(pre?.className).toContain('linenos');
    const lines = container.querySelectorAll('.markdown-docs-code-line');
    expect(lines).toHaveLength(2);
    expect(lines[1].classList.contains('hl')).toBe(true);
    expect(container.querySelector('.hljs-keyword')?.textContent).toBe('def');
    expect(container.querySelector('.hljs-string')?.textContent).toContain(
      'Hello',
    );
  });

  it('supports tilde fences, inline highlighting, and plain inline code', () => {
    const content = [
      '~~~js',
      'let x = 1;',
      '~~~',
      '',
      'Inline `#!js const a = 1` and plain `const b = 2`.',
    ].join('\n');
    const { container } = render(<MarkdownBody content={content} />);

    expect(container.querySelector('pre .hljs-keyword')?.textContent).toBe(
      'let',
    );
    const codes = container.querySelectorAll('p code');
    expect(codes[0].className).toContain('hljs');
    expect(codes[0].querySelector('.hljs-keyword')?.textContent).toBe('const');
    expect(codes[0].textContent).toBe('const a = 1');
    expect(codes[1].textContent).toBe('const b = 2');
    expect(codes[1].querySelector('.hljs-keyword')).toBeNull();
  });
});
