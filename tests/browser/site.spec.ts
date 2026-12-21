import { test, expect, type Page } from '@playwright/test';
import { createRequire } from 'node:module';
import { chapters, trackLength } from '../../src/demo/chapters';
import { chapterStop } from '../../src/landing/tour/stage';
import copy from '../../src/content/landing.json' with { type: 'json' };

const require = createRequire(import.meta.url);
const get = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: typeof name === 'string' }).first();

async function open(page: Page, hash = '') {
  await page.goto('/' + hash);
  await page.locator('.showcase[data-layout]').waitFor();
  await page.evaluate(() => document.fonts.ready);
}
test('only the focused tool plays and loops with the same window', async ({ page }) => {
  test.setTimeout(75000);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 1240, height: 810 });
  await open(page, '#more');
  const shelf = page.locator('#more');
  for (const [i, key] of ['search', 'history', 'mobile'].entries()) {
    await shelf.locator('.tool-frame').nth(i).hover();
    const demo = shelf.locator('.instance[data-scene=' + key + ']');
    await expect(demo).toHaveAttribute('data-playback', 'playing');
    await expect(shelf.locator('[data-playback=playing]')).toHaveCount(1);
    const element = await demo.locator('.app-window').elementHandle();
    const cycle = Number(await demo.getAttribute('data-cycle'));
    await expect(demo).toHaveAttribute('data-cycle', String(cycle + 1), { timeout: 22000 });
    await expect(demo).toHaveAttribute('data-playback', 'playing');
    expect(await element!.evaluate((el) => el.isConnected)).toBe(true);
    const still = shelf.locator('[data-expanded=false] .tool-window').first();
    await expect(still).toHaveCSS('filter', 'none');
    await expect(still).toHaveCSS('opacity', '1');
  }
});

async function checkAccessibility(page: Page) {
  await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
  const found = await page.evaluate(async () => {
    const { violations } = await (
      window as typeof window & { axe: typeof import('axe-core') }
    ).axe.run(document, {
      runOnly: {
        type: 'tag',
        values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'],
      },
    });
    return violations.map(({ id, nodes }) => [id, nodes.map((n) => n.target)]);
  });
  expect(found).toEqual([]);
}

test('the opening aligns to the frame, supports team input and exposes the project work', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page);
  if (process.env.CI) await page.screenshot({ path: test.info().outputPath('opening.png') });
  const frame = await page.locator('.stage-stack').boundingBox();
  const ui = await page.locator('[data-layer=active] .guest-workspace').boundingBox();
  const actions = (await page.locator('.platform-actions').boundingBox())!;
  const platforms = (await page.locator('.platforms').boundingBox())!;
  // The platform row follows the original two-row hero without moving its CTA.
  expect(frame!.y).toBeCloseTo(
    300 + platforms.y + platforms.height - actions.y - actions.height,
    0,
  );
  expect(ui!.width).toBeLessThanOrEqual(1200);
  const cli = await page.locator('.preview-terminal').boundingBox();
  expect(ui!.x + cli!.x + cli!.width).toBeCloseTo(1440, 0);
  expect(cli!.x).toBeLessThan(ui!.x + ui!.width);
  expect(cli!.y).toBeGreaterThan(ui!.y);
  expect(ui!.y + ui!.height).toBeLessThan(900);
  await expect(page.locator('.site-header .bot-slot, .closing .bot-slot')).toHaveCount(0);
  await expect(page.locator('.crew button')).toHaveCount(5);
  const field = page.getByRole('textbox', { name: 'Message the team' });
  await field.fill('Make this private');
  await page.getByRole('button', { name: 'Inspect Content' }).click();
  await expect(page.locator('.agent-detail')).toContainText('labels.ts');
  await expect(field).toHaveValue('Make this private');
  await checkAccessibility(page);
});

