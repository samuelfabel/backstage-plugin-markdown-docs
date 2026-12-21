import { expect, type Page } from '@playwright/test';

export async function openDemoDocs(
  page: Page,
  file: string | null = 'README.md',
) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Enter' }).click();

  const demoLink = page
    .getByRole('link', { name: /markdown-docs-demo/ })
    .first();
  await expect(demoLink).toBeVisible();
  await demoLink.click();

  await page.getByRole('link', { name: 'Documentation', exact: true }).click();
  if (file) {
    await expect(
      page.getByRole('button', { name: file, exact: true }),
    ).toBeVisible();
  }
}
