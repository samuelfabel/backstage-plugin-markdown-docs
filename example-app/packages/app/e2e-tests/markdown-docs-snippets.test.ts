import { test, expect } from '@playwright/test';
import { openDemoDocs } from './markdown-docs-page';

test('includes source files as highlighted code and shows snippet errors', async ({
  page,
}) => {
  await openDemoDocs(page);
  await page.getByRole('button', { name: 'snippets.md', exact: true }).click();

  const included = page.locator('pre:has(code.language-ts)');
  await expect(included).toHaveCount(2);
  await expect(included.first()).toBeVisible();
  await expect(included.first().locator('code')).toContainText(
    'export function greet',
  );
  await expect(included.first().locator('.hljs-keyword').first()).toHaveText(
    'export',
  );

  const markdownBlock = page.locator('pre:has(code.language-markdown)');
  await expect(markdownBlock).toBeVisible();
  await expect(markdownBlock.locator('code')).toContainText('# Setup');
  await expect(
    page.getByRole('heading', { name: 'Setup', exact: true }),
  ).toHaveCount(0);

  const errors = page.locator('.markdown-docs-snippet-error');
  await expect(errors).toHaveCount(2);
  await expect(errors.nth(0)).toContainText('missing-file.ts');
  await expect(errors.nth(0)).toContainText('File not found');
  await expect(errors.nth(1)).toContainText('Path leaves the documentation source');
});
