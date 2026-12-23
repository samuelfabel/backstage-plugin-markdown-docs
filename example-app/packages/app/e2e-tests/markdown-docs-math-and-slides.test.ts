import { test, expect } from '@playwright/test';
import { openDemoDocs } from './markdown-docs-page';

test('renders MathML, AsciiMath, TeX math, and Kroki diagrams without an addon', async ({
  page,
}) => {
  await openDemoDocs(page);

  const mathmlInline = page.locator('p', { hasText: 'MathML inline:' });
  await expect(mathmlInline.locator('math')).toHaveCount(1);
  await expect(mathmlInline.locator('msup')).toHaveCount(1);

  const mathmlBlock = page.locator('.markdown-docs-mathml');
  await expect(mathmlBlock).toHaveCount(1);
  await expect(mathmlBlock.locator('math mfrac')).toHaveCount(1);

  const asciimath = page.locator('.markdown-docs-asciimath');
  await expect(asciimath).toHaveCount(1);
  await expect(asciimath.locator('math msqrt msup')).toHaveCount(2);

  const texInline = page.locator('.markdown-docs-math-inline');
  await expect(texInline).toHaveCount(1);
  await expect(texInline.locator('math msup')).toHaveCount(3);

  const texDisplay = page.locator('.markdown-docs-math-display');
  await expect(texDisplay).toHaveCount(1);
  await expect(texDisplay.locator('math mfrac')).toHaveCount(1);

  const kroki = page.locator('.markdown-docs-kroki');
  await expect(kroki).toHaveCount(1);
  await expect(kroki).toHaveAttribute('data-kroki-type', 'graphviz');
  const image = kroki.locator('img');
  await expect(image).toHaveAttribute('alt', 'Kroki graphviz diagram');
  await expect(image).toHaveAttribute(
    'src',
    /^https:\/\/kroki\.io\/graphviz\/svg\/[A-Za-z0-9_=-]+$/,
  );
});

test('renders Marp slides from a Markdown file', async ({ page }) => {
  await openDemoDocs(page);
  await page.getByRole('button', { name: 'marp.md', exact: true }).click();

  await expect(page.locator('.markdown-docs-slides')).toHaveCount(1);
  const slides = page.locator('.markdown-docs-slide');
  await expect(slides).toHaveCount(2);
  await expect(slides.nth(0).locator('h1')).toHaveText('Slide one');
  await expect(slides.nth(0)).toContainText('Slide one body.');
  await expect(slides.nth(1)).toHaveClass(/lead/);
  await expect(slides.nth(1).locator('h1')).toHaveText('Slide two');
  await expect(slides.nth(1)).toContainText('Slide two body.');
});