test('the guide accumulates four aligned chapters next to the same workspace', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page);
  const header = page.locator('.site-header');
  await expect(header).toHaveCSS('border-bottom-width', '0px');
  await expect(header).toHaveCSS('mix-blend-mode', 'normal');
  await expect(header.locator('nav a').last()).toHaveCSS(
    'color',
    await page.locator('.opening-lead').evaluate((node) => getComputedStyle(node).color),
  );
  await expect(header).toHaveCSS('position', 'fixed');
  for (const [index, chapter] of chapters.entries()) {
    await page.locator('header a[href="#' + chapter.link + '"]').click();
    await expect(page.locator('.showcase')).toHaveAttribute('data-chapter', String(index));
    if (index === 0) {
      await expect(page.locator('.showcase')).toHaveAttribute('data-intro', 'true');
      continue;
    }
    const stage = page.locator('[data-layer=active] .stage');
    const app = stage.locator('.app-window').first();
    const guide = page.locator('.guide-copy[data-current=true]');
    await expect(page.locator('.guide-copy[data-visible=true]')).toHaveCount(index);
    await expect(guide.getByRole('heading')).toHaveText(copy.features[chapter.key].heading);
    await expect(guide.locator('p')).toHaveText(copy.features[chapter.key].description);
    const trigger = guide.getByRole('button', { name: copy.features[chapter.key].heading });
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect(trigger).toHaveAttribute('aria-controls', 'guide-' + chapter.link);
    await expect(app).toHaveCSS('background-color', 'rgb(0, 0, 0)');
    await expect(app).toHaveCSS('border-top-left-radius', '10px');
    const frame = (await stage.boundingBox())!;
    const rail = (await guide.boundingBox())!;
    const title = (await guide.locator('h2').boundingBox())!;
    const caption = (await guide.locator('p').boundingBox())!;
    expect(rail.x + rail.width).toBeLessThan(frame.x);
    expect(caption.y - title.y - title.height).toBeLessThan(22);
    expect(caption.y + caption.height).toBeLessThanOrEqual(rail.y + rail.height + 1);
    if (index === 1) expect(title.y).toBeCloseTo(frame.y, 0);
    await expect(stage.locator('.window-bar').first()).toHaveCSS('border-bottom-width', '1px');
  }
  await expect(page.locator('#faq')).toHaveCount(0);
  await page.locator('.closing').scrollIntoViewIfNeeded();
  await checkAccessibility(page);
});

test('tap toggles between the discussion and its artifact on phones', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await page
    .getByRole('dialog', { name: 'Product chapters' })
    .getByRole('button', { name: 'Build', exact: true })
    .click();
  const app = page.locator('[data-route=build]');
  await app.getByRole('button', { name: 'Chat', exact: true }).click();
  await expect(app.locator('.chat-log')).toBeVisible();
  await app.getByRole('button', { name: 'Output', exact: true }).click();
  await app.getByRole('tab', { name: 'Code', exact: true }).click();
  await expect(app.locator('.code-table')).toContainText('Gallery');
});

test('Try luma opens one shared workspace and restores keyboard focus', async ({ page }) => {
  await open(page);
  const trigger = page.locator('header [data-header-action]');
  await trigger.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Team chat demo' });
  const input = dialog.getByRole('textbox', { name: 'Message the team' });
  await input.fill('Keep this draft');
  await expect(dialog.locator('input[type=email]')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await trigger.click();
  await expect(input).toHaveValue('Keep this draft');
  await input.press('Enter');
  await expect(dialog.locator('.visitor')).toContainText('Keep this draft');
  await expect(dialog.getByRole('button', { name: 'Try luma' })).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Close demo' }).click();
  await expect(trigger).toBeFocused();
  const reply = page.locator('.visitor').getByRole('button', { name: 'Try luma' });
  await reply.click();
  await expect(dialog.locator('.visitor')).toContainText('Keep this draft');
  await expect(page.getByRole('dialog')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(reply).toBeFocused();
});

test('input keeps playing and only the explicit control pauses', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await open(page, '#demo');
  const stage = page.locator('.instance[data-scene=desktop]');
  await expect(stage).toHaveAttribute('data-playback', 'playing');
  await stage.getByRole('textbox', { name: 'Message the team' }).focus();
  await expect(stage).toHaveAttribute('data-playback', 'playing');
  await get(page, 'Pause Team chat').click();
  await get(page, 'Play Team chat').click();
  await expect(stage).toHaveAttribute('data-playback', 'playing');
  await get(page, 'Pause Team chat').click();
  await expect(stage).toHaveAttribute('data-playback', 'paused');
});

test('Storybook serves the same content and component states', async ({ page }) => {
  await page.goto('/storybook/iframe.html?id=content--editor&viewMode=story');
  await expect(page.getByRole('textbox', { name: 'Headline, first line' })).toHaveValue(
    copy.hero.first,
  );
  await expect(page.getByRole('button', { name: 'Save locally' })).toHaveCount(0);
  await page.getByRole('textbox', { name: 'Headline, first line' }).fill('');
  await expect(get(page, 'Preview site')).toBeDisabled();
  await get(page, 'Revert').click();
  await get(page, 'Preview site').click();
  await expect(page.locator('.showcase h1')).toContainText(copy.hero.first);
});

test('direct chapter links land on the right part of the pinned scroll range', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  for (const [index, { link }] of chapters.entries()) {
    await page.goto('about:blank');
    await open(page, '#' + link);
    await expect(page.locator('.showcase')).toHaveAttribute('data-chapter', String(index));
    const panel = page.locator('.pin-spacer');
    await expect
      .poll(() =>
        panel.evaluate(
          (el, fraction) => {
            const span = el.getBoundingClientRect().height - innerHeight;
            const offset = -el.getBoundingClientRect().top;
            return Math.abs(offset - fraction * span);
          },
          chapterStop(index, trackLength),
        ),
      )
      .toBeLessThan(1.5);
  }
});

