import { expect, test } from '@playwright/test';

test('the shelf waits for the windows to reach the viewport and reveals them left to right', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/#review');
  await page.locator('.pin-spacer').waitFor();
  const shelf = page.getByRole('region', { name: 'Developer tools' });
  const heading = shelf.getByRole('heading', { name: 'Developer tools' });
  await heading.evaluate((el) => {
    const top = el.closest('#smooth-content')!.getBoundingClientRect().top;
    scrollTo(0, el.getBoundingClientRect().bottom - top - innerHeight);
  });
  await expect(heading).toBeInViewport();
  await expect(heading.locator('.reveal-source')).toHaveAttribute('data-ready', '');
  await expect(heading.locator('.reveal-source')).toHaveCSS('clip-path', 'none');
  const windows = shelf.locator('.tool-window');
  await expect(windows.first()).not.toBeInViewport();
  await expect(windows.first()).toHaveCSS('opacity', '0');

  await page.evaluate(() => scrollBy(0, innerHeight / 2));
  await page.waitForFunction(() => {
    const [left, middle, right] = Array.from(
      document.querySelectorAll('#more .tool-window'),
      (el) => Number(getComputedStyle(el).opacity),
    );
    return left > middle && middle > right;
  });
  await expect(windows.last()).toHaveCSS('opacity', '1');
});

test('the landing page links directly to its design system', async ({ page, request }) => {
  await page.goto('/');
  const footer = page.getByRole('contentinfo');
  await expect(footer.getByRole('link', { name: 'GitHub' })).toHaveAttribute(
    'href',
    'https://github.com/ngzenloong/luma-site',
  );
  await expect(footer).toContainText('Made by Zhenlong');
  await expect(footer.getByRole('link', { name: 'Zhenlong' })).toHaveAttribute(
    'href',
    'https://zhenlong.design/',
  );
  await expect(page.getByRole('heading', { name: 'Developer tools' })).toHaveCount(1);
  const design = page.getByRole('link', { name: 'Design system' });
  const top = page.getByRole('link', { name: 'Back to top' });
  await expect(design).toHaveCSS('text-decoration-line', 'underline');
  await expect(design.locator('svg')).toHaveCount(0);
  await expect(top).toHaveCSS('text-decoration-line', 'none');
  await expect(top.locator('svg')).toHaveAttribute('data-icon', 'up');
  await expect(top).toHaveAttribute('href', '#top');
  await top.scrollIntoViewIfNeeded();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
  await top.click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await expect(page.locator('.site-header .brand')).toBeFocused();
  await expect(design).toHaveAttribute('href', '/storybook/');
  expect((await request.get('/storybook/')).status()).toBe(200);
  expect((await request.get('/unknown-page/', { headers: { Accept: 'text/html' } })).status()).toBe(
    404,
  );
});
