import { useRef } from 'react';
import { render, waitFor } from '@testing-library/react';
import * as Plot from '@observablehq/plot';
import { MarkdownBody, PlotAddon } from 'backstage-plugin-markdown-docs';

jest.mock('@observablehq/plot', () => {
  const createFigure = (options: Record<string, unknown>) => {
    const figure = document.createElement('figure');
    const heading = document.createElement('h2');
    heading.textContent = String(options.title ?? '');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    figure.appendChild(heading);
    figure.appendChild(svg);
    return figure;
  };
  return {
    __esModule: true,
    plot: jest.fn(createFigure),
    barY: jest.fn((data: unknown, options: unknown) => ({
      mark: 'barY',
      data,
      options,
    })),
    ruleY: jest.fn((data: unknown, options: unknown) => ({
      mark: 'ruleY',
      data,
      options,
    })),
    filter: jest.fn((test: unknown, options: Record<string, unknown>) => ({
      ...options,
      filtered: test,
    })),
    stackY: jest.fn(
      (stackOptions: unknown, options: Record<string, unknown>) => ({
        ...options,
        stacked: stackOptions,
      }),
    ),
  };
});

const plotMock = Plot.plot as unknown as jest.Mock;

function Harness({ content }: { content: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  return (
    <>
      <div ref={containerRef}>
        <MarkdownBody content={content} />
      </div>
      <PlotAddon containerRef={containerRef} content={content} />
    </>
  );
}

const spec = {
  title: 'Docs by team',
  data: {
    teams: [
      { team: 'Alpha', docs: 4 },
      { team: 'Beta', docs: 7 },
    ],
  },
  marks: [
    {
      mark: 'barY',
      data: 'teams',
      x: 'team',
      y: 'docs',
      fill: 'team',
      transform: [{ filter: 'team' }, { stackY: { order: 'appearance' } }],
    },
    { mark: 'ruleY', data: [0] },
  ],
};

const content = ['```plot', JSON.stringify(spec), '```'].join('\n');

describe('Plot addon', () => {
  beforeEach(() => {
    plotMock.mockClear();
  });

  it('renders a plot from JSON with data sets and transforms', async () => {
    const { container } = render(<Harness content={content} />);

    await waitFor(() => {
      expect(container.querySelector('.markdown-docs-plot svg')).not.toBeNull();
    });

    expect(plotMock).toHaveBeenCalledTimes(1);
    const options = plotMock.mock.calls[0][0] as Record<string, unknown>;
    expect(options.title).toBe('Docs by team');
    expect(options.data).toBeUndefined();
    expect(options.marks).toHaveLength(2);

    const marks = options.marks as Array<{
      mark: string;
      data: unknown;
      options: Record<string, unknown>;
    }>;
    expect(marks[0].mark).toBe('barY');
    expect(marks[0].data).toEqual([
      { team: 'Alpha', docs: 4 },
      { team: 'Beta', docs: 7 },
    ]);
    expect(marks[0].options).toMatchObject({
      x: 'team',
      y: 'docs',
      fill: 'team',
      filtered: 'team',
      stacked: { order: 'appearance' },
    });
    expect(marks[1].mark).toBe('ruleY');
    expect(marks[1].data).toEqual([0]);

    const wrapper = container.querySelector('.markdown-docs-plot');
    expect(wrapper?.textContent).toContain('Docs by team');
    const pre = container.querySelector('pre') as HTMLPreElement;
    expect(pre.style.display).toBe('none');
  });

  it('parses inline CSV data', async () => {
    const csvSpec = {
      data: { rows: { csv: 'x,y\nA,1\nB,2' } },
      marks: [{ mark: 'barY', data: 'rows', x: 'x', y: 'y' }],
    };
    const csvContent = ['```plot', JSON.stringify(csvSpec), '```'].join('\n');
    render(<Harness content={csvContent} />);

    await waitFor(() => {
      expect(plotMock).toHaveBeenCalledTimes(1);
    });

    const options = plotMock.mock.calls[0][0] as Record<string, unknown>;
    const marks = options.marks as Array<{ data: unknown }>;
    expect(marks[0].data).toEqual([
      { x: 'A', y: 1 },
      { x: 'B', y: 2 },
    ]);
  });

  it('sanitizes dangerous nodes and attributes from plot output', async () => {
    const figure = document.createElement('figure');
    const heading = document.createElement('h2');
    heading.textContent = 'Safe plot';
    figure.appendChild(heading);
    const link = document.createElement('a');
    link.setAttribute('href', 'javascript:alert(1)');
    link.textContent = 'bad link';
    figure.appendChild(link);
    const image = document.createElement('img');
    image.setAttribute('src', 'x.png');
    image.setAttribute('onerror', 'alert(2)');
    figure.appendChild(image);
    const script = document.createElement('script');
    script.textContent = 'alert(3)';
    figure.appendChild(script);
    const svg = document.createElementNS(
      'http://www.w3.org/2000/svg',
      'svg',
    );
    const svgLink = document.createElementNS(
      'http://www.w3.org/2000/svg',
      'a',
    );
    svgLink.setAttribute('xlink:href', 'javascript:alert(4)');
    svg.appendChild(svgLink);
    figure.appendChild(svg);
    plotMock.mockReturnValueOnce(figure);

    const badSpec = {
      data: [1],
      marks: [{ mark: 'barY', data: [1] }],
    };
    const badContent = ['```plot', JSON.stringify(badSpec), '```'].join('\n');
    const { container } = render(<Harness content={badContent} />);

    await waitFor(() => {
      expect(container.querySelector('.markdown-docs-plot svg')).not.toBeNull();
    });

    const wrapper = container.querySelector('.markdown-docs-plot')!;
    expect(wrapper.textContent).toContain('Safe plot');
    expect(
      wrapper.querySelectorAll('script, iframe, object, embed'),
    ).toHaveLength(0);
    expect(wrapper.innerHTML).not.toMatch(/javascript:|alert\(/i);
    for (const element of Array.from(wrapper.querySelectorAll('*'))) {
      for (const attr of Array.from(element.attributes)) {
        expect(attr.name.toLowerCase().startsWith('on')).toBe(false);
        expect(attr.name.toLowerCase()).not.toContain('xlink');
      }
    }
  });

  it('shows the source again when the JSON is invalid', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const broken = ['```plot', '{ "marks": [', '```'].join('\n');
    const { container } = render(<Harness content={broken} />);

    await waitFor(() => {
      expect(warn).toHaveBeenCalledWith(
        '[markdown-docs] plot could not render a block',
        expect.anything(),
      );
    });

    const pre = container.querySelector('pre') as HTMLPreElement;
    expect(pre.style.display).not.toBe('none');
    expect(container.querySelector('.markdown-docs-plot')).toBeNull();
    warn.mockRestore();
  });

  it('shows the source again when a mark is unknown', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const badSpec = {
      data: [1],
      marks: [{ mark: 'notAMark', data: [1] }],
    };
    const badContent = ['```plot', JSON.stringify(badSpec), '```'].join('\n');
    const { container } = render(<Harness content={badContent} />);

    await waitFor(() => {
      expect(warn).toHaveBeenCalledWith(
        '[markdown-docs] plot could not render a block',
        expect.anything(),
      );
    });

    const pre = container.querySelector('pre') as HTMLPreElement;
    expect(pre.style.display).not.toBe('none');
    expect(container.querySelector('.markdown-docs-plot')).toBeNull();
    warn.mockRestore();
  });
});
