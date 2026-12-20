import { render } from '@testing-library/react';
import { MarkdownBody } from 'backstage-plugin-markdown-docs';

const content = [
  '---',
  'title: Hidden metadata',
  '---',
  '',
  '[TOC]',
  '',
  '## Intro {: #custom-id .accent}',
  '',
  'Inline: ==mark==, x^2^, H~2~O, ^^inserted^^, ++ctrl+alt+del++,',
  '||secret||, [[Guide|the guide]], [tagged]{.pill},',
  '{++added++} {--removed--} {~~old~>new~~} {>>note<<}, :rocket:, (tm) -->',
  '',
  '*[HTML]: Hyper Text Markup Language',
  '',
  'Abbreviations:',
  '',
  'HTML is useful.',
  '',
  'Term',
  ': Definition text',
  '',
  '[=60% "Done"]',
  '',
  '1) first',
  '2) second',
  '',
  '::: {.callout-warning}',
  'Directive body.',
  ':::',
  '',
  '/// details | More',
  'Hidden body.',
  '///',
  '',
  'Keep `~not sub~` and `$a^2$` as code.',
].join('\n');

describe('markdown syntax extensions', () => {
  it('renders the extended Markdown syntax', () => {
    const { container } = render(<MarkdownBody content={content} />);

    expect(container.textContent).not.toContain('Hidden metadata');
    const heading = container.querySelector('h2#custom-id');
    expect(heading?.className).toContain('accent');
    expect(heading?.textContent).toBe('Intro');

    const toc = container.querySelector('.markdown-docs-toc');
    expect(toc?.querySelector('a')?.getAttribute('href')).toBe('#custom-id');
    expect(toc?.textContent).toContain('Intro');

    expect(container.querySelector('mark')?.textContent).toBe('mark');
    expect(container.querySelector('sup')?.textContent).toBe('2');
    expect(container.querySelector('sub')?.textContent).toBe('2');
    expect(container.querySelectorAll('ins').length).toBeGreaterThanOrEqual(2);
    expect(container.querySelectorAll('del').length).toBeGreaterThanOrEqual(2);
    expect(container.querySelector('kbd')?.textContent).toBe('ctrl');
    expect(container.querySelector('.markdown-docs-spoiler')?.textContent).toBe(
      'secret',
    );
    expect(container.querySelector('a[href="Guide"]')?.textContent).toBe(
      'the guide',
    );
    expect(container.querySelector('span.pill')?.textContent).toBe('tagged');
    expect(container.querySelector('abbr[title]')?.textContent).toBe('HTML');
    expect(
      container.querySelector('dl.markdown-docs-def dd')?.textContent,
    ).toBe('Definition text');
    const progress = container.querySelector('progress');
    expect(progress?.getAttribute('value')).toBe('60');
    expect(
      container.querySelector('.markdown-docs-progress')?.textContent,
    ).toContain('Done');
    expect(container.querySelectorAll('ol li').length).toBe(2);
    expect(container.textContent).toContain('™');
    expect(container.textContent).toContain('→');
    expect(container.textContent).toContain('🚀');
    expect(container.querySelector('details summary')?.textContent).toBe(
      'More',
    );
    expect(container.textContent).toContain('Hidden body.');
    expect(container.textContent).toContain('~not sub~');
    expect(container.querySelector('sub')?.textContent).not.toContain(
      'not sub',
    );
  });
});
