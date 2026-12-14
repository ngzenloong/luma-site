import { test, expect } from '@playwright/test';

test('Plan keeps chat on the left and the explorer inside the editor', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/#plan');
  const app = page.locator('[data-route=plan] .guest-workspace');
  const files = app.getByRole('group', { name: 'Project files' });
  const doc = app.getByLabel('Diff for PLAN.md');
  const chat = app.getByRole('region', { name: 'Conversation' });
  await expect(files).toBeVisible();
  await expect(doc).toBeVisible();
  const tree = (await files.boundingBox())!;
  const editor = (await doc.boundingBox())!;
  const conversation = (await chat.boundingBox())!;
  expect(tree.x + tree.width).toBeCloseTo(editor.x, 0);
  const output = app.getByRole('region', { name: 'Workspace output' });
  const boundary = (await output.boundingBox())!;
  expect(conversation.x + conversation.width).toBeCloseTo(boundary.x, 0);
  expect(tree.x).toBeGreaterThanOrEqual(boundary.x);
  expect(editor.x + editor.width).toBeCloseTo(boundary.x + boundary.width, 0);
  await expect(app.locator('.plan-rows')).toHaveCount(0);
  await expect(chat.locator('[data-decision]')).toHaveCount(3);
  const folder = files.locator('summary');
  await folder.click();
  const renderer = files.getByRole('button', { name: 'render/webgl.ts' });
  await expect(renderer).toBeHidden();
  await folder.press('Enter');
  await renderer.click();
  await expect(app.getByLabel('Diff for render/webgl.ts')).toBeVisible();
  await expect(renderer).toHaveAttribute('aria-pressed', 'true');
  await chat.locator('[data-decision=engine]').click();
  await chat.getByRole('button', { name: 'SVG', exact: true }).click();
  await expect(doc).toContainText('Render with SVG');
  await expect(files.getByRole('button', { name: 'render/svg.ts' })).toBeVisible();
  for (const name of ['Preview', 'Tests', 'Terminal', 'PR', 'Code']) {
    await output.getByRole('button', { name, exact: true }).click();
    expect(await chat.boundingBox()).toEqual(conversation);
  }
});

test('compact file browsing returns focus and preserves the open file across resize', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#build');
  const app = page.locator('[data-route=build] .guest-workspace');
  await app.getByRole('button', { name: 'Code', exact: true }).click();
  const toggle = app.getByRole('button', { name: 'Files', exact: true });
  const files = app.getByRole('group', { name: 'Project files' });
  await toggle.click();
  await expect(files).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(toggle).toBeFocused();
  await toggle.click();
  await files.getByRole('button', { name: 'motion.ts' }).click();
  await expect(toggle).toBeFocused();
  await expect(app.getByLabel('Diff for motion.ts')).toBeVisible();
  await page.setViewportSize({ width: 960, height: 1000 });
  await expect(files.getByRole('button', { name: 'motion.ts' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(app.getByLabel('Diff for motion.ts')).toBeVisible();
  await app.getByRole('button', { name: 'Terminal', exact: true }).click();
  await expect(app.locator('.terminal-dock .code-table')).toBeVisible();
  await expect(files).toHaveCount(0);
});
