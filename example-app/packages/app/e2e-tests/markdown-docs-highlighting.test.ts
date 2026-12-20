import { test, expect } from '@playwright/test';
import { openDemoDocs } from './markdown-docs-page';

test('highlights fenced and inline code in the demo docs', async ({ page }) => {
  await openDemoDocs(page);

  const block = page
    .locator('.markdown-docs-code-block')
    .filter({ has: page.locator('code.language-js') });
  await expect(block.locator('.markdown-docs-code-title')).toHaveText(
    'demo.js',
  );

  const pre = block.locator('pre');
  await expect(pre).toHaveClass(/\bmarkdown-docs-pre\b/);
  await expect(pre).toHaveClass(/\blinenos\b/);

  const lines = pre.locator('.markdown-docs-code-line');
  await expect(lines).toHaveCount(2);
  await expect(lines.nth(0)).not.toHaveClass(/\bhl\b/);
  await expect(lines.nth(1)).toHaveClass(/\bhl\b/);

  await expect(lines.nth(0).locator('.hljs-keyword')).toHaveText('const');
  await expect(lines.nth(0).locator('.hljs-string')).toHaveText("'copy me'");
  await expect(lines.nth(1).locator('.hljs-title')).toHaveText('log');
  await expect(pre.locator('code')).toContainText("const message = 'copy me';");

  const inline = page.locator('code.hljs').filter({ hasText: 'const a = 1' });
  await expect(inline.locator('.hljs-keyword')).toHaveText('const');
});

test('copies the highlighted code with the copy button', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await openDemoDocs(page);

  const block = page
    .locator('.markdown-docs-code-block')
    .filter({ has: page.locator('code.language-js') });
  const copyButton = block.getByRole('button', { name: 'Copy code' });
  await expect(copyButton).toBeVisible();
  await copyButton.click();
  await expect(block.getByRole('button', { name: 'Copied' })).toBeVisible();

  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toBe("const message = 'copy me';\nconsole.log(message);");
});
