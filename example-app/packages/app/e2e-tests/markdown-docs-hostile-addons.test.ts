import { test, expect } from '@playwright/test';
import { openDemoDocs } from './markdown-docs-page';

type LinkInfo = { text: string; href: string | null };

function collectLinks(links: Element[]): LinkInfo[] {
  return links.map(link => ({
    text: link.textContent?.trim() ?? '',
    href:
      link.getAttribute('href') ??
      link.getAttribute('xlink:href') ??
      link.getAttributeNS('http://www.w3.org/1999/xlink', 'href'),
  }));
}

function findUnsafeOutput(root: Element): string[] {
  const unsafeCss = (value: string): boolean => {
    if (
      /(?:java|vb)script:|expression\s*\(|@import|-moz-binding|behavior\s*:/i.test(
        value,
      )
    ) {
      return true;
    }
    const urls = value.matchAll(/url\s*\(\s*(['"]?)([^'")]+)\1\s*\)/gi);
    for (const match of urls) {
      const url = match[2].trim();
      const safeFragment = /^#[A-Za-z0-9_.:-]+$/.test(url);
      const safeData =
        /^data:image\/(?:png|jpe?g|gif|webp);base64,[a-z0-9+/=\s]+$/i.test(url);
      if (!safeFragment && !safeData) return true;
    }
    return false;
  };

  const problemsFound: string[] = [];
  for (const element of Array.from(root.querySelectorAll('*'))) {
    for (const attr of Array.from(element.attributes)) {
      const name = attr.name.toLowerCase();
      const value = attr.value;
      if (name.startsWith('on')) {
        problemsFound.push(`${element.localName} has ${name}`);
      }
      if (name === 'href' || name === 'xlink:href' || name === 'src') {
        const url = value.trim();
        const tag = element.localName.toLowerCase();
        const safeImageData =
          /^data:image\/(?:png|jpe?g|gif|webp);base64,[a-z0-9+/=\s]+$/i.test(
            url,
          );
        const imageSource =
          name === 'src' ? tag === 'img' : tag === 'image' || tag === 'feimage';
        const unsafeData =
          /^data:/i.test(url) && !(safeImageData && imageSource);
        if (/^(?:javascript|vbscript):/i.test(url) || unsafeData) {
          problemsFound.push(`${element.localName} has ${name}=${value}`);
        }
      }
      if (
        (name === 'style' ||
          name === 'fill' ||
          name === 'stroke' ||
          name === 'filter' ||
          name === 'clip-path' ||
          name === 'mask') &&
        unsafeCss(value)
      ) {
        problemsFound.push(`${element.localName} has ${name}=${value}`);
      }
    }
    if (element.localName.toLowerCase() === 'style') {
      const inSvg = Boolean(element.closest('svg'));
      const inForeignObject = Boolean(element.closest('foreignObject'));
      if (!inSvg || inForeignObject) {
        problemsFound.push('style outside SVG');
      }
      if (unsafeCss(element.textContent ?? '')) {
        problemsFound.push('style has unsafe CSS');
      }
    }
  }
  if (/javascript:/i.test(root.innerHTML)) {
    problemsFound.push('output contains javascript:');
  }
  return problemsFound;
}

test('sanitizes hostile addon output in the browser', async ({ page }) => {
  await page.addInitScript(() => {
    (window as unknown as { __xss: string[] }).__xss = [];
  });

  await openDemoDocs(page);
  await page.getByRole('button', { name: 'hostile.md', exact: true }).click();

  const mathjax = page.locator('.markdown-docs-mathjax');
  const graphviz = page.locator('.markdown-docs-graphviz');
  const mermaid = page.locator('.markdown-docs-mermaid');
  const mdx = page.locator('.markdown-docs-mdx');

  await expect(mathjax.locator('mjx-container svg')).toBeVisible();
  await expect(graphviz.locator('svg')).toBeVisible();
  await expect(mermaid.locator('svg')).toBeVisible();
  await expect(
    mdx.getByRole('heading', { name: 'Safe MDX heading', exact: true }),
  ).toBeVisible();

  for (const wrapper of [mathjax, graphviz, mermaid, mdx]) {
    await expect(wrapper.locator('script, iframe, object, embed')).toHaveCount(
      0,
    );
    const problems = await wrapper.evaluate(findUnsafeOutput);
    expect(problems).toEqual([]);
  }

  const mathjaxLinks = await mathjax.locator('a').evaluateAll(collectLinks);
  expect(mathjaxLinks.flatMap(link => (link.href ? [link.href] : []))).toEqual([
    'https://example.com/mathjax',
  ]);
  await expect(mathjax.locator('[style*="url("]')).toHaveCount(0);

  await expect(graphviz).toContainText('Safe graph node');
  await expect(graphviz).toContainText('Bad graph node');
  await expect(graphviz).toContainText('Image graph node');
  expect(await graphviz.locator('a').evaluateAll(collectLinks)).toEqual(
    expect.arrayContaining([
      { text: 'Safe graph node', href: 'https://example.com/graphviz' },
      { text: 'Bad graph node', href: null },
    ]),
  );

  await expect(mermaid).toContainText('Safe mermaid node');
  await expect(mermaid).toContainText('Bad mermaid node');
  expect(await mermaid.locator('a').evaluateAll(collectLinks)).toEqual(
    expect.arrayContaining([
      { text: 'Safe mermaid node', href: 'https://example.com/mermaid' },
      { text: 'Bad mermaid node', href: null },
    ]),
  );
  const mermaidImages = await mermaid.locator('img').evaluateAll(images =>
    images.map(image => ({
      src: image.getAttribute('src') ?? '',
      onerror: image.getAttribute('onerror'),
    })),
  );
  expect(mermaidImages.length).toBeGreaterThan(0);
  for (const image of mermaidImages) {
    expect(image.onerror).toBeNull();
    expect(image.src).not.toMatch(
      /^\s*(?:javascript|vbscript|data:image\/svg)/i,
    );
  }

  await expect(mdx).toContainText('safe mdx link');
  await expect(mdx.locator('a', { hasText: 'safe mdx link' })).toHaveAttribute(
    'href',
    'https://example.com/mdx',
  );
  await expect(
    mdx.locator('a', { hasText: 'bad mdx link' }),
  ).not.toHaveAttribute('href', /.*/);
  await expect(
    mdx.locator('a', { hasText: 'bad data link' }),
  ).not.toHaveAttribute('href', /.*/);
  await expect(mdx.locator('div', { hasText: 'styled mdx' })).toBeVisible();
  const mdxImages = mdx.locator('img');
  await expect(mdxImages).toHaveCount(1);
  await expect(mdxImages).toHaveAttribute('src', 'data:image/png;base64,AAAA');

  await page.waitForTimeout(500);
  const xss = await page.evaluate(
    () => (window as unknown as { __xss: string[] }).__xss,
  );
  expect(xss).toEqual([]);
});
