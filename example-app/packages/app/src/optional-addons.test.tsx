import { useRef } from 'react';
import { render, waitFor } from '@testing-library/react';
import {
  DBMLAddon,
  KaTeXAddon,
  MarkdownBody,
} from 'backstage-plugin-markdown-docs';

function katexInstalled() {
  try {
    require.resolve('katex');
    return true;
  } catch {
    return false;
  }
}

const hasKatex = katexInstalled();

const dbmlContent = [
  '```dbml',
  'Table users {',
  '  id integer [pk]',
  '  email varchar',
  '}',
  'Table posts {',
  '  id integer [pk]',
  '  user_id integer',
  '}',
  'Ref: posts.user_id > users.id',
  '```',
].join('\n');

const displayMathContent = ['```math', 'e^{i\\pi} + 1 = 0', '```'].join('\n');

function Harness({
  content,
  addon,
}: {
  content: string;
  addon: 'dbml' | 'katex';
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  return (
    <>
      <div ref={containerRef}>
        <MarkdownBody content={content} />
      </div>
      {addon === 'dbml' ? (
        <DBMLAddon containerRef={containerRef} content={content} />
      ) : (
        <KaTeXAddon containerRef={containerRef} content={content} />
      )}
    </>
  );
}

describe('optional addon libraries', () => {
  it('renders an addon whose library is installed', async () => {
    const { container } = render(
      <Harness content={dbmlContent} addon="dbml" />,
    );

    await waitFor(
      () => {
        const cards = container.querySelector('.markdown-docs-dbml');
        expect(cards?.textContent).toContain('users');
        expect(cards?.textContent).toContain('posts');
        expect(cards?.textContent).toContain('Relation: posts(user_id)');
      },
      { timeout: 45000 },
    );
  }, 60000);

  if (hasKatex) {
    it('renders KaTeX when katex is installed', async () => {
      const { container } = render(
        <Harness content={displayMathContent} addon="katex" />,
      );

      await waitFor(
        () => {
          expect(container.querySelector('.katex')).not.toBeNull();
        },
        { timeout: 5000 },
      );
    });
  } else {
    it('shows install guidance for a math block when katex is missing', async () => {
      const { container } = render(
        <Harness content={displayMathContent} addon="katex" />,
      );

      await waitFor(
        () => {
          const notice = container.querySelector(
            '.markdown-docs-addon-missing[role="alert"]',
          );
          expect(notice?.textContent).toContain(
            'The KaTeX addon needs the "katex" package',
          );
          expect(notice?.textContent).toContain('yarn workspace app add katex');
          const pre = container.querySelector('pre') as HTMLPreElement;
          expect(pre.style.display).not.toBe('none');
        },
        { timeout: 5000 },
      );
    });

    it('shows install guidance for inline math when katex is missing', async () => {
      const content = 'Inline math: $a^2 + b^2 = c^2$';
      const { container } = render(<Harness content={content} addon="katex" />);

      await waitFor(
        () => {
          const notice = container.querySelector(
            '[data-md-math-missing="true"]',
          );
          expect(notice?.textContent).toContain('yarn workspace app add katex');
        },
        { timeout: 5000 },
      );
    });
  }
});
