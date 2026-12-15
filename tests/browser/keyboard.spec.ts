import { expect, test, type Page } from '@playwright/test';

async function open(page: Page, hash = '') {
  await page.goto('/' + hash);
  await page.locator('.showcase[data-layout]').waitFor();
  await page.evaluate(() => document.fonts.ready);
}

async function expectVisibleFocus(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(() => {
        const focused = document.activeElement;
        if (!focused || focused === document.body) return false;
        const rect = focused.getBoundingClientRect();
        return rect.height > 0 && rect.top >= 0 && rect.bottom <= innerHeight;
      }),
    )
    .toBeTruthy();
}

test('the first Tab bypasses the tour and reaches the tools by keyboard', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await open(page);
  const skip = page.getByRole('link', { name: 'Skip the tour' });
  await page.keyboard.press('Tab');
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press('Enter');
  const tools = page.getByRole('region', { name: 'Developer tools' });
  await expect(tools).toBeFocused();
  await expect(tools).toBeInViewport();
  await page.keyboard.press('Tab');
  await expect(tools.getByRole('button', { name: 'Jump to the source.' })).toBeFocused();
  await expectVisibleFocus(page);
});

test('Tab follows focus beyond the pinned tour with motion enabled', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await open(page);
  await page.locator('[data-layer=active] [data-ui=message] textarea').focus();
  const terminal = page.getByRole('complementary', { name: 'luma CLI' });
  for (const step of [
    page.getByLabel('Mode', { exact: true }),
    page.getByLabel('Model profile (demo)'),
    terminal.getByRole('button', { name: 'Show CLI commands' }),
    terminal.locator('.terminal-output'),
    terminal.getByRole('textbox', { name: 'CLI command' }),
    terminal.getByRole('button', { name: 'Run CLI command' }),
    page.getByRole('button', { name: 'Jump to the source.' }),
  ]) {
    await page.keyboard.press('Tab');
    await expect(step).toBeFocused();
    await expectVisibleFocus(page);
  }
  await page.keyboard.press('Tab');
  const search = page.locator('.instance[data-scene="search"]');
  await expect(search.locator('.window-bar button')).toBeFocused();
  await expectVisibleFocus(page);
  await page.keyboard.press('Tab');
  await expect(search.locator('[data-ui="spotlight-open"]')).toBeFocused();
  await expectVisibleFocus(page);
  await page.keyboard.press('Shift+Tab');
  await expect(search.locator('.window-bar button')).toBeFocused();
  await expectVisibleFocus(page);
});

test('search filters filenames and keeps a keyboard return path', async ({ page }) => {
  await open(page, '#more');
  const search = page.locator('.instance[data-scene="search"]');
  const input = search.getByRole('textbox', { name: 'Search files' });
  const trigger = search.locator('[data-ui="spotlight-open"]');
  await expect
    .poll(() => search.evaluate((el) => el.getBoundingClientRect().top))
    .toBeLessThan(600);
  await page.keyboard.press('Control+k');
  await expect(input).toBeFocused();
  await input.fill('openSearch');
  await expect(search.getByRole('status')).toContainText('No files match');
  await input.fill(' GaLLery.tsx ');
  await input.press('Enter');
  const title = search.getByRole('heading', { name: 'Gallery.tsx' });
  await expect(title).toBeFocused();
  await search.getByRole('button', { name: 'Back to search' }).click();
  await expect(input).toBeFocused();
  await expect(input).toHaveValue(' GaLLery.tsx ');
  await input.press('Enter');
  await expect(title).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await trigger.press('Enter');
  await expect(input).toBeFocused();
  await expect(input).toHaveValue('');
  await input.press('Escape');
  await expect(trigger).toBeFocused();
});

test('checkpoint restoration and mobile tasks keep focus in the active view', async ({ page }) => {
  await open(page, '#more');
  await page.getByRole('button', { name: 'Rethink one decision.' }).press('Enter');
  const history = page.locator('.instance[data-scene="history"]');
  const checkpoint = history.getByRole('button', { name: 'Try Prism' });
  await checkpoint.click();
  await history.getByRole('button', { name: 'Restore this version' }).press('Enter');
  await expect(checkpoint).toHaveAttribute('aria-current', 'true');
  await expect(checkpoint).toBeFocused();
  await page.getByRole('button', { name: 'Check in on the go.' }).press('Enter');
  const mobile = page.locator('.instance[data-scene="mobile"]');
  const task = mobile.getByRole('button', { name: /Motion design/ });
  await task.press('Enter');
  const queue = mobile.getByRole('button', { name: 'All tasks' });
  await expect(queue).toBeFocused();
  await expect(mobile).toContainText('motion.ts');
  await queue.press('Enter');
  await expect(task).toBeFocused();
});

test('keyboard users can submit changes on a narrow screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, '#refine');
  const app = page.locator('[data-layer=active] .guest-workspace');
  await app.getByRole('button', { name: 'Select element' }).press('Enter');
  await app.getByRole('button', { name: 'Select Halo' }).press('Enter');
  const field = app.getByRole('textbox', { name: 'Message the team' });
  await expect(field).toBeFocused();
  await field.fill('Soften the release');
  await field.press('Enter');
  await expect(app.locator('.visitor')).toContainText('I see your note on Halo');
});
