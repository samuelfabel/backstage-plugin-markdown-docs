import { render } from '@testing-library/react';
import { MarkdownBody } from 'backstage-plugin-markdown-docs';

function decodeKroki(src: string): string {
  const prefix = 'https://kroki.io/graphviz/svg/';
  expect(src.startsWith(prefix)).toBe(true);
  const encoded = src.slice(prefix.length);
  const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes: number[] = [];
  for (let i = 0; i < binary.length; i += 1) {
    bytes.push(binary.charCodeAt(i));
  }
  let pos = 2;
  const out: number[] = [];
  while (pos < bytes.length - 4) {
    const header = bytes[pos];
    pos += 1;
    const length = bytes[pos] | (bytes[pos + 1] << 8);
    pos += 4;
    for (let i = 0; i < length; i += 1) out.push(bytes[pos + i]);
    pos += length;
    if (header & 1) break;
  }
  return new TextDecoder().decode(new Uint8Array(out));
}

describe('native math, Kroki diagrams, and Marp slides', () => {
  it('keeps raw MathML and passes through mathml fenced blocks', () => {
    const content = [
      '<math><mrow><msup><mi>x</mi><mn>2</mn></msup></mrow></math> inline.',
      '',
      '```mathml',
      '<math display="block"><mfrac><mn>1</mn><mn>2</mn></mfrac></math>',
      '```',
      '',
      '```mml',
      '<mrow><mi>a</mi><mo>+</mo><mi>b</mi></mrow>',
      '```',
    ].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    const paragraph = container.querySelector('p');
    expect(paragraph?.querySelector('math msup mi')?.textContent).toBe('x');
    expect(paragraph?.querySelector('math msup mn')?.textContent).toBe('2');
    const mathmlBlocks = Array.from(
      container.querySelectorAll('.markdown-docs-mathml'),
    );
    expect(mathmlBlocks).toHaveLength(2);
    expect(mathmlBlocks[0].querySelector('math mfrac')).not.toBeNull();
    expect(
      mathmlBlocks[1].querySelector('math[display="block"] mrow mi')
        ?.textContent,
    ).toBe('a');
  });

  it('converts AsciiMath fenced blocks to MathML', () => {
    const content = [
      '```asciimath',
      'sqrt(x^2 + y^2)',
      '```',
      '',
      '```am',
      'a/b + alpha <= beta',
      '```',
      '',
      'Inline code `sqrt(x)` stays text.',
    ].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    const blocks = Array.from(
      container.querySelectorAll('.markdown-docs-asciimath'),
    );
    expect(blocks).toHaveLength(2);
    expect(blocks[0].querySelector('math msqrt msup mi')?.textContent).toBe(
      'x',
    );
    expect(blocks[0].querySelector('math msqrt msup mn')?.textContent).toBe(
      '2',
    );
    expect(blocks[1].querySelector('math mfrac mi')?.textContent).toBe('a');
    expect(blocks[1].textContent).toContain('α');
    expect(blocks[1].textContent).toContain('≤');
    expect(container.querySelector('code')?.textContent).toBe('sqrt(x)');
  });

  it('converts TeX delimiters to MathML and protects code', () => {
    const content = [
      'Inline \\(a^2 + b^2\\) and `\\(not math\\)` code.',
      '',
      '\\[',
      '\\frac{x}{y}',
      '\\]',
      '',
      'Also $$z = 1$$ display.',
      '',
      '```text',
      '\\(not math\\) and $$also not$$',
      '```',
    ].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    const paragraph = container.querySelector('p');
    const inline = paragraph?.querySelectorAll('.markdown-docs-math-inline');
    expect(inline).toHaveLength(1);
    expect(inline?.[0].querySelectorAll('msup')).toHaveLength(2);
    expect(paragraph?.querySelector('code')?.textContent).toBe(
      '\\(not math\\)',
    );
    const displays = Array.from(
      container.querySelectorAll('.markdown-docs-math-display'),
    );
    expect(displays).toHaveLength(2);
    expect(displays[0].querySelector('math mfrac mi')?.textContent).toBe('x');
    expect(displays[1].querySelector('math mi')?.textContent).toBe('z');
    expect(container.querySelector('pre code')?.textContent).toContain(
      '\\(not math\\)',
    );
    expect(container.querySelector('pre code')?.textContent).toContain(
      '$$also not$$',
    );
  });

  it('embeds Kroki diagram images with deflate and base64url encoding', () => {
    const body = ['digraph G {', '  a -> b;', '}'].join('\n');
    const content = ['```kroki-graphviz', body, '```'].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    const wrapper = container.querySelector('.markdown-docs-kroki');
    expect(wrapper?.getAttribute('data-kroki-type')).toBe('graphviz');
    const img = wrapper?.querySelector('img');
    expect(img?.getAttribute('alt')).toBe('Kroki graphviz diagram');
    const src = img?.getAttribute('src') ?? '';
    expect(src).toMatch(/^https:\/\/kroki\.io\/graphviz\/svg\/[A-Za-z0-9_=-]+$/);
    expect(decodeKroki(src)).toBe(body);
  });

  it('renders Marp slides when frontmatter enables marp', () => {
    const content = [
      '---',
      'marp: true',
      'theme: default',
      '---',
      '',
      '# Slide one',
      '',
      'Slide one body.',
      '',
      '---',
      '',
      '<!-- _class: lead -->',
      '',
      '# Slide two',
      '',
      'Slide two body.',
      '',
      '```text',
      '---',
      '```',
    ].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    expect(container.querySelector('.markdown-docs-slides')).not.toBeNull();
    const slides = Array.from(
      container.querySelectorAll('.markdown-docs-slide'),
    );
    expect(slides).toHaveLength(2);
    expect(slides[0].querySelector('h1')?.textContent).toBe('Slide one');
    expect(slides[1].classList.contains('lead')).toBe(true);
    expect(slides[1].querySelector('h1')?.textContent).toBe('Slide two');
    expect(slides[1].querySelector('pre code')?.textContent).toContain('---');
    expect(container.querySelector('hr')).toBeNull();
  });

  it('keeps horizontal rules when marp is not enabled', () => {
    const content = [
      '---',
      'marp: false',
      '---',
      '',
      'First part.',
      '',
      '---',
      '',
      'Second part.',
    ].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    expect(container.querySelector('.markdown-docs-slides')).toBeNull();
    expect(container.querySelector('hr')).not.toBeNull();
    expect(container.textContent).toContain('Second part.');
  });
});
