import { test, expect } from '@playwright/test';
import { openDemoDocs } from './markdown-docs-page';

test('renders Structurizr views and an Observable Plot chart', async ({
  page,
}) => {
  await openDemoDocs(page);

  const structurizr = page.locator('.markdown-docs-structurizr');
  await expect(structurizr).toHaveCount(1);
  await expect(structurizr.locator('.markdown-docs-structurizr-view')).toHaveCount(2);
  await expect(structurizr.locator('svg')).toHaveCount(2);

  const contextView = structurizr.locator(
    '[data-view-key="context"]',
  );
  await expect(contextView.locator('svg')).toBeVisible();
  await expect(contextView).toContainText('System context');
  await expect(contextView).toContainText('User');
  await expect(contextView).toContainText('markdown-docs');
  await expect(contextView).toContainText('opens Documentation tab');

  const containerView = structurizr.locator(
    '[data-view-key="containers"]',
  );
  await expect(containerView.locator('svg')).toBeVisible();
  await expect(containerView).toContainText('Container view');
  await expect(containerView).toContainText('Frontend plugin');
  await expect(containerView).toContainText('Backend plugin');
  await expect(containerView).toContainText('requests content');
  await expect(
    containerView.locator('.markdown-docs-structurizr-edge'),
  ).toHaveCount(2);

  const plot = page.locator('.markdown-docs-plot');
  await expect(plot).toHaveCount(1);
  await expect(plot.locator('svg')).toBeVisible();
  await expect(plot).toContainText('Docs by team');
  await expect(plot.locator('svg rect').first()).toBeVisible();

  await expect(
    page.locator('pre:has(code.language-structurizr)').first(),
  ).toBeHidden();
  await expect(page.locator('pre:has(code.language-plot)').first()).toBeHidden();
});

test('restores invalid Structurizr and Plot blocks and warns', async ({
  page,
}) => {
  const warnings: string[] = [];
  page.on('console', message => {
    if (message.type() === 'warning') warnings.push(message.text());
  });

  await openDemoDocs(page);
  await page.getByRole('button', { name: 'broken.md', exact: true }).click();

  await expect
    .poll(() =>
      warnings.some(text =>
        text.includes('[markdown-docs] structurizr could not render a block'),
      ),
    )
    .toBe(true);
  await expect
    .poll(() =>
      warnings.some(text =>
        text.includes('[markdown-docs] plot could not render a block'),
      ),
    )
    .toBe(true);

  const structurizrPre = page.locator('pre:has(code.language-structurizr)');
  await expect(structurizrPre).toBeVisible();
  await expect(structurizrPre).toContainText('user = person');
  await expect(page.locator('.markdown-docs-structurizr')).toHaveCount(0);

  const plotPre = page.locator('pre:has(code.language-plot)');
  await expect(plotPre).toBeVisible();
  await expect(plotPre).toContainText('"marks"');
  await expect(page.locator('.markdown-docs-plot')).toHaveCount(0);
});
