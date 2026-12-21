import { useRef } from 'react';
import { render, waitFor } from '@testing-library/react';
import {
  ChemistryMatrixAddon,
  MarkdownBody,
} from 'backstage-plugin-markdown-docs';

function Harness({ content }: { content: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  return (
    <>
      <div ref={containerRef}>
        <MarkdownBody content={content} />
      </div>
      <ChemistryMatrixAddon containerRef={containerRef} content={content} />
    </>
  );
}

const chemContent = ['```chem', '2H2 + O2 -> 2H2O', '```'].join('\n');

const matrixContent = [
  '```matrix',
  '1 & 2 \\\\',
  '3 & 4',
  '```',
].join('\n');

const fullLatexMatrix = [
  '```matrix',
  '\\begin{pmatrix}',
  'a & b \\\\',
  'c & d',
  '\\end{pmatrix}',
  '```',
].join('\n');

describe('ChemistryMatrix addon', () => {
  it('renders chemical formulas with mhchem', async () => {
    const { container } = render(<Harness content={chemContent} />);

    await waitFor(() => {
      expect(container.querySelector('.katex')).not.toBeNull();
    });

    const pre = container.querySelector('pre') as HTMLPreElement;
    expect(pre.style.display).toBe('none');
    expect(
      container.querySelector('.markdown-docs-chemistry-matrix')?.textContent,
    ).toContain('2H');
  });

  it('wraps bare matrix rows in a bmatrix', async () => {
    const { container } = render(<Harness content={matrixContent} />);

    await waitFor(() => {
      expect(container.querySelector('.katex .mtable')).not.toBeNull();
    });

    const text = container.querySelector('.katex')?.textContent ?? '';
    expect(text).toContain('1');
    expect(text).toContain('2');
    expect(text).toContain('3');
    expect(text).toContain('4');
  });

  it('renders a full LaTeX matrix environment', async () => {
    const { container } = render(<Harness content={fullLatexMatrix} />);

    await waitFor(() => {
      expect(container.querySelector('.katex .mtable')).not.toBeNull();
    });
  });

  it('shows the source again when a matrix is invalid', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const content = ['```matrix', '\\begin{bmatrix}', '1 &', '```'].join(
      '\n',
    );
    const { container } = render(<Harness content={content} />);

    await waitFor(() => {
      expect(warn).toHaveBeenCalledWith(
        '[markdown-docs] chemistry-matrix could not render a block',
        expect.anything(),
      );
    });

    const pre = container.querySelector('pre') as HTMLPreElement;
    expect(pre.style.display).not.toBe('none');
    expect(container.querySelector('.katex')).toBeNull();
    warn.mockRestore();
  });
});
