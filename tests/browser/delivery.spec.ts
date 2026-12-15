import { gzipSync } from 'node:zlib';
import { expect, test } from '@playwright/test';
import { homeUrl, systemUrl, openingBudget } from '../../src/app/site';
import copy from '../../src/content/landing.json' with { type: 'json' };

test('public HTML, sitemap and share cards agree without JavaScript', async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({ baseURL, javaScriptEnabled: false });
  try {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(copy.hero.first);
    await expect(page).toHaveTitle(copy.meta.title);
    for (const feature of Object.values(copy.features)) {
      const heading = page.getByRole('heading', { name: feature.heading, exact: true });
      await expect(heading).toBeVisible();
      await heading.scrollIntoViewIfNeeded();
      await expect(heading).toBeInViewport();
      await expect(page.getByText(feature.description, { exact: true })).toBeVisible();
    }
    const ld = JSON.parse(await page.locator('script[type="application/ld+json"]').innerText());
    expect(ld).toMatchObject({
      '@type': 'WebSite',
      url: homeUrl,
      description: copy.meta.description,
    });
    const image = new URL(ld.image);
    expect(image.origin).toBe(new URL(homeUrl).origin);
    const card = await page.request.get(image.pathname);
    expect(card.headers()['content-type']).toContain('image/png');
    const bytes = await card.body();
    expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([1200, 630]);
    const robots = await page.request.get('/robots.txt');
    expect(robots.headers()['content-type']).toContain('text/plain');
    expect(await robots.text()).toContain('Sitemap: ' + homeUrl + 'sitemap.xml');
    const sitemap = await page.request.get('/sitemap.xml');
    expect(sitemap.headers()['content-type']).toContain('xml');
    const urls = await page.evaluate(
      (xml) => {
        const doc = new DOMParser().parseFromString(xml, 'application/xml');
        return Array.from(doc.querySelectorAll('urlset > url > loc'), (el) => el.textContent);
      },
      await sitemap.text(),
    );
    expect(urls).toEqual([homeUrl, systemUrl]);
    for (const url of [homeUrl, systemUrl]) {
      await page.goto(new URL(url).pathname);
      await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', url);
      await expect(page.locator('meta[name=robots][content*=noindex]')).toHaveCount(0);
      const description = await page.locator('meta[name=description]').getAttribute('content');
      expect(description?.trim()).toBeTruthy();
      await expect(page.locator('meta[property="og:description"]')).toHaveAttribute(
        'content',
        description!,
      );
      await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', /luma/i);
      await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', url);
      await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
        'content',
        image.href,
      );
      await expect(page.locator('meta[property="og:image:alt"]')).toHaveAttribute('content', /\S/);
      await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
        'content',
        'summary_large_image',
      );
    }
    await page.goto('/storybook/iframe.html');
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex');
  } finally {
    await page.close();
  }
});

test('the opening stays within its script, stylesheet and priority font budgets', async ({
  page,
}) => {
  const resources = new Map<string, 'scripts' | 'styles'>();
  page.on('response', (response) => {
    const type = response.request().resourceType();
    if (type === 'script' || type === 'stylesheet')
      resources.set(response.url(), type === 'script' ? 'scripts' : 'styles');
  });
  await page.goto('/');
  await expect(page.getByRole('textbox', { name: 'Message the team' })).toBeVisible();
  const sizes = { scripts: 0, styles: 0, priorityFonts: 0 };
  for (const [url, type] of resources) {
    const asset = await page.request.get(url);
    expect(asset.ok(), url).toBe(true);
    sizes[type] += gzipSync(await asset.body()).length;
  }
  const fonts = await page
    .locator('link[rel=preload][as=font]')
    .evaluateAll((links) => links.map((link) => (link as HTMLLinkElement).href));
  for (const url of fonts) {
    const font = await page.request.get(url);
    expect(font.ok(), url).toBe(true);
    sizes.priorityFonts += (await font.body()).length;
  }
  for (const key of Object.keys(sizes) as Array<keyof typeof sizes>) {
    expect(sizes[key], key).toBeGreaterThan(0);
    expect(sizes[key], key).toBeLessThanOrEqual(openingBudget[key] * 1024);
  }
});

test('a missing output chunk leaves chat and the page usable', async ({ page }) => {
  await page.route('**/assets/Output-*.js', (route) => route.abort());
  await page.goto('/#build');
  await expect(page.getByRole('status').filter({ hasText: 'output panel' })).toBeVisible();
  await page.getByRole('textbox', { name: 'Message the team' }).fill('Keep my draft');
  await page.locator('header a.brand').click();
  await expect(page.getByRole('textbox', { name: 'Message the team' })).toHaveValue(
    'Keep my draft',
  );
});
