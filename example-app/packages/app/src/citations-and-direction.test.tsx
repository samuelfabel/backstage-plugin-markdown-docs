import { render } from '@testing-library/react';
import { MarkdownBody } from 'backstage-plugin-markdown-docs';

describe('citations, cross references, endnotes, ruby, and text direction', () => {
  it('renders citations and a numbered bibliography', () => {
    const content = [
      'See [@doe2020], [@smith2021, p. 42], and [@doe2020; @smith2021].',
      '',
      'Unknown [@missing] stays.',
      '',
      'Inline code `[@doe2020]` stays.',
      '',
      '/// bibliography | Sources',
      '[@doe2020]: Doe, J. *Markdown Notes*. 2020.',
      '[@smith2021]: Smith, A. **Docs Guide**. 2021.',
      '///',
    ].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    const citations = container.querySelectorAll('.markdown-docs-citation');
    expect(citations).toHaveLength(3);
    expect(citations[0].querySelector('a')?.textContent).toBe('[1]');
    expect(citations[0].querySelector('a')?.getAttribute('href')).toBe(
      '#markdown-docs-cite-doe2020',
    );
    expect(citations[1].textContent).toContain('p. 42');
    expect(citations[1].querySelector('a')?.textContent).toBe('[2]');
    expect(citations[2].querySelectorAll('a')).toHaveLength(2);
    expect(container.textContent).toContain('Unknown [@missing] stays.');
    expect(container.querySelector('code')?.textContent).toBe('[@doe2020]');

    const bibliography = container.querySelector(
      '.markdown-docs-bibliography',
    );
    expect(bibliography).not.toBeNull();
    expect(
      bibliography?.querySelector('.markdown-docs-bibliography-title')
        ?.textContent,
    ).toBe('Sources');
    const entries = bibliography!.querySelectorAll(
      '.markdown-docs-bibliography-entry',
    );
    expect(entries).toHaveLength(2);
    expect(entries[0].id).toBe('markdown-docs-cite-doe2020');
    expect(entries[0].textContent).toContain('[1]');
    expect(entries[0].querySelector('em')?.textContent).toBe('Markdown Notes');
    expect(entries[1].id).toBe('markdown-docs-cite-smith2021');
    expect(entries[1].querySelector('strong')?.textContent).toBe('Docs Guide');
  });

  it('renders cross references to headings with optional labels', () => {
    const content = [
      '## Setup {: #setup}',
      '',
      'See [#setup], [#setup|the setup section], and [#missing].',
      '',
      'Inline `[#setup]` stays.',
    ].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    const links = Array.from(
      container.querySelectorAll('a.markdown-docs-xref'),
    );
    expect(links).toHaveLength(3);
    expect(links[0].getAttribute('href')).toBe('#setup');
    expect(links[0].textContent).toBe('Setup');
    expect(links[1].getAttribute('href')).toBe('#setup');
    expect(links[1].textContent).toBe('the setup section');
    expect(links[2].getAttribute('href')).toBe('#missing');
    expect(links[2].textContent).toBe('missing');
    expect(container.querySelector('code')?.textContent).toBe('[#setup]');
    expect(container.querySelector('code a')).toBeNull();
  });

  it('collects endnotes at the document end or at the marker', () => {
    const defaultContent = [
      'Text[^a].',
      '',
      '[^a]: Default endnote.',
    ].join('\n');
    const defaultRender = render(
      <MarkdownBody content={defaultContent} />,
    );
    const defaultSection = defaultRender.container.querySelector(
      'section.footnotes.markdown-docs-endnotes',
    );
    expect(defaultSection).not.toBeNull();
    expect(defaultSection?.textContent).toContain('Default endnote.');

    const markedContent = [
      'Text[^1].',
      '',
      '/// endnotes | Notes',
      '///',
      '',
      'After note.',
      '',
      '[^1]: Marked endnote.',
    ].join('\n');
    const { container } = render(<MarkdownBody content={markedContent} />);

    const endnotes = container.querySelector('.markdown-docs-endnotes');
    expect(endnotes).not.toBeNull();
    expect(
      endnotes?.querySelector('.markdown-docs-endnotes-title')?.textContent,
    ).toBe('Notes');
    expect(
      endnotes?.querySelector('.markdown-docs-endnotes-list.footnotes')
        ?.textContent,
    ).toContain('Marked endnote.');
    const children = Array.from(container.querySelector('div')?.children ?? []);
    const endnoteIndex = children.findIndex(
      child => child.classList.contains('markdown-docs-endnotes'),
    );
    const afterIndex = children.findIndex(
      child => child.textContent === 'After note.' && child.tagName === 'P',
    );
    expect(endnoteIndex).toBeGreaterThanOrEqual(0);
    expect(afterIndex).toBeGreaterThan(endnoteIndex);
  });

  it('renders ruby annotations and keeps plain bracket spans', () => {
    const content = [
      'Phonetic [漢字]{ruby=かんじ} and [東京]{ruby="とうきょう"}.',
      '',
      'Plain [tagged]{.pill} and `[漢字]{ruby=かんじ}`.',
    ].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    const rubies = Array.from(container.querySelectorAll('ruby'));
    expect(rubies).toHaveLength(2);
    expect(rubies[0].textContent).toContain('漢字');
    expect(rubies[0].querySelector('rt')?.textContent).toBe('かんじ');
    expect(rubies[1].querySelector('rt')?.textContent).toBe('とうきょう');
    expect(container.querySelector('span.pill')?.textContent).toBe('tagged');
    expect(container.querySelector('code')?.textContent).toBe(
      '[漢字]{ruby=かんじ}',
    );
  });

  it('sets automatic text direction and keeps explicit direction', () => {
    const content = [
      '## Heading',
      '',
      'هذا نص عربي.',
      '',
      'English text.',
      '',
      'Inline [مرحبا]{dir=rtl} text.',
      '',
      'Forced paragraph.',
      '{: dir=rtl }',
    ].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    expect(container.querySelector('h2')?.getAttribute('dir')).toBe('auto');
    const paragraphs = Array.from(container.querySelectorAll('p'));
    expect(
      paragraphs.find(p => p.textContent === 'هذا نص عربي.')?.getAttribute('dir'),
    ).toBe('auto');
    expect(
      paragraphs.find(p => p.textContent === 'English text.')?.getAttribute('dir'),
    ).toBe('auto');
    const inline = container.querySelector('span[dir="rtl"]');
    expect(inline?.textContent).toBe('مرحبا');
    expect(
      paragraphs
        .find(p => p.textContent?.startsWith('Forced paragraph.'))
        ?.getAttribute('dir'),
    ).toBe('rtl');
  });
});
