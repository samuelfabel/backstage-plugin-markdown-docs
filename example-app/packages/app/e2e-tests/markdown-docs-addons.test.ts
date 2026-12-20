import { test, expect, type Page } from '@playwright/test';

async function openDemoDocs(page: Page) {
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

test('renders valid draw.io and LikeC4 blocks', async ({ page }) => {
  await openDemoDocs(page);

  const drawio = page.locator('.markdown-docs-drawio');
  await expect(drawio.locator('svg')).toBeVisible();
  await expect(drawio).toContainText('Docs folder');
  await expect(drawio).toContainText('Backstage');
  await expect(page.locator('pre:has(code.language-drawio)')).toBeHidden();

  const likec4 = page.locator('.markdown-docs-likec4 .likec4-view');
  await expect(likec4).toBeVisible();
  await expect(likec4.getByText('User', { exact: true })).toBeVisible();
  await expect(likec4.getByText('Docs', { exact: true })).toBeVisible();
  await expect(
    likec4.getByText('opens the Documentation tab', { exact: true }),
  ).toBeVisible();
  await expect(page.locator('pre:has(code.language-likec4)')).toBeHidden();
});

test('restores the source code for broken draw.io and LikeC4 blocks', async ({
  page,
}) => {
  await openDemoDocs(page);

  await page.getByRole('button', { name: 'broken.md', exact: true }).click();

  const drawioPre = page.locator('pre:has(code.language-drawio)');
  await expect(drawioPre).toBeVisible();
  await expect(drawioPre.locator('code')).toContainText('<mxGraphModel>');
  await expect(page.locator('.markdown-docs-drawio')).toHaveCount(0);

  const likec4Pre = page.locator('pre:has(code.language-likec4)');
  await expect(likec4Pre).toBeVisible();
  await expect(likec4Pre.locator('code')).toContainText("user = actor 'User'");
  await expect(page.locator('.markdown-docs-likec4')).toHaveCount(0);
});
