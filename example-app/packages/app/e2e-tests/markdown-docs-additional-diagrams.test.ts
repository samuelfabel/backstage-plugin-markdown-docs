import { test, expect } from '@playwright/test';
import { openDemoDocs } from './markdown-docs-page';

test('renders gantt, class, and sequence diagrams with Mermaid', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', error => errors.push(error.message));

  // Load a document with only the additional diagram blocks, so other addons
  // do not add noise to the console check.
  await page.route('**/api/markdown-docs/tree**', async route => {
    const response = await route.fetch();
    const json = await response.json();
    await route.fulfill({
      response,
      json: { ...json, files: ['additional-diagrams.md'] },
    });
  });

  await openDemoDocs(page, null);

  const wrappers = page.locator('.markdown-docs-additional-diagrams');
  await expect(wrappers).toHaveCount(6);

  const expected = [
    ['Plan', 'Task'],
    ['Full Plan', 'Task'],
    ['Animal', 'eat'],
    ['Vehicle', 'drive'],
    ['Alice', 'Hello'],
    ['Carol', 'Full Hello'],
  ];

  for (let index = 0; index < expected.length; index += 1) {
    const wrapper = wrappers.nth(index);
    await expect(wrapper.locator('svg')).toBeVisible();
    await expect(wrapper.locator('svg .error-icon')).toHaveCount(0);
    for (const text of expected[index]) {
      await expect(wrapper).toContainText(text);
    }
  }

  await expect(page.locator('pre:has(code.language-gantt)').first()).toBeHidden();
  await expect(page.locator('pre:has(code.language-class)').first()).toBeHidden();
  await expect(
    page.locator('pre:has(code.language-sequence)').first(),
  ).toBeHidden();

  expect(errors).toEqual([]);
});

test('restores an invalid additional diagram block and warns', async ({
  page,
}) => {
  const warnings: string[] = [];
  page.on('console', message => {
    if (message.type() === 'warning') warnings.push(message.text());
  });

  await openDemoDocs(page);
  await page.getByRole('button', { name: 'broken.md', exact: true }).click();

  const ganttPre = page
    .locator('pre:has(code.language-gantt)')
    .filter({ hasText: 'this is not ::: valid' });
  await expect(ganttPre).toBeVisible();
  await expect(page.locator('.markdown-docs-additional-diagrams')).toHaveCount(0);
  await expect
    .poll(() =>
      warnings.some(text =>
        text.includes(
          '[markdown-docs] additional-diagrams could not render a block',
        ),
      ),
    )
    .toBe(true);
});
