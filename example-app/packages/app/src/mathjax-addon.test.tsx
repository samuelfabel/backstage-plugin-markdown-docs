import { useRef } from 'react';
import { render, waitFor } from '@testing-library/react';
import { MarkdownBody, MathJaxAddon } from 'backstage-plugin-markdown-docs';

function Harness({ content }: { content: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  return (
    <>
      <div ref={containerRef}>
        <MarkdownBody content={content} />
      </div>
      <MathJaxAddon containerRef={containerRef} content={content} />
    </>
  );
}

const aligned = [
  '```mathjax',
  '\\begin{align}',
  'a^2 + b^2 &= c^2 \\\\',
  '\\int_0^1 x^2 \\, dx &= \\frac{1}{3}',
  '\\end{align}',
  '```',
].join('\n');

describe('MathJax addon', () => {
  it('renders a mathjax block with the MathJax TeX engine', async () => {
    const { container } = render(<Harness content={aligned} />);

    await waitFor(
      () => {
        expect(
          container.querySelector('.markdown-docs-mathjax mjx-container svg'),
        ).not.toBeNull();
      },
      { timeout: 30000 },
    );

    const wrapper = container.querySelector('.markdown-docs-mathjax');
    expect(
      wrapper?.querySelector('mjx-container')?.getAttribute('display'),
    ).toBe('true');
    expect(wrapper?.innerHTML).not.toContain('merror');
    const pre = container.querySelector('pre') as HTMLPreElement;
    expect(pre.style.display).toBe('none');
  }, 40000);

  it('sanitizes unsafe links and styles in MathJax output', async () => {
    const content = [
      '```mathjax',
      '\\href{javascript:alert(1)}{click} \\href{https://example.com}{safe} \\style{background:url(javascript:alert(2));color:red}{x}',
      '```',
    ].join('\n');
    const { container } = render(<Harness content={content} />);

    await waitFor(
      () => {
        expect(
          container.querySelector('.markdown-docs-mathjax mjx-container svg'),
        ).not.toBeNull();
      },
      { timeout: 30000 },
    );

    const wrapper = container.querySelector('.markdown-docs-mathjax')!;
    expect(wrapper.innerHTML).not.toMatch(/javascript:/i);
    expect(wrapper.innerHTML).not.toContain('url(');
    const safeLink = Array.from(wrapper.querySelectorAll('a')).find(
      link => link.getAttribute('href') === 'https://example.com',
    );
    expect(safeLink).not.toBeUndefined();
    for (const element of Array.from(wrapper.querySelectorAll('*'))) {
      for (const attr of Array.from(element.attributes)) {
        expect(attr.name.toLowerCase().startsWith('on')).toBe(false);
      }
    }
  }, 40000);

  it('shows the source again when the TeX input is invalid', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const broken = ['```mathjax', '\\begin{matrix} a', '```'].join('\n');
    const { container } = render(<Harness content={broken} />);

    await waitFor(
      () => {
        expect(warn).toHaveBeenCalledWith(
          '[markdown-docs] mathjax could not render a block',
          expect.anything(),
        );
      },
      { timeout: 30000 },
    );

    const pre = container.querySelector('pre') as HTMLPreElement;
    expect(pre.style.display).not.toBe('none');
    expect(container.querySelector('.markdown-docs-mathjax')).toBeNull();
    warn.mockRestore();
  }, 40000);
});
