import { test, expect } from '@playwright/test';
import { openDemoDocs } from './markdown-docs-page';

test('renders tab blocks, captions, and HTML blocks', async ({ page }) => {
  await openDemoDocs(page);

  const tabs = page.locator('.markdown-docs-tabs');
  await expect(tabs).toHaveCount(1);
  await expect(tabs.locator('.markdown-docs-tab-label')).toHaveText([
    'First tab',
    'Second tab',
  ]);
  const contents = tabs.locator('.markdown-docs-tab-content');
  await expect(contents.nth(0)).toBeVisible();
  await expect(contents.nth(1)).toBeHidden();

  await tabs
    .locator('.markdown-docs-tab-label', { hasText: 'Second tab' })
    .click();
  await expect(contents.nth(1)).toBeVisible();
  await expect(contents.nth(0)).toBeHidden();
  await expect(contents.nth(1)).toContainText('Content from the second tab.');

  await expect(page.locator('.demo-box')).toContainText(
    'Markdown works inside HTML blocks.',
  );
  await expect(
    page.locator('figure.markdown-docs-figure figcaption'),
  ).toHaveText('Addon status table');
});
