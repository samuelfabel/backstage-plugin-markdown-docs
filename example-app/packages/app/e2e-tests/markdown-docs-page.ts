import { expect, type Page } from '@playwright/test';

export async function openDemoDocs(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Enter' }).click();

  const demoLink = page
    .getByRole('link', { name: /markdown-docs-demo/ })
    .first();
  await expect(demoLink).toBeVisible();
  await demoLink.click();

  await page.getByRole('link', { name: 'Documentation', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'README.md', exact: true }),
  ).toBeVisible();
}
