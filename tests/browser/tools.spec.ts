import { expect, test } from '@playwright/test';

test('the landing page links directly to its design system', async ({ page, request }) => {
  await page.goto('/');
  const footer = page.getByRole('contentinfo');
  await expect(footer.getByRole('link', { name: 'GitHub' })).toHaveAttribute(
    'href',
    'https://github.com/ngzenloong/luma-site',
  );
  await expect(footer).toContainText('Made by Zhenlong');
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
