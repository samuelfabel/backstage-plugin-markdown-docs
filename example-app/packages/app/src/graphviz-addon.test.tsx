import { useRef } from 'react';
import { render, waitFor } from '@testing-library/react';
import {
  GraphvizAddon,
  MarkdownBody,
} from 'backstage-plugin-markdown-docs';

function Harness({ content }: { content: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  return (
    <>
      <div ref={containerRef}>
        <MarkdownBody content={content} />
      </div>
      <GraphvizAddon containerRef={containerRef} content={content} />
    </>
  );
}

const content = [
  '```dot',
  'digraph G {',
  '  safe [label="Safe node", URL="https://example.com/page"];',
  '  bad [label="Bad node", URL="javascript:alert(1)"];',
  '  safe -> bad;',
  '}',
  '```',
].join('\n');

describe('Graphviz addon', () => {
  it('sanitizes links and attributes in rendered Graphviz SVG', async () => {
    const { container } = render(<Harness content={content} />);

    await waitFor(
      () => {
        expect(
          container.querySelector('.markdown-docs-graphviz svg'),
        ).not.toBeNull();
      },
      { timeout: 45000 },
    );

    const wrapper = container.querySelector('.markdown-docs-graphviz')!;
    expect(wrapper.textContent).toContain('Safe node');
    expect(wrapper.textContent).toContain('Bad node');
    expect(wrapper.innerHTML).not.toMatch(/javascript:/i);
    expect(wrapper.querySelectorAll('script, iframe, object, embed')).toHaveLength(
      0,
    );

    for (const element of Array.from(wrapper.querySelectorAll('*'))) {
      for (const attr of Array.from(element.attributes)) {
        const name = attr.name.toLowerCase();
        expect(name.startsWith('on')).toBe(false);
        if (name === 'href' || name === 'xlink:href') {
          expect(attr.value).not.toMatch(/^(?:javascript|vbscript|data):/i);
        }
      }
    }

    const safeLink = Array.from(wrapper.querySelectorAll('a')).find(
      link =>
        link.getAttribute('href') === 'https://example.com/page' ||
        link.getAttribute('xlink:href') === 'https://example.com/page',
    );
    expect(safeLink).not.toBeUndefined();
  }, 60000);
});
