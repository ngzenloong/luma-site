import { test, expect } from '@playwright/test';
import { agents } from '../../src/demo/gallery';

test('inspecting an agent opens the file named by its responsibility', async ({ page }) => {
  await page.goto('/#build');
  const app = page.locator('[data-layer=active] .guest-workspace');
  const ownership = {
    Engineering: 'Gallery.tsx',
    Design: 'motion.ts',
    Content: 'labels.ts',
    Security: 'render/webgl.ts',
    QA: 'gallery.test.ts',
  };
  for (const [role, file] of Object.entries(ownership)) {
    await app.getByRole('button', { name: 'Inspect ' + role, exact: true }).click();
    await expect(app.locator('.agent-detail p')).not.toBeEmpty();
    await app.locator('.agent-detail').getByRole('button', { name: file, exact: true }).click();
    await expect(app.getByRole('button', { name: file, exact: true, pressed: true })).toBeVisible();
    await expect(app.getByLabel('Diff for ' + file, { exact: true })).toBeVisible();
  }
});
test('writing during playback keeps the timeline and draft alive', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const stage = page.locator('[data-layer=active] .instance');
  const input = stage.locator('textarea');
  await input.fill('Can we add sound?');
  await input.press('Enter');
  await expect(stage.locator('.visitor')).toContainText('sound');
  await input.fill('Draft stays');
  await expect(stage.locator('[data-field=art]')).toBeVisible({ timeout: 12000 });
  await expect(stage).toHaveAttribute('data-playback', 'playing');
  await expect(input).toHaveValue('Draft stays');
  await expect(stage).toHaveAttribute('data-cycle', '1', { timeout: 18000 });
  await expect(input).toHaveValue('Draft stays');
  await expect(stage.locator('.visitor')).toHaveCount(1);
});
test('the demo roles draw distinct procedural light without image requests', async ({ page }) => {
  const bitmaps: string[] = [];
  page.on('request', (r) => {
    if (/(halo|prism|bloom|flare|flux|veil)\.webp/.test(r.url())) bitmaps.push(r.url());
  });
  await page.goto('/');
  const shapes = page.locator('.crew .bot-slot[data-rendered=true] canvas');
  await expect(shapes).toHaveCount(agents.length);
  const drawings = await shapes.evaluateAll((nodes) =>
    nodes.map((n) => (n as HTMLCanvasElement).toDataURL()),
  );
  expect(new Set(drawings).size).toBe(agents.length);
  expect(bitmaps).toEqual([]);
});