test('resizing between the page and pinned desktop keeps the plan in view', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await open(page, '#plan');
  const stage = page.locator('[data-route=plan][data-layer=active] .stage');
  await expect(page.locator('.showcase')).not.toHaveAttribute('data-transition');
  await stage.locator('[data-field=art]').getByRole('button', { name: 'Prism' }).click();
  const choice = stage.locator('.guest-workspace');
  for (const [width, height] of [
    [2560, 1440],
    [1280, 720],
    [1080, 780],
    [1079, 780],
    [820, 1050],
    [390, 844],
    [320, 1200],
    [540, 320],
    [844, 390],
    [1440, 540],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(choice).toHaveAttribute('data-choice', 'Prism');
    await expect
      .poll(() =>
        stage.evaluate((el) => {
          const frame = el.getBoundingClientRect();
          const ui = el.querySelector('.guest-workspace')!.getBoundingClientRect();
          const rail = document.querySelector('.tour-ruler')?.getBoundingClientRect();
          const field = (el.querySelector('.spatial-light canvas') ??
            document.querySelector('.spatial-light canvas'))!.getBoundingClientRect();
          const natural = innerWidth < 1080 || innerHeight < 600;
          const inPosition = natural
            ? !rail && frame.top < innerHeight && frame.bottom > 0
            : !!rail && Math.abs(frame.bottom - innerHeight) < 1;
          return (
            inPosition &&
            frame.left >= -1 &&
            frame.right <= innerWidth + 1 &&
            ui.top >= frame.top &&
            ui.bottom <= (rail?.top ?? frame.bottom) + 1 &&
            ui.width <= 1201 &&
            ui.height <= 881 &&
            Math.abs(field.width - innerWidth) < 1 &&
            document.documentElement.scrollWidth <= innerWidth
          );
        }),
      )
      .toBe(true);
  }
});

for (const [screen, path, selector] of [
  ['the opening', '/', '.deck-title h1'],
  ['Plan conversation', '/#plan', '[data-layer=active] .chat-log [data-decision]'],
  ['the embedded gallery', '/#build', '.gallery-sheet .light-surface[data-ready=true]'],
  [
    'the design system overview',
    '/storybook/iframe.html?id=overview--overview&viewMode=story',
    '.system-overview',
  ],
  [
    'the workbench diff',
    '/storybook/iframe.html?id=product-workbench--files&viewMode=story&globals=a11y.manual:!true',
    '.code-table',
  ],
]) {
  test(screen + ' passes automated accessibility checks', async ({ page }) => {
    await page.goto(path);
    await page.locator(selector).first().waitFor();
    await page.evaluate(() => document.fonts.ready);
    await checkAccessibility(page);
  });
}

test('the phone reading view has usable targets and distinct chapter landmarks', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#build');
  await page.getByRole('region', { name: 'Build workspace output' }).waitFor();
  await page.evaluate(() => document.fonts.ready);
  await checkAccessibility(page);
});
