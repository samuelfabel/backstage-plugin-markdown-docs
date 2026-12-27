import { useRef } from 'react';
import { render, waitFor } from '@testing-library/react';
import {
  MarkdownBody,
  TheoremProofAlgorithmAddon,
} from 'backstage-plugin-markdown-docs';

function Harness({ content }: { content: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  return (
    <>
      <div ref={containerRef}>
        <MarkdownBody content={content} />
      </div>
      <TheoremProofAlgorithmAddon
        containerRef={containerRef}
        content={content}
      />
    </>
  );
}

const theoremContent = [
  '```theorem',
  'Pythagorean theorem: for a right triangle with legs $a$ and $b$,',
  '$$a^2 + b^2 = c^2$$',
  '```',
].join('\n');

describe('TheoremProofAlgorithm addon', () => {
  it('renders theorem text with inline and display math', async () => {
    const { container } = render(<Harness content={theoremContent} />);

    await waitFor(() => {
      expect(container.querySelector('.katex')).not.toBeNull();
    });

    const wrapper = container.querySelector(
      '.markdown-docs-theorem-proof-algorithm',
    );
    expect(wrapper?.classList.contains('markdown-docs-theorem')).toBe(true);
    expect(
      wrapper?.querySelector('.markdown-docs-mathblock-title')?.textContent,
    ).toBe('Theorem');
    expect(wrapper?.textContent).toContain('Pythagorean theorem');
    expect(wrapper?.querySelectorAll('.katex')).toHaveLength(3);
    expect(
      wrapper?.querySelector('.markdown-docs-theorem-math .katex'),
    ).not.toBeNull();

    const pre = container.querySelector('pre') as HTMLPreElement;
    expect(pre.style.display).toBe('none');
  });

  it('keeps plain text and escapes HTML in the block', async () => {
    const content = [
      '```proof',
      'Use <b>values</b> <img src=x onerror=alert(1)> with $x > 1$.',
      '```',
    ].join('\n');
    const { container } = render(<Harness content={content} />);

    await waitFor(() => {
      expect(container.querySelector('.katex')).not.toBeNull();
    });

    const wrapper = container.querySelector(
      '.markdown-docs-theorem-proof-algorithm',
    );
    expect(wrapper?.querySelector('b')).toBeNull();
    expect(wrapper?.querySelector('img')).toBeNull();
    expect(wrapper?.querySelector('[onerror]')).toBeNull();
    expect(wrapper?.textContent).toContain('<b>values</b>');
    expect(wrapper?.textContent).toContain('<img src=x onerror=alert(1)>');
  });

  it.each([
    ['theorem', 'Theorem', 'markdown-docs-theorem'],
    ['teorema', 'Theorem', 'markdown-docs-theorem'],
    ['proof', 'Proof', 'markdown-docs-proof'],
    ['prova', 'Proof', 'markdown-docs-proof'],
    ['algorithm', 'Algorithm', 'markdown-docs-algorithm'],
    ['algoritmo', 'Algorithm', 'markdown-docs-algorithm'],
  ])('renders %s blocks', async (language, title, kindClass) => {
    const content = [
      `\`\`\`${language}`,
      'The value $x^2$ is positive.',
      '```',
    ].join('\n');
    const { container } = render(<Harness content={content} />);

    await waitFor(() => {
      expect(container.querySelector('.katex')).not.toBeNull();
    });

    const wrapper = container.querySelector(
      '.markdown-docs-theorem-proof-algorithm',
    );
    expect(wrapper?.classList.contains(kindClass)).toBe(true);
    expect(
      wrapper?.querySelector('.markdown-docs-mathblock-title')?.textContent,
    ).toBe(title);
    expect(wrapper?.textContent).toContain('positive');
  });

  it('shows the source again when math is invalid', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const content = ['```theorem', 'This is wrong: $\\frac{1}{$', '```'].join(
      '\n',
    );
    const { container } = render(<Harness content={content} />);

    await waitFor(() => {
      expect(warn).toHaveBeenCalledWith(
        '[markdown-docs] theorem-proof-algorithm could not render a block',
        expect.anything(),
      );
    });

    const pre = container.querySelector('pre') as HTMLPreElement;
    expect(pre.style.display).not.toBe('none');
    expect(
      container.querySelector('.markdown-docs-theorem-proof-algorithm'),
    ).toBeNull();
    expect(container.querySelector('.katex')).toBeNull();
    warn.mockRestore();
  });
});
