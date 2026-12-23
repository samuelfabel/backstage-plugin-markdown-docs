import { test, expect } from '@playwright/test';
import { openDemoDocs } from './markdown-docs-page';

test('includes source files as highlighted code and shows snippet errors', async ({
  page,
}) => {
  await openDemoDocs(page);
  await page.getByRole('button', { name: 'snippets.md', exact: true }).click();

  const blocks = page.locator('pre:has(code.language-ts)');
  await expect(blocks).toHaveCount(4);

  const full = blocks.filter({ hasText: 'export function greet' });
  await expect(full).toHaveCount(2);
  await expect(full.first()).toBeVisible();
  await expect(full.first().locator('.hljs-keyword').first()).toHaveText(
    'export',
  );

  const range = blocks.filter({ hasText: 'second line' });
  await expect(range).toBeVisible();
  await expect(range).toContainText('third line');
  await expect(range).not.toContainText('first line');
  await expect(range).not.toContainText('fourth line');

  const section = blocks.filter({ hasText: 'hello from a section' });
  await expect(section).toBeVisible();
  await expect(section).not.toContainText('not included in the section');
  await expect(section).not.toContainText('[start:greeting]');

  const markdownBlock = page.locator('pre:has(code.language-markdown)');
  await expect(markdownBlock).toBeVisible();
  await expect(markdownBlock.locator('code')).toContainText('# Setup');
  await expect(
    page.getByRole('heading', { name: 'Setup', exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole('heading', { name: 'Included section', exact: true }),
  ).toBeVisible();

  const errors = page.locator('.markdown-docs-snippet-error');
  await expect(errors).toHaveCount(2);
  await expect(errors.nth(0)).toContainText('missing-file.ts');
  await expect(errors.nth(0)).toContainText('File not found');
  await expect(errors.nth(1)).toContainText(
    'Path leaves the documentation source',
  );
});
