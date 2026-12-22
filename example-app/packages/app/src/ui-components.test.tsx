import { render } from '@testing-library/react';
import { MarkdownBody } from 'backstage-plugin-markdown-docs';

describe('cards, badges, buttons, and interactive checklists', () => {
  it('groups consecutive card blocks and renders titles and Markdown bodies', () => {
    const content = [
      '/// card | First card',
      'Body with **bold** text.',
      '///',
      '',
      '/// card | Second card',
      'Second body.',
      '///',
    ].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    const grids = container.querySelectorAll('.markdown-docs-cards');
    expect(grids).toHaveLength(1);
    const cards = grids[0].querySelectorAll('.markdown-docs-card');
    expect(cards).toHaveLength(2);
    expect(
      cards[0].querySelector('.markdown-docs-card-title')?.textContent,
    ).toBe('First card');
    expect(cards[0].querySelector('strong')?.textContent).toBe('bold');
    expect(
      cards[1].querySelector('.markdown-docs-card-title')?.textContent,
    ).toBe('Second card');
    expect(cards[1].textContent).toContain('Second body.');
  });

  it('starts a new card grid with new: true', () => {
    const content = [
      '/// card | One',
      'First.',
      '///',
      '',
      '/// card | Two',
      'new: true',
      'Second.',
      '///',
    ].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    const grids = container.querySelectorAll('.markdown-docs-cards');
    expect(grids).toHaveLength(2);
    expect(grids[0].querySelectorAll('.markdown-docs-card')).toHaveLength(1);
    expect(grids[1].querySelectorAll('.markdown-docs-card')).toHaveLength(1);
    expect(container.textContent).not.toContain('new: true');
  });

  it('supports nested block directives inside a card', () => {
    const content = [
      '/// card | Tool card',
      '/// tab | Details',
      'Tab **inside** a card.',
      '///',
      '///',
    ].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    const card = container.querySelector('.markdown-docs-cards .markdown-docs-card');
    expect(card).not.toBeNull();
    expect(
      card?.querySelector('.markdown-docs-tabs .markdown-docs-tab-label')
        ?.textContent,
    ).toBe('Details');
    expect(card?.querySelector('.markdown-docs-tab-content strong')?.textContent).toBe(
      'inside',
    );
  });

  it('renders badges with variants and escapes their text', () => {
    const content = [
      '[!badge New]',
      '',
      '[!badge Stable]{.success}',
      '',
      '[!badge Risk]{.warning .danger}',
      '',
      '[!badge a < b]',
    ].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    const badges = Array.from(
      container.querySelectorAll('.markdown-docs-badge'),
    );
    expect(badges).toHaveLength(4);
    expect(
      badges[0].classList.contains('success'),
    ).toBe(false);
    expect(badges[1].classList.contains('success')).toBe(true);
    expect(badges[2].classList.contains('warning')).toBe(true);
    expect(badges[2].classList.contains('danger')).toBe(true);
    expect(badges[3].textContent).toBe('a < b');
    expect(badges[3].querySelector('b')).toBeNull();
  });

  it('renders button links from attribute lists and the button shortcut', () => {
    const content = [
      '[Docs](https://example.com/docs){.md-button}',
      '',
      '[Go](https://example.com/go){.md-button .md-button--primary}',
      '',
      '[!button Shortcut](https://example.com/shortcut)',
      '',
      '[!button--primary Primary](https://example.com/primary)',
      '',
      '[Plain](https://example.com/plain)',
    ].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    const links = Array.from(container.querySelectorAll('a'));
    const findLink = (text: string) =>
      links.find(link => link.textContent === text)!;
    const docs = findLink('Docs');
    expect(docs.classList.contains('md-button')).toBe(true);
    expect(docs.getAttribute('href')).toBe('https://example.com/docs');
    const go = findLink('Go');
    expect(go.classList.contains('md-button')).toBe(true);
    expect(go.classList.contains('md-button--primary')).toBe(true);
    const shortcut = findLink('Shortcut');
    expect(shortcut.classList.contains('md-button')).toBe(true);
    expect(shortcut.classList.contains('md-button--primary')).toBe(false);
    const primary = findLink('Primary');
    expect(primary.classList.contains('md-button')).toBe(true);
    expect(primary.classList.contains('md-button--primary')).toBe(true);
    const plain = findLink('Plain');
    expect(plain.classList.contains('md-button')).toBe(false);
    expect(container.textContent).not.toContain('{.md-button}');
    expect(container.textContent).not.toContain('!button');
  });

  it('renders clickable task list checkboxes', () => {
    const content = ['- [ ] First task', '- [x] Second task'].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    expect(container.querySelector('ul.markdown-docs-task-list')).not.toBeNull();
    expect(container.querySelectorAll('li.markdown-docs-task-item')).toHaveLength(
      2,
    );
    const boxes = Array.from(
      container.querySelectorAll('input.markdown-docs-task-checkbox'),
    ) as HTMLInputElement[];
    expect(boxes).toHaveLength(2);
    expect(boxes[0].disabled).toBe(false);
    expect(boxes[0].checked).toBe(false);
    expect(boxes[1].disabled).toBe(false);
    expect(boxes[1].checked).toBe(true);

    boxes[0].click();
    expect(boxes[0].checked).toBe(true);
    boxes[0].click();
    expect(boxes[0].checked).toBe(false);
  });
});
