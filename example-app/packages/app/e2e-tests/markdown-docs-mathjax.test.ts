import { test, expect } from '@playwright/test';
import { openDemoDocs } from './markdown-docs-page';

test('renders a mathjax block with SVG output', async ({ page }) => {
  await openDemoDocs(page);

  const mathjax = page.locator('.markdown-docs-mathjax');
  await expect(mathjax).toHaveCount(1);
  await expect(mathjax.locator('mjx-container')).toHaveAttribute(
    'display',
    'true',
  );
  await expect(mathjax.locator('svg')).toBeVisible();
  await expect(
    page.locator('pre:has(code.language-mathjax)').first(),
  ).toBeHidden();
});

test('restores an invalid mathjax block and warns', async ({ page }) => {
  const warnings: string[] = [];
  page.on('console', message => {
    if (message.type() === 'warning') warnings.push(message.text());
  });

  await openDemoDocs(page);
  await page.getByRole('button', { name: 'broken.md', exact: true }).click();

  await expect
    .poll(() =>
      warnings.some(text =>
        text.includes('[markdown-docs] mathjax could not render a block'),
      ),
    )
    .toBe(true);

  const pre = page.locator('pre:has(code.language-mathjax)');
  await expect(pre).toBeVisible();
  await expect(pre).toContainText('\\begin{matrix} a');
  await expect(page.locator('.markdown-docs-mathjax')).toHaveCount(0);
});
