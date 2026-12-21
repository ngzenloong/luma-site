import { test, expect, type Page } from '@playwright/test';
async function open(page: Page, chapter: string) {
  await page.goto('/#' + chapter);
  const active = page.locator(
    '[data-route=' + chapter + '][data-layer=active] .demo-window:not([inert])',
  );
  await expect(active).toBeVisible();
  return active;
}
test('platform actions preserve the page and return to the original introduction', async ({
  page,
}) => {
  await page.goto('/');
  const heading = page.getByRole('heading', { level: 1 });
  const intro = await heading.innerText();
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click();
  await click('Download for Mac (preview)');
  await expect(page.locator('.platform-notice')).toHaveText(
    'Luma is a concept. Select Try luma to explore the demo.',
  );
  await expect(heading).toHaveText(intro);
  await click('Terminal');
  await page.evaluate(() =>
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (value: string) => {
          document.body.dataset.copied = value;
        },
      },
    }),
  );
  await click('Copy command');
  await expect(page.locator('body')).toHaveAttribute('data-copied', 'npm install -g @luma/cli');
  await expect(page.locator('.platform-notice')).toHaveText('Copied');
  for (const name of ['Try luma', 'GitHub']) {
    const trigger =
      name === 'GitHub'
        ? page.getByRole('button', { name, exact: true })
        : page.locator('header [data-header-action]');
    await trigger.click();
    const dialog = page.getByRole('dialog', {
      name: name === 'GitHub' ? 'Pull request demo' : 'Team chat demo',
    });
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('.guest-workspace')).toHaveAttribute(
      'data-project',
      name === 'GitHub' ? 'team' : 'desktop',
    );
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused();
    await expect(heading).toHaveText('npm install -g @luma/cli');
    await expect(page.locator('.showcase')).toHaveAttribute('data-intro', 'true');
  }
  await page.mouse.click(12, 120);
  await expect(heading).toHaveText(intro);
});

test('a clipboard result belongs to the latest attempt on the same platform visit', async ({
  page,
}) => {
  await page.goto('/');
  const writes = await page.evaluateHandle(() => {
    const requests: { resolve: () => void; reject: () => void }[] = [];
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: () => new Promise<void>((resolve, reject) => requests.push({ resolve, reject })),
      },
    });
    return requests;
  });
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click();
  const notice = page.locator('.platform-notice');
  await click('Terminal');
  await click('Copy command');
  await click('Terminal');
  await click('Terminal');
  await writes.evaluate(async (requests) => {
    requests[0].resolve();
    await new Promise(requestAnimationFrame);
  });
  await expect(notice).toHaveCount(0);
  await click('Copy command');
  await click('Copy command');
  await writes.evaluate((requests) => requests[2].resolve());
  await expect(notice).toHaveText('Copied');
  await writes.evaluate(async (requests) => {
    requests[1].reject();
    await new Promise(requestAnimationFrame);
  });
  await expect(notice).toHaveText('Copied');
  expect(await page.evaluate(() => getSelection()?.toString())).toBe('');
});

