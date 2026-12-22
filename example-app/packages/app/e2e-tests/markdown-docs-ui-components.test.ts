import { test, expect } from '@playwright/test';
import { openDemoDocs } from './markdown-docs-page';

test('renders cards, badges, buttons, and interactive checklists', async ({
  page,
}) => {
  await openDemoDocs(page);

  const cards = page.locator('.markdown-docs-cards .markdown-docs-card');
  await expect(cards).toHaveCount(2);
  await expect(cards.nth(0).locator('.markdown-docs-card-title')).toHaveText(
    'Documentation card',
  );
  await expect(cards.nth(0)).toContainText('Card body with Markdown');
  await expect(cards.nth(1).locator('.markdown-docs-card-title')).toHaveText(
    'Checklist card',
  );

  await expect(page.locator('.markdown-docs-badge').first()).toHaveText('New');
  await expect(page.locator('.markdown-docs-badge.success')).toHaveText(
    'Stable',
  );
  await expect(page.locator('.markdown-docs-badge.warning')).toHaveText(
    'Warning',
  );
  await expect(page.locator('.markdown-docs-badge.danger')).toHaveText(
    'Error',
  );

  const button = page.getByRole('link', { name: 'Docs button' });
  await expect(button).toHaveClass(/md-button/);
  await expect(button).toHaveAttribute('href', 'https://backstage.io/docs');
  const primary = page.getByRole('link', { name: 'Primary button' });
  await expect(primary).toHaveClass(/md-button--primary/);

  const checklist = page.locator('.markdown-docs-task-list').last();
  const boxes = checklist.locator('input.markdown-docs-task-checkbox');
  await expect(boxes).toHaveCount(2);
  await expect(boxes.nth(0)).toBeEnabled();
  await expect(boxes.nth(0)).not.toBeChecked();
  await expect(boxes.nth(1)).toBeChecked();
  await boxes.nth(0).check();
  await expect(boxes.nth(0)).toBeChecked();
});
