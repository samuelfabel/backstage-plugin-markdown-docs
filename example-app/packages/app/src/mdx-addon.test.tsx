import { useRef } from 'react';
import { render, waitFor } from '@testing-library/react';
import {
  MarkdownBody,
  MDXAddon,
} from 'backstage-plugin-markdown-docs';

jest.mock('@mdx-js/mdx', () => ({
  evaluateSync: (_code: string, options: any) => {
    const { jsx, jsxs } = options;
    const children = [
      jsx('h1', { children: 'MDX heading' }, 'h1'),
      jsx('p', { children: 'Safe paragraph.' }, 'p'),
      jsx('img', { src: 'x.png', alt: 'ok', onerror: 'alert(1)' }, 'img'),
      jsx('script', { children: 'alert(2)' }, 'script'),
      jsx('a', { href: 'javascript:alert(3)', children: 'bad link' }, 'bad'),
      jsx('a', { href: 'https://example.com', children: 'safe link' }, 'safe'),
      jsx(
        'div',
        { dangerouslySetInnerHTML: { __html: '<img src=x onerror=alert(4)>' } },
        'danger',
      ),
      jsx('iframe', { src: 'https://evil.example' }, 'frame'),
    ];
    return { default: () => jsxs('div', { children }) };
  },
}));

function Harness({ content }: { content: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  return (
    <>
      <div ref={containerRef}>
        <MarkdownBody content={content} />
      </div>
      <MDXAddon containerRef={containerRef} content={content} />
    </>
  );
}

const content = ['```mdx', '# MDX heading', '```'].join('\n');

describe('MDX addon', () => {
  it('sanitizes HTML elements, props, and links from MDX output', async () => {
    const { container } = render(<Harness content={content} />);

    await waitFor(
      () => {
        expect(
          container.querySelector('.markdown-docs-mdx h1')?.textContent,
        ).toBe('MDX heading');
      },
      { timeout: 10000 },
    );

    const wrapper = container.querySelector('.markdown-docs-mdx')!;
    expect(wrapper.textContent).toContain('Safe paragraph.');
    expect(
      wrapper.querySelectorAll('script, iframe, object, embed'),
    ).toHaveLength(0);
    expect(wrapper.querySelector('img[alt="ok"]')).not.toBeNull();
    expect(
      wrapper.querySelector('img[alt="ok"]')?.getAttribute('onerror'),
    ).toBeNull();
    expect(wrapper.querySelector('img[alt="ok"]')?.getAttribute('src')).toBe(
      'x.png',
    );
    expect(wrapper.querySelector('a[href="javascript:alert(3)"]')).toBeNull();
    expect(
      wrapper.querySelector('a[href="https://example.com"]'),
    ).not.toBeNull();
    expect(wrapper.querySelector('[onerror]')).toBeNull();
    expect(wrapper.innerHTML).not.toMatch(/javascript:|alert\(/i);
  });
});