test('a new chapter starts with clean preview tools and the same gallery choice', async ({
  page,
}) => {
  const app = await open(page, 'build');
  await app.getByRole('button', { name: 'Next artwork' }).click();
  await expect(app.locator('.study-controls')).toContainText('Prism');
  for (const name of ['Toggle narrow preview', 'Select element']) {
    const control = app.getByRole('button', { name });
    await control.click();
    await expect(control).toHaveAttribute('aria-pressed', 'true');
  }
  await page.locator('header a[href="#refine"]').click();
  const next = page.locator('[data-route=refine]');
  await expect(next.locator('.study-controls')).toContainText('Prism');
  for (const name of ['Toggle narrow preview', 'Select element'])
    await expect(next.getByRole('button', { name })).toHaveAttribute('aria-pressed', 'false');
});
test('decisions drive the diff, renderer, selection, and expanded preview', async ({ page }) => {
  const app = await open(page, 'plan');
  for (const [index, value] of ['Prism', 'Refract', 'SVG'].entries()) {
    await app.getByRole('log').locator('[data-decision]').nth(index).click();
    await app.locator('.answers').getByRole('button', { name: value, exact: true }).click();
    await expect(app.locator('.code-table')).toContainText(value);
  }
  await app.getByRole('button', { name: 'Build the gallery' }).click();
  const surface = page.locator('.gallery-sheet .light-surface');
  await expect(surface.locator('svg')).toBeVisible();
  await expect(page.locator('.study-controls')).toContainText('Prism');
  await page.locator('header [href="#refine"]').click();
  await page.getByRole('button', { name: 'Select element' }).click();
  await page.getByRole('button', { name: 'Select Prism' }).click();
  const input = page.locator('textarea');
  await expect(input).toBeFocused();
  await input.fill('Make the colors closer');
  await input.press('Enter');
  await expect(page.locator('.visitor')).toContainText('I see your note on Prism');
  await page.getByRole('button', { name: 'Less separation' }).click();
  const preview = page.getByRole('button', { name: 'Open preview' });
  await preview.click();
  await expect(page.getByRole('button', { name: 'Close preview' })).toBeVisible();
  await expect(page.locator('.gallery-sheet svg').first()).toBeVisible();
  await expect(page.locator('.study-controls')).toContainText('Prism');
  await expect(page.locator('.study-intro')).toContainText('split the colors');
  await expect(page).toHaveURL(/#refine$/);
  await page.keyboard.press('Escape');
  await expect(preview).toBeFocused();
  await expect(page.getByRole('button', { name: 'Less separation' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});
test('the CLI keeps local commands and reports unknown input without execution', async ({
  page,
}) => {
  const stage = await open(page, 'demo');
  const input = stage.locator('[data-ui="terminal-prompt"] input');
  await input.fill('luma help');
  await input.press('Enter');
  await expect(stage.locator('.terminal-output')).toContainText('luma status');
  await input.fill('hello world');
  await input.press('Enter');
  await expect(stage.locator('.terminal-output')).toContainText('Unknown command');
  await page.locator('header [href="#build"]').click();
  await page.locator('[data-ui=view-switcher][data-variant=tabs]').getByText('Terminal').click();
  await expect(page.locator('.terminal-output')).toContainText('hello world');
});
test('header and delivery actions open the workspace and preserve Review', async ({ page }) => {
  await open(page, 'review');
  for (const selector of ['header [data-header-action]', '.delivery button:has-text("Try luma")']) {
    const trigger = page.locator(selector).first();
    await trigger.click();
    const dialog = page.getByRole('dialog', { name: 'Team chat demo' });
    await expect(dialog.getByRole('log', { name: 'Team conversation' })).toBeVisible();
    await expect(dialog.getByRole('textbox', { name: 'Message the team' })).toBeVisible();
    await expect(dialog.locator('input[type=email]')).toHaveCount(0);
    await dialog
      .getByRole('navigation', { name: 'Workspace chapters' })
      .getByRole('button', { name: 'Review' })
      .click();
    await expect(page.getByRole('dialog').getByRole('button', { name: 'Try luma' })).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(trigger).toBeFocused();
    await expect(page.getByRole('tab', { name: 'PR', exact: true })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(page.getByRole('button', { name: 'Approve changes' })).toBeAttached();
  }
});

test('Web starts chapters where work begins, GitHub opens the PR, and neither changes the page pause', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await open(page, 'demo');
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await button('Pause Team chat').click();
  await page.locator('header [data-header-action]').click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('button', { name: 'Pause Team chat' })).toBeVisible();
  await dialog
    .getByRole('navigation', { name: 'Workspace chapters' })
    .getByRole('button', { name: 'Plan' })
    .click();
  await expect(dialog.getByRole('log').getByText('Planning', { exact: true })).toBeVisible();
  await dialog
    .getByRole('navigation', { name: 'Workspace chapters' })
    .getByRole('button', { name: 'Build' })
    .click();
  await expect(dialog.getByRole('log').getByText('Reading PLAN.md', { exact: true })).toBeVisible();
  await button('Close demo').click();
  await expect(button('Play Team chat')).toBeVisible();
  await button('GitHub').click();
  await expect(dialog.getByRole('button', { name: 'Approve changes' })).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Replay Review' })).toBeVisible();
  await dialog
    .getByRole('navigation', { name: 'Workspace chapters' })
    .getByRole('button', { name: 'Plan' })
    .click();
  await expect(dialog.getByRole('button', { name: 'Pause Plan' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(button('Play Team chat')).toBeVisible();
});
