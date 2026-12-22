import { render } from '@testing-library/react';
import { MarkdownBody } from 'backstage-plugin-markdown-docs';

describe('smartsymbols, magiclink, escapeall, betterem, md_in_html, nl2br, and fancy lists', () => {
  it('replaces ordinal numbers, fractions, and care of symbols', () => {
    const content = [
      '1st 2nd 3rd 4th 11th, 1/2 and 3/4, c/o Ada.',
      '',
      'Code `1st 1/2 c/o` and [(c)] stay.',
      '',
      '101st place.',
    ].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    const paragraphs = Array.from(container.querySelectorAll('p'));
    expect(paragraphs[0].querySelectorAll('sup')).toHaveLength(5);
    expect(
      Array.from(paragraphs[0].querySelectorAll('sup')).map(
        sup => sup.textContent,
      ),
    ).toEqual(['st', 'nd', 'rd', 'th', 'th']);
    expect(paragraphs[0].textContent).toContain('1st');
    expect(paragraphs[0].textContent).toContain('½');
    expect(paragraphs[0].textContent).toContain('¾');
    expect(paragraphs[0].textContent).toContain('℅');
    expect(container.querySelector('code')?.textContent).toBe('1st 1/2 c/o');
    expect(container.textContent).toContain('101st place.');
    expect(container.textContent).toContain('©');
  });

  it('renders magiclink repository references and mentions', () => {
    const content = [
      'Issue acme/docs#12, pull acme/docs!7, discussion acme/docs?3.',
      '',
      'Commit acme/docs@abcdef1234567890 and compare acme/docs@abcdef1...1234567.',
      '',
      'GitLab gitlab:group/project#4 and merge gitlab:group/project!5.',
      '',
      'Mentions @octocat, @octocat/docs, @gitlab:group/project, and @x:jack.',
      '',
      'Email me@example.com and mailto:me@example.com stay.',
      '',
      'Code `acme/docs#12` and `@octocat` stay.',
    ].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    const links = Array.from(container.querySelectorAll('a.magiclink'));
    const byText = (text: string) =>
      links.find(link => link.textContent === text)!;
    const issue = byText('acme/docs#12');
    expect(issue.getAttribute('href')).toBe(
      'https://github.com/acme/docs/issues/12',
    );
    expect(issue.classList.contains('magiclink-issue')).toBe(true);
    expect(issue.classList.contains('magiclink-github')).toBe(true);
    const pull = byText('acme/docs!7');
    expect(pull.getAttribute('href')).toBe(
      'https://github.com/acme/docs/pull/7',
    );
    expect(pull.classList.contains('magiclink-pull')).toBe(true);
    const discussion = byText('acme/docs?3');
    expect(discussion.getAttribute('href')).toBe(
      'https://github.com/acme/docs/discussions/3',
    );
    const commit = byText('acme/docs@abcdef1234567890');
    expect(commit.getAttribute('href')).toBe(
      'https://github.com/acme/docs/commit/abcdef1234567890',
    );
    expect(commit.classList.contains('magiclink-commit')).toBe(true);
    const compare = byText('acme/docs@abcdef1...1234567');
    expect(compare.getAttribute('href')).toBe(
      'https://github.com/acme/docs/compare/abcdef1...1234567',
    );
    expect(compare.classList.contains('magiclink-compare')).toBe(true);
    const gitlabIssue = byText('gitlab:group/project#4');
    expect(gitlabIssue.getAttribute('href')).toBe(
      'https://gitlab.com/group/project/-/issues/4',
    );
    expect(gitlabIssue.classList.contains('magiclink-gitlab')).toBe(true);
    const gitlabMerge = byText('gitlab:group/project!5');
    expect(gitlabMerge.getAttribute('href')).toBe(
      'https://gitlab.com/group/project/-/merge_requests/5',
    );
    const user = byText('@octocat');
    expect(user.getAttribute('href')).toBe('https://github.com/octocat');
    expect(user.classList.contains('magiclink-mention')).toBe(true);
    const repository = byText('octocat/docs');
    expect(repository.getAttribute('href')).toBe(
      'https://github.com/octocat/docs',
    );
    expect(repository.classList.contains('magiclink-repository')).toBe(true);
    const gitlabRepo = byText('group/project');
    expect(gitlabRepo.getAttribute('href')).toBe(
      'https://gitlab.com/group/project',
    );
    expect(gitlabRepo.classList.contains('magiclink-gitlab')).toBe(true);
    const social = byText('@jack');
    expect(social.getAttribute('href')).toBe('https://x.com/jack');
    expect(social.classList.contains('magiclink-x')).toBe(true);
    expect(container.textContent).toContain('me@example.com');
    expect(container.textContent).toContain('mailto:me@example.com');
    const codes = Array.from(container.querySelectorAll('code'));
    expect(codes.map(code => code.textContent)).toEqual([
      'acme/docs#12',
      '@octocat',
    ]);
  });

  it('escapes any character outside code and protects escaped syntax', () => {
    const content = [
      '\\W\\e\\ \\c\\a\\n\\ \\e\\s\\c\\a\\p\\e\\ \\❤ \\*not italic\\*',
      '',
      'Escaped citation \\[\\@doe2020], xref \\[#heading], mention \\@octocat.',
      '',
      '`\\W` and ``\\*`` stay.',
      '',
      '```text',
      '\\W\\e',
      '```',
      '',
      'Line one\\',
      'Line two.',
      '',
      '## Heading',
    ].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    const paragraphs = Array.from(container.querySelectorAll('p'));
    expect(paragraphs[0].textContent).toBe(
      'We\u00a0can\u00a0escape\u00a0❤ *not italic*',
    );
    expect(paragraphs[0].querySelector('em')).toBeNull();
    const lineBreakParagraph = paragraphs.find(paragraph =>
      paragraph.textContent?.includes('Line oneLine two'),
    );
    expect(lineBreakParagraph).toBeDefined();
    expect(lineBreakParagraph?.querySelector('br')).not.toBeNull();
    expect(paragraphs[1].textContent).toBe(
      'Escaped citation [@doe2020], xref [#heading], mention @octocat.',
    );
    expect(paragraphs[1].querySelectorAll('a')).toHaveLength(0);
    expect(container.querySelectorAll('code')[0].textContent).toBe('\\W');
    expect(container.querySelectorAll('code')[1].textContent).toBe('\\*');
    expect(container.querySelector('pre code')?.textContent).toBe('\\W\\e');
  });

  it('renders BetterEm emphasis cases', () => {
    const content = [
      'This * won\'t emphasize * and this _will emphasize_.',
      '',
      'foo_bar_baz and foo*bar*baz.',
      '',
      '***I\'m italic and bold* I am just bold.**',
      '',
      '*I\'m italic. **I\'m bold and italic.** I\'m also just italic.*',
    ].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    const paragraphs = Array.from(container.querySelectorAll('p'));
    expect(paragraphs[0].querySelectorAll('em')).toHaveLength(1);
    expect(paragraphs[0].querySelector('em')?.textContent).toBe(
      'will emphasize',
    );
    expect(paragraphs[0].textContent).toContain("This * won't emphasize *");
    expect(paragraphs[1].textContent).toContain('foo_bar_baz');
    expect(paragraphs[1].querySelector('em')?.textContent).toBe('bar');
    expect(paragraphs[2].querySelector('em')?.textContent).toContain(
      "I'm italic and bold",
    );
    expect(paragraphs[2].querySelector('strong')).not.toBeNull();
    const nestedEm = paragraphs[3].querySelector('em');
    expect(nestedEm).not.toBeNull();
    expect(nestedEm?.querySelector('strong')?.textContent).toBe(
      "I'm bold and italic.",
    );
  });

  it('parses Markdown inside HTML elements with markdown attributes', () => {
    const content = [
      '<div class="note" markdown="1">',
      'This is a *Markdown* paragraph.',
      '',
      '- item one',
      '- item two',
      '</div>',
      '',
      '<section markdown="block">',
      '## Section heading',
      '',
      'A **bold** paragraph.',
      '</section>',
      '',
      '<p markdown="1">Inline *emphasis*.</p>',
      '',
      '<div markdown="span"># *Not* a header</div>',
      '',
      '<pre markdown="1">',
      'no *Markdown* here',
      '</pre>',
    ].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    const note = container.querySelector('div.note');
    expect(note).not.toBeNull();
    expect(note?.getAttribute('markdown')).toBeNull();
    expect(note?.querySelector('p em')?.textContent).toBe('Markdown');
    expect(note?.querySelectorAll('li')).toHaveLength(2);
    const section = container.querySelector('section');
    expect(section?.querySelector('h2')?.textContent).toBe('Section heading');
    expect(section?.querySelector('p strong')?.textContent).toBe('bold');
    const paragraph = container.querySelector('p');
    expect(paragraph?.querySelector('em')?.textContent).toBe('Markdown');
    const inline = Array.from(container.querySelectorAll('p')).find(
      item => item.textContent === 'Inline emphasis.',
    );
    expect(inline?.querySelector('em')?.textContent).toBe('emphasis');
    const spanDiv = Array.from(container.querySelectorAll('div')).find(
      item => item.textContent?.trim() === '# Not a header',
    );
    expect(spanDiv?.querySelector('em')?.textContent).toBe('Not');
    expect(spanDiv?.querySelector('h1')).toBeNull();
    expect(spanDiv?.textContent?.trim()).toBe('# Not a header');
    expect(container.querySelector('pre')?.textContent).toContain(
      'no *Markdown* here',
    );
  });

  it('turns newlines in paragraphs into line breaks', () => {
    const content = [
      'Line one',
      'Line two',
      '',
      '- item one',
      '  item two',
      '',
      '```text',
      'code one',
      'code two',
      '```',
    ].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    const paragraph = container.querySelector('p');
    expect(paragraph?.querySelector('br')).not.toBeNull();
    expect(paragraph?.textContent).toBe('Line oneLine two');
    const item = container.querySelector('li');
    expect(item?.querySelector('br')).not.toBeNull();
    expect(container.querySelector('pre code')?.querySelector('br')).toBeNull();
    expect(container.querySelector('pre code')?.textContent).toContain(
      'code one',
    );
    expect(container.querySelector('pre code')?.textContent).toContain(
      'code two',
    );
  });

  it('renders alphabetical and Roman fancy lists with the right ol type', () => {
    const content = [
      'a. Alpha one',
      'b. Alpha two',
      '',
      'A.  Upper one',
      'B.  Upper two',
      '',
      'i. Roman one',
      'ii. Roman two',
      '',
      'Between lists.',
      '',
      'c. Start at c',
      'd. Next',
      '',
      'iv. Lower roman start',
      'v. Next roman',
    ].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    const lists = Array.from(container.querySelectorAll('ol'));
    expect(lists).toHaveLength(5);
    expect(lists[0].getAttribute('type')).toBe('a');
    expect(lists[0].querySelectorAll('li')).toHaveLength(2);
    expect(lists[1].getAttribute('type')).toBe('A');
    expect(lists[2].getAttribute('type')).toBe('i');
    expect(lists[2].textContent).toContain('Roman one');
    expect(lists[2].textContent).not.toContain('i. Roman');
    expect(lists[3].getAttribute('type')).toBe('a');
    expect(lists[3].getAttribute('start')).toBe('3');
    expect(lists[4].getAttribute('type')).toBe('i');
    expect(lists[4].getAttribute('start')).toBe('4');
    expect(
      lists.filter(list => list.getAttribute('type') === 'a'),
    ).toHaveLength(2);
  });
});
