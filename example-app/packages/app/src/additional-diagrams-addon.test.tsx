import { useRef } from 'react';
import { render, waitFor } from '@testing-library/react';
import mermaid from 'mermaid';
import {
  AdditionalDiagramsAddon,
  MarkdownBody,
} from 'backstage-plugin-markdown-docs';

jest.mock('mermaid', () => ({
  __esModule: true,
  default: {
    initialize: jest.fn(),
    render: jest.fn(async (_id: string, text: string) => ({
      svg: `<svg><text>${text}</text></svg>`,
    })),
  },
}));

const renderMock = mermaid.render as jest.Mock;

function Harness({ content }: { content: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  return (
    <>
      <div ref={containerRef}>
        <MarkdownBody content={content} />
      </div>
      <AdditionalDiagramsAddon
        containerRef={containerRef}
        content={content}
      />
    </>
  );
}

const ganttContent = [
  '```gantt',
  'title Plan',
  'dateFormat YYYY-MM-DD',
  'section Work',
  'Task :a1, 2024-01-01, 3d',
  '```',
].join('\n');

const classContent = [
  '```class',
  'class Animal {',
  '  +String name',
  '  +eat()',
  '}',
  '```',
].join('\n');

const sequenceContent = [
  '```sequence',
  'Alice->>Bob: Hello',
  '```',
].join('\n');

function lastDiagram() {
  return renderMock.mock.calls[renderMock.mock.calls.length - 1][1] as string;
}

describe('AdditionalDiagrams addon', () => {
  beforeEach(() => {
    renderMock.mockClear();
    renderMock.mockImplementation(async (_id: string, text: string) => ({
      svg: `<svg><text>${text}</text></svg>`,
    }));
  });

  it('renders a Gantt chart and adds the gantt header', async () => {
    const { container } = render(<Harness content={ganttContent} />);

    await waitFor(() => {
      expect(
        container.querySelector('.markdown-docs-additional-diagrams svg'),
      ).not.toBeNull();
    });

    expect(lastDiagram()).toMatch(/^gantt\n/);
    expect(lastDiagram()).toContain('title Plan');
    const pre = container.querySelector('pre') as HTMLPreElement;
    expect(pre.style.display).toBe('none');
  });

  it.each([
    ['class', classContent, 'classDiagram\n', 'class Animal'],
    ['sequence', sequenceContent, 'sequenceDiagram\n', 'Alice->>Bob'],
  ])(
    'renders %s diagrams with the Mermaid header',
    async (_name, content, header, text) => {
      const { container } = render(<Harness content={content} />);

      await waitFor(() => {
        expect(
          container.querySelector('.markdown-docs-additional-diagrams svg'),
        ).not.toBeNull();
      });

      expect(lastDiagram()).toMatch(new RegExp(`^${header}`));
      expect(lastDiagram()).toContain(text);
    },
  );

  it('keeps a full Mermaid diagram that already has a header', async () => {
    const content = [
      '```gantt',
      'gantt',
      'title Full',
      'dateFormat YYYY-MM-DD',
      'Task :a1, 2024-01-01, 3d',
      '```',
    ].join('\n');
    const { container } = render(<Harness content={content} />);

    await waitFor(() => {
      expect(
        container.querySelector('.markdown-docs-additional-diagrams svg'),
      ).not.toBeNull();
    });
    expect(lastDiagram().match(/^gantt/g)).toHaveLength(1);
    expect(lastDiagram()).toContain('title Full');
  });

  it('sanitizes malicious SVG output from the diagram renderer', async () => {
    renderMock.mockImplementationOnce(async () => ({
      svg: [
        '<svg viewBox="0 0 10 10" onload="alert(1)">',
        '<script>alert(2)</script>',
        '<style>@import url("https://evil.example/a.css");</style>',
        '<a xlink:href="javascript:alert(3)" onclick="alert(4)"><text x="1" y="9">Safe diagram</text></a>',
        '<foreignObject><div onclick="alert(5)"><img src="data:image/svg+xml;base64,PHN2Zy8+" alt="bad"><img src="https://example.com/ok.png" alt="ok" onerror="alert(6)"></div></foreignObject>',
        '</svg>',
      ].join(''),
    }));
    const { container } = render(<Harness content={ganttContent} />);

    await waitFor(() => {
      expect(
        container.querySelector('.markdown-docs-additional-diagrams svg'),
      ).not.toBeNull();
    });

    const wrapper = container.querySelector('.markdown-docs-additional-diagrams')!;
    expect(wrapper.textContent).toContain('Safe diagram');
    expect(
      wrapper.querySelectorAll('script, iframe, object, embed, style'),
    ).toHaveLength(0);
    expect(wrapper.querySelector('img[alt="bad"]')).toBeNull();
    const okImage = wrapper.querySelector('img[alt="ok"]');
    expect(okImage).not.toBeNull();
    expect(okImage?.getAttribute('onerror')).toBeNull();
    expect(wrapper.innerHTML).not.toMatch(/javascript:|@import|alert\(/i);
    for (const element of Array.from(wrapper.querySelectorAll('*'))) {
      for (const attr of Array.from(element.attributes)) {
        const name = attr.name.toLowerCase();
        expect(name.startsWith('on')).toBe(false);
        expect(name).not.toContain('xlink');
      }
    }
  });

  it('shows the source again when a diagram is invalid', async () => {
    renderMock.mockRejectedValueOnce(new Error('Mermaid could not parse it'));
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const content = ['```gantt', 'this is not ::: valid', '```'].join('\n');
    const { container } = render(<Harness content={content} />);

    await waitFor(() => {
      expect(warn).toHaveBeenCalledWith(
        '[markdown-docs] additional-diagrams could not render a block',
        expect.anything(),
      );
    });

    const pre = container.querySelector('pre') as HTMLPreElement;
    expect(pre.style.display).not.toBe('none');
    expect(
      container.querySelector('.markdown-docs-additional-diagrams'),
    ).toBeNull();
    warn.mockRestore();
  });
});
