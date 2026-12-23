import { test, expect } from '@playwright/test';
import { openDemoDocs } from './markdown-docs-page';

test('renders smart symbols, magic links, escaped text, md_in_html, line breaks, and fancy lists', async ({
  page,
}) => {
  await openDemoDocs(page);

  const symbols = page.locator('p', { hasText: 'Smart symbols:' });
  await expect(symbols.locator('sup').first()).toHaveText('st');
  await expect(symbols).toContainText('½');
  await expect(symbols).toContainText('℅');

  const links = page.locator('p', { hasText: 'Repository links:' });
  const issue = links.locator('a.magiclink', { hasText: 'acme/docs#12' });
  await expect(issue).toHaveAttribute(
    'href',
    'https://github.com/acme/docs/issues/12',
  );
  await expect(issue).toHaveClass(/magiclink-issue/);
  await expect(issue).toHaveClass(/magiclink-github/);
  const pull = links.locator('a.magiclink', { hasText: 'acme/docs!7' });
  await expect(pull).toHaveAttribute(
    'href',
    'https://github.com/acme/docs/pull/7',
  );
  const mention = links.locator('a.magiclink', { hasText: '@octocat' });
  await expect(mention).toHaveAttribute('href', 'https://github.com/octocat');
  const repository = links.locator('a.magiclink', { hasText: 'octocat/docs' });
  await expect(repository).toHaveAttribute(
    'href',
    'https://github.com/octocat/docs',
  );

  const escaped = page.locator('p', { hasText: 'Escaped text:' });
  await expect(escaped).toContainText('We\u00a0can\u00a0escape');
  await expect(escaped).toContainText('*not italic*');
  await expect(escaped.locator('em')).toHaveCount(0);

  const better = page.locator('p', { hasText: 'Better emphasis:' });
  await expect(better.locator('em strong')).toHaveText(
    "I'm bold and italic.",
  );

  const htmlBlock = page.locator('.markdown-docs-md-html');
  await expect(htmlBlock).not.toHaveAttribute('markdown', /.*/);
  await expect(htmlBlock.locator('strong')).toHaveText('Markdown');
  await expect(htmlBlock.locator('em')).toHaveText('emphasis');

  const inlineHtml = page
    .locator('p', { hasText: 'Inline Markdown in HTML.' })
    .last();
  await expect(inlineHtml.locator('em')).toHaveText('Markdown');

  const spanHtml = page.locator('div', { hasText: '# Not a header' }).last();
  await expect(spanHtml.locator('em')).toHaveText('Not');
  await expect(spanHtml.locator('h1')).toHaveCount(0);

  const lineBreak = page
    .locator('p', { hasText: 'Line one' })
    .filter({ hasText: 'Line two' });
  await expect(lineBreak.locator('br')).toHaveCount(1);

  const lists = page.locator('ol.markdown-docs-list');
  await expect(lists).toHaveCount(2);
  await expect(lists.nth(0)).toHaveAttribute('type', 'a');
  await expect(lists.nth(0).locator('li')).toHaveCount(2);
  await expect(lists.nth(1)).toHaveAttribute('type', 'i');
  await expect(lists.nth(1).locator('li')).toHaveText([
    'Roman one',
    'Roman two',
  ]);
});
