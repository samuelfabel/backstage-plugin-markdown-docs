import { useRef } from 'react';
import { render } from '@testing-library/react';
import {
  DiffTerminalAddon,
  MarkdownBody,
} from 'backstage-plugin-markdown-docs';

function Harness({ content }: { content: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  return (
    <>
      <div ref={containerRef}>
        <MarkdownBody content={content} />
      </div>
      <DiffTerminalAddon containerRef={containerRef} content={content} />
    </>
  );
}

const diffContent = [
  '```diff title="app.js" linenos hl_lines="5"',
  '--- a/app.js',
  '+++ b/app.js',
  '@@ -1,2 +1,2 @@',
  '-const answer = 41;',
  '+const answer = 42;',
  ' console.log(answer);',
  '```',
].join('\n');

const terminalContent = [
  '```terminal title="Session" linenos',
  '$ echo "hello"',
  'hello',
  '$ ls -la',
  'total 0',
  '```',
].join('\n');

const shellContent = ['```bash', '# a comment', 'echo "hi"', '```'].join('\n');

describe('DiffTerminal addon', () => {
  it('marks additions, removals, headers, and context in diff blocks', () => {
    const { container } = render(<Harness content={diffContent} />);

    expect(
      container.querySelector('.markdown-docs-code-title')?.textContent,
    ).toBe('app.js');
    const pre = container.querySelector('pre');
    expect(pre?.className).toContain('linenos');

    const lines = container.querySelectorAll('.markdown-docs-code-line');
    expect(lines).toHaveLength(6);
    expect(lines[4].classList.contains('hl')).toBe(true);

    expect(container.querySelector('.hljs-addition')?.textContent).toBe(
      '+const answer = 42;',
    );
    expect(container.querySelector('.hljs-deletion')?.textContent).toBe(
      '-const answer = 41;',
    );
    expect(container.querySelector('.hljs-meta')?.textContent).toBe(
      '--- a/app.js',
    );
    expect(container.querySelector('.hljs-context')?.textContent).toBe(
      ' console.log(answer);',
    );
  });

  it('styles terminal prompts and output separately', () => {
    const { container } = render(<Harness content={terminalContent} />);

    expect(
      container.querySelector('.markdown-docs-code-title')?.textContent,
    ).toBe('Session');
    const pre = container.querySelector('pre');
    expect(pre?.className).toContain('linenos');

    const prompts = container.querySelectorAll('.hljs-prompt');
    expect(Array.from(prompts).map(node => node.textContent)).toEqual([
      '$ ',
      '$ ',
    ]);
    const outputs = container.querySelectorAll('.hljs-output');
    expect(Array.from(outputs).map(node => node.textContent)).toEqual([
      'hello',
      'total 0',
    ]);
    expect(container.querySelector('.hljs-built_in')?.textContent).toBe('echo');
  });

  it.each(['terminal', 'shell', 'bash', 'console'])(
    'styles prompts in %s blocks',
    language => {
      const content = [`\`\`\`${language}`, '$ echo "hi"', 'hi', '```'].join(
        '\n',
      );
      const { container } = render(<Harness content={content} />);

      expect(container.querySelector('.hljs-prompt')?.textContent).toBe('$ ');
      expect(container.querySelector('.hljs-output')?.textContent).toBe('hi');
      expect(container.querySelector('.hljs-built_in')?.textContent).toBe(
        'echo',
      );
    },
  );

  it('keeps shell script highlighting when a block has no prompts', () => {
    const { container } = render(<Harness content={shellContent} />);

    expect(container.querySelector('.hljs-comment')?.textContent).toBe(
      '# a comment',
    );
    expect(container.querySelector('.hljs-built_in')?.textContent).toBe('echo');
    expect(container.querySelector('.hljs-prompt')).toBeNull();
  });
});
