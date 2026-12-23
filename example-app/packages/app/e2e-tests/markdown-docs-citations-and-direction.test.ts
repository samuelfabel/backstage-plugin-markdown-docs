import { test, expect } from '@playwright/test';
import { openDemoDocs } from './markdown-docs-page';

test('renders citations, cross references, ruby, endnotes, and direction', async ({
  page,
}) => {
  await openDemoDocs(page);

  const bibliography = page.locator('.markdown-docs-bibliography');
  await expect(bibliography).toHaveCount(1);
  const entries = bibliography.locator('.markdown-docs-bibliography-entry');
  await expect(entries).toHaveCount(2);
  await expect(entries.nth(0)).toContainText('Doe, J.');
  await expect(entries.nth(0).locator('em')).toHaveText('Markdown Notes');
  await expect(entries.nth(1)).toContainText('Smith, A.');

  const citations = page.locator('.markdown-docs-citation');
  await expect(citations).toHaveCount(2);
  await expect(citations.nth(0).locator('a')).toHaveText('[1]');
  await expect(citations.nth(0).locator('a')).toHaveAttribute(
    'href',
    '#markdown-docs-cite-doe2020',
  );
  await expect(citations.nth(1)).toContainText('p. 42');
  await expect(citations.nth(1).locator('a')).toHaveText('[2]');

  const xref = page.locator('a.markdown-docs-xref', {
    hasText: 'Citations, cross references, ruby, and direction',
  });
  await expect(xref).toHaveAttribute('href', '#citations');

  await expect(page.locator('ruby')).toHaveCount(1);
  await expect(page.locator('ruby rt')).toHaveText('かんじ');
  await expect(page.locator('span[dir="rtl"]')).toHaveText('مرحبا');

  const arabic = page.locator('p[dir="auto"]', { hasText: 'هذا نص عربي.' });
  await expect(arabic).toBeVisible();
  const computedDirection = await arabic.evaluate(
    element => getComputedStyle(element).direction,
  );
  expect(computedDirection).toBe('rtl');

  const endnotes = page.locator('.markdown-docs-endnotes');
  await expect(endnotes).toHaveCount(1);
  await expect(endnotes.locator('.markdown-docs-endnotes-title')).toHaveText(
    'Endnotes',
  );
  await expect(endnotes).toContainText('Footnotes come from remark-gfm.');
  await expect(page.locator('.markdown-docs-endnotes + p')).toContainText(
    'A paragraph after the endnotes marker.',
  );
});
