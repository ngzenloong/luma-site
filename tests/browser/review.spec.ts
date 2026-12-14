import { test, expect } from '@playwright/test';
test('review samples the local surface, records a result and invalidates it on edit', async ({
  page,
}) => {
  await page.goto('/#review');
  const stage = page.locator('[data-layer=active]');
  const approve = stage.getByRole('button', { name: 'Approve changes' });
  await expect(approve).toBeEnabled({ timeout: 10000 });
  await approve.click();
  await expect(stage.getByRole('button', { name: 'Approved' })).toBeDisabled();
  await page.locator('header [href="#plan"]').click();
  await stage.getByRole('log').locator('[data-decision]').first().click();
  await stage.getByRole('button', { name: 'Prism', exact: true }).click();
  await page.locator('header [href="#review"]').click();
  await expect(approve).toBeDisabled();
  await expect(stage.locator('.test-run')).toContainText('Prism');
});
test('baseline and fix share a scale, history and retries are keyboard accessible', async ({
  page,
}) => {
  await page.goto('/#review');
  const app = page.locator('[data-layer=active]');
  await app.getByRole('button', { name: 'Tests', exact: true }).press('Enter');
  const charts = app.locator('.draw-graph');
  await expect(charts).toHaveCount(2, { timeout: 10000 });
  const counts = await charts.evaluateAll((nodes) =>
    nodes.map((n) => Array.from(n.querySelectorAll('i'), (el) => parseFloat(el.style.height))),
  );
  expect(counts[0].length).toBeGreaterThan(8);
  expect(counts[1].length).toBe(counts[0].length);
  expect(counts[0].some((value, i) => value > counts[1][i])).toBeTruthy();
  await app.getByRole('button', { name: 'Run history' }).press('Enter');
  await expect(charts).toHaveCount(1);
  await expect(app.locator('[data-result=fail]')).toHaveCount(1);
  await app.getByRole('button', { name: 'Run checks' }).click();
  await expect(app.locator('.test-meta')).toContainText('Idle and wake passed', { timeout: 10000 });
});
test('narrow touch review exposes each check', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#review');
  const stage = page.locator('[data-route=review]');
  await stage.getByRole('button', { name: 'Tests', exact: true }).click();
  await expect(stage.locator('.test-list li')).toHaveCount(5);
  for (const item of await stage.locator('.test-list summary').all()) {
    await item.press('Enter');
    await expect(item.locator('..')).toHaveAttribute('open', '');
    const alignment = await item.evaluate((summary) => {
      const row = summary.closest('li')!;
      const glyph = row.querySelector(':scope > svg')!.getBoundingClientRect();
      const status = row.querySelector('[data-result]')!.getBoundingClientRect();
      const headline = summary.getBoundingClientRect();
      return [
        Math.abs((glyph.top + glyph.bottom - headline.top - headline.bottom) / 2),
        Math.abs(status.top - headline.top),
      ];
    });
    expect(Math.max(...alignment)).toBeLessThan(1);
  }
});

test('review labels a renderer fallback and blocks approval', async ({ page }) => {
  await page.addInitScript(() => {
    const create = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value: function (name: string, ...args: unknown[]) {
        return name === 'webgl2' ? null : Reflect.apply(create, this, [name, ...args]);
      },
    });
  });
  await page.goto('/#review');
  const stage = page.locator('[data-layer=active]');
  await expect(stage.locator('.test-meta')).toContainText('Fallback renderer', { timeout: 10000 });
  await expect(stage.locator('[data-result=fallback]')).toHaveCount(1);
  await expect(stage.getByRole('button', { name: 'Approve changes' })).toBeDisabled();
});

test('a failed draw sample can be retried without leaving Review', async ({ page }) => {
  await page.addInitScript(() => {
    const context = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      configurable: true,
      value: function (name: string, ...args: unknown[]) {
        if (name === '2d' && this.width === 128) return null;
        return Reflect.apply(context, this, [name, ...args]);
      },
    });
    window.addEventListener(
      'restore-renderer',
      () => Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', { value: context }),
      { once: true },
    );
  });
  await page.goto('/#review');
  const approve = page.getByRole('button', { name: 'Approve changes' });
  await expect(page.getByText('Renderer unavailable', { exact: true })).toBeVisible();
  await expect(approve).toBeDisabled();
  await page.evaluate(() => window.dispatchEvent(new Event('restore-renderer')));
  await page.getByRole('button', { name: 'Run checks' }).click();
  await expect(approve).toBeEnabled({ timeout: 10000 });
});
