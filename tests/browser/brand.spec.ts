import { test, expect } from '@playwright/test';
import { rhythm } from '../../src/demo/rhythm';
import copy from '../../src/content/landing.json' with { type: 'json' };

test('the static aurora loads in both orientations and follows chapter changes without WebGL', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value(this: HTMLCanvasElement, name: string, ...args: unknown[]) {
        return name === 'webgl2' ? null : Reflect.apply(original, this, [name, ...args]);
      },
    });
  });
  const wide = page.waitForResponse('**/art/aurora-wide.webp');
  await page.goto('/');
  expect((await wide).ok()).toBe(true);
  const sky = page.locator('.showcase .sky[data-renderer="poster"]');
  const hue = () => sky.evaluate((el) => getComputedStyle(el, '::after').filter);
  const opening = await hue();
  await page.getByRole('link', { name: 'Plan', exact: true }).click();
  await expect.poll(hue).not.toBe(opening);
  const portrait = page.waitForResponse('**/art/aurora-mobile.webp');
  await page.setViewportSize({ width: 390, height: 844 });
  expect((await portrait).ok()).toBe(true);
  await expect(page.locator('[data-route=plan] .guest-workspace')).toBeInViewport();
});

for (const { section, url, width, selector } of [
  { section: 'opening', url: '/', width: 1440, selector: '.deck-copy h1' },
  { section: 'tool title', url: '/#more', width: 390, selector: '#more h3' },
]) {
  test('late hydration leaves the readable ' + section + ' in place', async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    let loadScripts!: () => void;
    const ready = new Promise<void>((resolve) => {
      loadScripts = resolve;
    });
    await page.route('**/assets/*.js', async (route) => {
      await ready;
      await route.continue();
    });
    await page.goto(url, { waitUntil: 'commit' });
    const heading = page.locator(selector).first();
    const title = heading.locator('.reveal-source');
    try {
      await expect(heading).toBeInViewport();
      await expect(page).toHaveTitle(copy.meta.title);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute(
        'content',
        copy.meta.description,
      );
      await expect(title).toHaveCSS('animation-name', 'wait-for-entry');
      await expect(title).toHaveCSS('opacity', '1');
      await expect(page.locator('.pin-spacer')).toHaveCount(0);
    } finally {
      loadScripts();
    }
    await page.locator('.showcase[data-layout]').waitFor();
    await expect(heading).toBeInViewport();
    expect(await title.evaluate((node) => getComputedStyle(node).opacity)).toBe('1');
    expect(await title.evaluate((node) => node.getAnimations().length)).toBe(0);
    expect(await heading.locator('[data-moving]').count()).toBe(0);
    if (url === '/#more') {
      const note = page.locator('#more .tool-note p').first();
      expect(await note.evaluate((node) => getComputedStyle(node).opacity)).toBe('1');
    }
  });
}

test('the header period blinks and English text settles without layout shift', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const intro = page.locator('.showcase h1');
  await expect(intro).toHaveAccessibleName([copy.hero.first, copy.hero.second].join(' '));
  await page.locator('.pin-spacer').waitFor();
  await page.evaluate(() => document.fonts.ready);
  const cursor = page.locator('.site-header .brand-period');
  await expect(cursor).toHaveText('.');
  await expect(cursor).toHaveCSS('animation-name', 'luma-period');
  await expect(intro.locator('.type-caret')).toBeAttached();
  const glyphs = await intro.locator('.type-caret').textContent();
  expect(glyphs).toMatch(/^[A-Za-z ,.’]*$/);
  const first = await intro.boundingBox();
  await page.getByRole('textbox', { name: 'Message the team' }).focus();
  await expect(page.locator('.deck-copy [data-moving]')).toHaveCount(0);
  await expect(intro.locator('.reveal-source')).toHaveCSS('clip-path', 'none');
  expect(await intro.boundingBox()).toEqual(first);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(() => cursor.evaluate((n) => getComputedStyle(n).animationName)).toBe('none');
});

test('the motion specification follows the real chapter palette and timing', async ({ page }) => {
  await page.goto('/storybook/iframe.html?id=foundations-brand--rhythm&viewMode=story');
  await page.getByRole('button', { name: 'Build', exact: true }).click();
  await expect(page.locator('.identity-study h2')).toContainText(copy.features.cloud.heading);
  await expect(page.locator('.identity-aperture .field')).toHaveAttribute('data-ready', 'true');
  await expect(page.locator('.identity-values')).toContainText('Glacier');
  await expect(page.locator('.identity-values')).toContainText(rhythm.cloud.travel + ' ms');
  await expect(page.getByRole('link', { name: 'Open this chapter' })).toHaveAttribute(
    'href',
    /#build$/,
  );
  await page.getByRole('button', { name: 'Refine', exact: true }).click();
  await expect(page.locator('.identity-values')).toContainText(rhythm.tools.travel + ' ms');
  await page.getByRole('button', { name: 'Build', exact: true }).click();
  await expect(page.locator('.identity-values')).toContainText(rhythm.return.travel + ' ms');
});

test('the brand story fades the opening lead and lights chapter subtitles without scrambling them', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/storybook/iframe.html?id=foundations-brand--rhythm&viewMode=story');
  const sample = page.locator('.identity-copy');
  const lead = sample.locator('.lead');
  await expect(lead).toHaveText(copy.hero.description);
  await expect(lead).toHaveCSS('animation-name', 'intro-copy');
  await expect(lead).toHaveCSS('animation-duration', '0.42s');
  await expect(lead.locator('.type-caret')).toHaveCount(0);

  await page.getByRole('button', { name: 'Plan', exact: true }).click();
  const description = sample.locator('.guide-description');
  await expect(description).toHaveText(copy.features.plan.description);
  await expect(description).toHaveCSS('animation-duration', '1.15s');
  await expect(description.locator('.type-caret')).toHaveCount(0);
  const colors = await description.evaluate((node) => {
    const [animation] = node.getAnimations();
    const timing = animation.effect!.getTiming();
    animation.pause();
    animation.currentTime = (timing.delay ?? 0) + Number(timing.duration) / 2;
    return [node.firstElementChild!, node.lastElementChild!].map(
      (letter) => getComputedStyle(letter).color,
    );
  });
  expect(colors[0]).not.toEqual(colors[1]);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(description).toHaveCSS('animation-name', 'none');
  await expect(description).toBeVisible();
});

test('landing descriptions share color and weight on desktop and mobile', async ({ page }) => {
  await page.goto('/');
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.locator('.showcase')).toHaveAttribute(
      'data-layout',
      width === 1440 ? 'tour' : 'page',
    );
    await expect(page.locator('.deck-title .copy-emphasis')).toHaveCSS('font-weight', '500');
    const lines = page.locator('.deck-copy .lead p, .guide-copy p, .tool-note p');
    await expect(lines).toHaveCount(8);
    const colors = await lines.evaluateAll((nodes) =>
      nodes.map((node) => getComputedStyle(node).color),
    );
    expect(new Set(colors).size).toBe(1);
    const weights = await lines.evaluateAll((nodes) =>
      nodes.flatMap((node) =>
        [node, ...node.querySelectorAll('*')].map((el) => getComputedStyle(el).fontWeight),
      ),
    );
    expect([...new Set(weights)]).toEqual(['400']);
  }
});
