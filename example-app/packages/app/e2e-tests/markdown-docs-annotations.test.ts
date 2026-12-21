import { expect, test } from '@playwright/test';

import { openDemoDocs } from './markdown-docs-page';

test('renders code annotations and hides marker comments', async ({ page }) => {
  await openDemoDocs(page);

  const wrapper = page.locator('.markdown-docs-annotated-code').first();
  await expect(wrapper).toBeVisible();
  const code = wrapper.locator('pre code');
  await expect(code).toContainText('const answer = 42;');
  await expect(code).not.toContainText('// (1)');
  await expect(code).not.toContainText('// (2)');

  const lineMarkers = wrapper.locator(
    '.markdown-docs-code-line .markdown-docs-annotation-marker',
  );
  await expect(lineMarkers).toHaveText(['(1)', '(2)']);

  const items = wrapper.locator('ol.markdown-docs-annotations > li');
  await expect(items).toHaveCount(2);
  await expect(items.nth(0)).toContainText('(1)');
  await expect(items.nth(0)).toContainText('Set the value.');
  await expect(items.nth(1)).toContainText('(2)');
  await expect(items.nth(1)).toContainText('Print it.');

  await expect(
    page.locator('ol').filter({ hasText: 'Set the value.' }),
  ).toHaveCount(1);
});
