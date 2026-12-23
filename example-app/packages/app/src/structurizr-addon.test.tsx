import { useRef } from 'react';
import { render, waitFor } from '@testing-library/react';
import {
  MarkdownBody,
  StructurizrAddon,
} from 'backstage-plugin-markdown-docs';

function Harness({ content }: { content: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  return (
    <>
      <div ref={containerRef}>
        <MarkdownBody content={content} />
      </div>
      <StructurizrAddon containerRef={containerRef} content={content} />
    </>
  );
}

const dsl = [
  'workspace {',
  '  model {',
  '    user = person "User" "Reads documentation"',
  '    docs = softwareSystem "markdown-docs" "Markdown viewer" {',
  '      plugin = container "Frontend plugin" "Renders Markdown"',
  '      backend = container "Backend plugin" "Loads files"',
  '    }',
  '    user -> plugin "opens Documentation tab"',
  '    plugin -> backend "requests content" "HTTPS"',
  '  }',
  '  views {',
  '    systemContext docs context "System context" {',
  '      include *',
  '      autoLayout',
  '    }',
  '    container docs containers "Container view" {',
  '      include *',
  '      autoLayout',
  '    }',
  '  }',
  '}',
].join('\n');

const content = ['```structurizr', dsl, '```'].join('\n');

describe('Structurizr addon', () => {
  it('renders the declared views as SVG diagrams', async () => {
    const { container } = render(<Harness content={content} />);

    await waitFor(() => {
      expect(
        container.querySelectorAll('.markdown-docs-structurizr-view'),
      ).toHaveLength(2);
    });

    const views = container.querySelectorAll(
      '.markdown-docs-structurizr-view',
    );
    expect(views[0].getAttribute('data-view-key')).toBe('context');
    expect(views[1].getAttribute('data-view-key')).toBe('containers');

    const context = views[0];
    expect(context.textContent).toContain('System context');
    expect(context.querySelectorAll('svg')).toHaveLength(1);
    expect(context.textContent).toContain('User');
    expect(context.textContent).toContain('markdown-docs');
    expect(context.textContent).toContain('opens Documentation tab');
    expect(context.textContent).not.toContain('Backend plugin');

    const containers = views[1];
    expect(containers.textContent).toContain('Container view');
    expect(containers.querySelectorAll('svg')).toHaveLength(1);
    expect(containers.textContent).toContain('markdown-docs');
    expect(containers.textContent).toContain('Frontend plugin');
    expect(containers.textContent).toContain('Backend plugin');
    expect(containers.textContent).toContain('requests content');

    const edges = containers.querySelectorAll(
      '.markdown-docs-structurizr-edge',
    );
    expect(edges).toHaveLength(2);

    const pre = container.querySelector('pre') as HTMLPreElement;
    expect(pre.style.display).toBe('none');
  });

  it('shows the source again when the DSL is invalid', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const broken = [
      '```structurizr',
      'workspace {',
      '  model {',
      '    user = person',
      '  }',
      '}',
      '```',
    ].join('\n');
    const { container } = render(<Harness content={broken} />);

    await waitFor(() => {
      expect(warn).toHaveBeenCalledWith(
        '[markdown-docs] structurizr could not render a block',
        expect.anything(),
      );
    });

    const pre = container.querySelector('pre') as HTMLPreElement;
    expect(pre.style.display).not.toBe('none');
    expect(
      container.querySelector('.markdown-docs-structurizr'),
    ).toBeNull();
    warn.mockRestore();
  });
});
