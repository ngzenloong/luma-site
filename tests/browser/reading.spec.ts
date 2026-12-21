import { test, expect } from '@playwright/test';
import { chapters } from '../../src/demo/chapters';
import copy from '../../src/content/landing.json' with { type: 'json' };

test.describe('Continuous reading on touchscreens', () => {
  test.use({ hasTouch: true });

  test('task rows keep the touch target when the queue uses the phone scale', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/#more');
    await page.getByRole('button', { name: 'Track agent tasks.' }).tap();
    const queue = page.locator('.instance[data-scene="mobile"]');
    await queue.getByRole('button', { name: 'Dashboard' }).tap();
    const task = queue.getByRole('button', { name: /Motion design/ });
    await expect(task).toBeVisible();
    const { height, minimum } = await task.evaluate((element) => ({
      height: element.getBoundingClientRect().height,
      minimum: parseFloat(getComputedStyle(element).getPropertyValue('--target-touch')),
    }));
    expect(height).toBeGreaterThanOrEqual(minimum);
    await task.tap();
    await expect(queue.getByRole('button', { name: 'All tasks' })).toBeVisible();
  });

  test('mobile light stays solid up to the frame and spills beyond both edges', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript(() => {
      const create = HTMLCanvasElement.prototype.getContext;
      Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
        value(this: HTMLCanvasElement, name: string, options?: WebGLContextAttributes) {
          if (name === 'webgl2' && this.matches('.field')) {
            options = { ...options, preserveDrawingBuffer: true };
          }
          return Reflect.apply(create, this, [name, options]);
        },
      });
    });
    await page.goto('/#plan');
    const sky = page.locator('[data-route=plan] .stage > .spatial-light');
    await expect(sky.locator('canvas')).toHaveAttribute('data-ready', 'true');
    const edges = await sky.evaluate((layer) => {
      const canvas = layer.querySelector('canvas')!;
      const gl = canvas.getContext('webgl2')!;
      const rect = canvas.getBoundingClientRect();
      const frame = layer.parentElement!.getBoundingClientRect();
      function alpha(y: number) {
        const row = new Uint8Array(canvas.width * 4);
        const offset = Math.floor(((rect.bottom - y) / rect.height) * canvas.height);
        gl.readPixels(0, offset, canvas.width, 1, gl.RGBA, gl.UNSIGNED_BYTE, row);
        return row.filter((_, i) => i % 4 === 3);
      }
      return [frame.top, frame.bottom].map((edge, i) => {
        const inset = i ? -4 : 4;
        return {
          inside: Math.min(...alpha(edge + inset)),
          outside: Math.max(...alpha(edge - inset)),
        };
      });
    });
    for (const edge of edges) {
      expect(edge.inside).toBe(255);
      expect(edge.outside).toBeLessThan(255);
    }
    expect(edges.some((edge) => edge.outside > 0)).toBe(true);

    // Jump far enough for the renderer to release its textures, then read the
    // returning frame synchronously, before an observer can schedule a redraw.
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    await expect(page.getByRole('group', { name: 'Team call' })).toBeInViewport();
    const stillLit = await sky.evaluate((layer) => {
      layer.parentElement!.scrollIntoView({ block: 'center' });
      const canvas = layer.querySelector('canvas')!;
      const gl = canvas.getContext('webgl2')!;
      const pixels = new Uint8Array(canvas.width * canvas.height * 4);
      gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      return pixels.some((channel, i) => i % 4 !== 3 && channel > 0);
    });
    expect(stillLit).toBe(true);
  });

  test('the reading line follows height changes without moving the page', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 820 });
    await page.goto('/');
    const plan = page.locator('[data-route=plan]');
    await plan.evaluate((el) => scrollBy(0, el.getBoundingClientRect().top - 290));
    const root = page.locator('.showcase');
    await expect(root).toHaveAttribute('data-chapter', '1');
    const y = await page.evaluate(() => scrollY);
    await page.setViewportSize({ width: 390, height: 520 });
    await expect(root).toHaveAttribute('data-chapter', '0');
    expect(await page.evaluate(() => scrollY)).toBe(y);
    await page.setViewportSize({ width: 390, height: 820 });
    await expect(root).toHaveAttribute('data-chapter', '1');
  });

  test('expanded touch areas stay clear of the message field', async ({ page }) => {
    for (const [width, height] of [
      [320, 700],
      [390, 844],
      [820, 1080],
      [844, 390],
    ]) {
      await page.setViewportSize({ width, height });
      await page.goto('/');
      const composer = page.locator('[data-route=demo] [data-ui=message]');
      await expect(composer).toBeVisible();
      const bounds = await composer.evaluate((form) => {
        const input = form.querySelector('textarea')!.getBoundingClientRect();
        const send = form.querySelector('[aria-label="Send message"]')!;
        const box = send.getBoundingClientRect();
        const hit = getComputedStyle(send, '::before');
        const selects = Array.from(form.querySelectorAll('select'), (select) =>
          select.getBoundingClientRect(),
        );
        return {
          height: parseFloat(hit.height),
          gap:
            Math.min(box.top + parseFloat(hit.top), ...selects.map((rect) => rect.top)) -
            input.bottom,
          lowerGap: form.getBoundingClientRect().bottom - box.bottom + parseFloat(hit.bottom),
        };
      });
      expect(bounds.height).toBe(44);
      expect(bounds.gap).toBeGreaterThanOrEqual(0);
      expect(bounds.lowerGap).toBeGreaterThanOrEqual(0);
    }
  });

  test('the output summary opens its thread and leaves plan choices separate', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/#build');
    const app = page.locator('[data-route=build] .guest-workspace');
    await app.locator('[data-ui=compact-line]').tap();
    await expect(app.locator('.chat-log')).toBeVisible();
    await expect(app.locator('.answers')).toHaveCount(0);
    await app.getByRole('button', { name: 'Output', exact: true }).tap();
    await expect(app.locator('[data-ui=view-switcher][data-variant=tabs]')).toBeVisible();
  });

  for (const [width, height] of [
    [390, 844],
    [820, 1180],
    [1035, 1230],
    [1366, 1024],
  ]) {
    test('all five chapters stay in the document at ' + width + 'px', async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto('/');
      const root = page.locator('.showcase[data-layout=page]');
      await expect(root).toBeVisible();
      await expect(page.locator('.pin-spacer, .tour-ruler, .deck-slide[inert]')).toHaveCount(0);
      await expect(root.locator('.deck-slide .demo-window')).toHaveCount(5);
      await page.evaluate(() => document.fonts.ready);
      const edges = async (selector: string) =>
        root.locator(selector).evaluate((node) => {
          const { left, right } = node.getBoundingClientRect();
          return [Math.round(left), Math.round(right)];
        });
      const opening = await edges('.deck-copy');
      const workspace = await edges('[data-route=demo] .guest-workspace');
      expect(await edges('[data-route=demo] .preview-terminal')).toEqual(workspace);
      if (process.env.CI && width < 1080)
        await page.screenshot({ path: test.info().outputPath('reading-' + width + '.png') });
      const boxes = await root.locator('.deck-slide').evaluateAll((sections) =>
        sections.map((section) => {
          const { top, bottom } = section.getBoundingClientRect();
          return { top, bottom };
        }),
      );
      const chat = root.locator('.crew');
      const top = (await chat.boundingBox())!.y;
      await page.evaluate(() => scrollBy(0, 150));
      expect((await chat.boundingBox())!.y).toBeCloseTo(top - 150, 0);
      for (const [i, { link }] of chapters.entries()) {
        if (i) expect(boxes[i].top - boxes[i - 1].bottom).toBeGreaterThan(50);
        const section = root.locator('[data-route=' + link + ']');
        await section.evaluate((el) => el.scrollIntoView());
        await expect(root).toHaveAttribute('data-chapter', String(i));
        await expect(root).not.toHaveAttribute('data-transition');
        await expect(section.locator('.spatial-light canvas')).toHaveAttribute(
          'data-ready',
          'true',
        );
        if (i) await expect(section.locator('.guide-copy')).toBeInViewport();
        await expect(section.locator('.app-window').first()).toBeInViewport();
        if (i) {
          expect(await edges('[data-route=' + link + '] .guide-copy')).toEqual(opening);
          expect(await edges('[data-route=' + link + '] .guest-workspace')).toEqual(workspace);
        }
      }
      await expect(root.locator('.guest-workspace:visible')).toHaveCount(5);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    });
  }

  test('a deep link, rotating the device and a build keep the gallery choices together', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 820, height: 1180 });
    await page.goto('/#plan');
    const plan = page.locator('[data-route=plan]');
    await expect(plan.getByRole('heading', { name: copy.features.plan.heading })).toBeInViewport();
    await plan.getByRole('log').locator('[data-decision]').first().tap();
    await plan.locator('[data-field=art]').getByRole('button', { name: 'Prism' }).tap();
    await page.setViewportSize({ width: 1180, height: 820 });
    await expect(plan.locator('.guest-workspace')).toHaveAttribute('data-choice', 'Prism');
    await plan.getByRole('button', { name: 'Build the gallery' }).tap();
    await expect(page).toHaveURL(/#build$/);
    const output = page.locator('[data-route=build] .study-controls');
    await expect(output).toContainText('Prism');
    await expect(output).toBeInViewport();
    await page.goBack();
    await expect(plan.locator('.guest-workspace')).toHaveAttribute('data-choice', 'Prism');
  });
});

test('the primary action stays below the lead on desktop, tablet and mobile', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const platforms = page.getByRole('group', { name: 'Choose a platform' });
  const terminal = platforms.getByRole('button', { name: 'Terminal' });
  const action = page.locator('.platform-option').getByRole('button');
  for (const width of [1440, 820, 721, 600, 390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await expect(page.locator('.showcase')).toHaveAttribute(
      'data-layout',
      width >= 1080 ? 'tour' : 'page',
    );
    const initial = (await platforms.boundingBox())!;
    for (const name of ['Download for Mac', 'Copy command']) {
      if (name === 'Copy command') await terminal.click();
      await expect(action).toHaveText(name);
      const box = (await action.boundingBox())!;
      const lead = (await page.locator('.opening-lead').boundingBox())!;
      const logo = (await page.locator('.brand-reel').boundingBox())!;
      expect(box.y).toBeGreaterThanOrEqual(lead.y + lead.height);
      expect(box.x).toBeCloseTo(lead.x, 1);
      const docs = page.getByRole('link', { name: 'Read docs' });
      await expect(docs).toHaveAttribute('href', '/storybook/?path=/story/overview--overview');
      const secondary = (await docs.boundingBox())!;
      expect(secondary.y).toBeCloseTo(box.y, 1);
      expect(secondary.width).toBeCloseTo(box.width, 1);
      expect(secondary.height).toBeCloseTo(box.height, 1);
      expect(secondary.x).toBeGreaterThan(box.x + box.width);
      expect(secondary.x + secondary.width).toBeLessThanOrEqual(width - lead.x);
      expect(logo.y).toBeGreaterThanOrEqual(box.y + box.height);
      expect(initial.y).toBeGreaterThan(box.y + box.height);
      const row = (await platforms.boundingBox())!;
      expect(row.y).toBeCloseTo(initial.y, 0);
      expect(row.x).toBeCloseTo(initial.x, 0);
    }
    await page.keyboard.press('Escape');
    await expect(terminal).toHaveAttribute('aria-pressed', 'false');
  }
});

test('leaving a phone chapter pauses playback without hiding the conversation on return', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/#plan');
  const plan = page.locator('[data-route=plan] .instance');
  await expect(plan).toHaveAttribute('data-playback', 'playing');
  const header = plan.locator('.discussion-header');
  await expect(header).toHaveCSS('opacity', '1');
  await page.locator('[data-route=build]').evaluate((el) => el.scrollIntoView({ block: 'start' }));
  await expect(plan).toHaveAttribute('data-playback', 'paused');
  await expect(plan).not.toBeInViewport();
  await header.evaluate(async (el) => {
    await Promise.allSettled(el.getAnimations().map((a) => a.finished));
  });
  expect(await header.evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
  await plan.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await expect(plan).toHaveAttribute('data-playback', 'playing');
  expect(await header.evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
});

test('browser history restores the tool shelf after skipping the tour on a phone', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#review');
  const review = page.getByRole('heading', { name: copy.features.team.heading });
  await expect(review).toBeInViewport();
  const skip = page.getByRole('link', { name: 'Skip the tour' });
  await skip.focus();
  await page.keyboard.press('Enter');
  const tools = page.getByRole('heading', { name: 'Developer tools' });
  await expect(tools).toBeInViewport();
  await page.goBack();
  await expect(review).toBeInViewport();
  await page.goForward();
  await expect(page).toHaveURL(/#more$/);
  await expect(tools).toBeInViewport();
});

test('the call stays at the document edge when the reading layout changes', async ({ page }) => {
  await page.goto('/#team-call');
  const call = page.getByRole('group', { name: 'Team call' });
  await expect(call).toBeInViewport();
  for (const [width, height] of [
    [1440, 920],
    [1440, 710],
    [820, 1180],
    [390, 844],
    [320, 660],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(page.locator('.showcase')).toHaveAttribute(
      'data-layout',
      width >= 1080 ? 'tour' : 'page',
    );
    await expect
      .poll(() => call.evaluate((el) => Math.abs(el.getBoundingClientRect().bottom - innerHeight)))
      .toBeLessThan(2);
  }
});

test('resizing across the tour boundary keeps the tool shelf at its reading position', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/#more');
  const more = page.locator('#more');
  // The static shell can reach #more before the desktop tour owns the scroll position.
  await expect(page.locator('.showcase')).toHaveAttribute('data-layout', 'tour');
  await expect(more.locator('[data-ui=spotlight-open]')).toBeInViewport();
  await page.evaluate(() => document.fonts.ready);
  const top = (await more.boundingBox())!.y;
  for (const [width, height] of [
    [820, 1180],
    [1180, 820],
    [390, 844],
    [844, 390],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(page.locator('.showcase')).toHaveAttribute(
      'data-layout',
      width < 1080 || height < 600 ? 'page' : 'tour',
    );
    await expect.poll(async () => Math.abs((await more.boundingBox())!.y - top)).toBeLessThan(3);
  }
});

test('opening and closing the chapter menu keeps a scrolled page in place', async ({
  playwright,
  baseURL,
}) => {
  // Headless Chrome hides scrollbars by default, masking changes in viewport units.
  const browser = await playwright.chromium.launch({
    channel: 'chrome',
    ignoreDefaultArgs: ['--hide-scrollbars'],
  });
  try {
    const page = await browser.newPage({
      baseURL,
      hasTouch: true,
      viewport: { width: 490, height: 985 },
    });
    await page.goto('/#build');
    const app = page.locator('[data-route=build] .guest-workspace');
    await expect(app).toBeInViewport();
    await page.evaluate(() => document.fonts.ready);
    const position = () =>
      page.evaluate(() => ({
        scroll: scrollY,
        boxes: Array.from(
          document.querySelectorAll(
            '.site-header .brand, [data-route=build] :is(.guide-copy, .guest-workspace)',
          ),
          (node) => node.getBoundingClientRect().toJSON(),
        ),
      }));
    const before = await position();
    const menu = page.getByRole('dialog', { name: 'Product chapters' });
    await page.getByRole('button', { name: 'Menu', exact: true }).tap();
    await expect(menu).toBeVisible();
    expect(await position()).toEqual(before);
    await page.keyboard.press('Escape');
    await expect(menu).toHaveCount(0);
    expect(await position()).toEqual(before);
  } finally {
    await browser.close();
  }
});

test('compact menu opens the Luma workspace, restores focus and follows chapter selection', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const menu = page.getByRole('button', { name: 'Menu', exact: true });
  const popup = page.getByRole('dialog', { name: 'Product chapters' });
  await expect(page.locator('header [data-header-action]')).toBeHidden();
  await menu.click();
  await popup.getByRole('button', { name: 'Try luma' }).click();
  const workspace = page.getByRole('dialog', { name: 'Team chat demo' });
  await expect(workspace.getByRole('textbox', { name: 'Message the team' })).toBeVisible();
  await expect(workspace.locator('input[type=email]')).toHaveCount(0);
  await expect(popup).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  await menu.click();
  await popup.getByRole('button', { name: 'Refine' }).click();
  await expect(page).toHaveURL(/#refine$/);
  await expect(page.locator('[data-route=refine] .guide-copy')).toBeInViewport();
  await menu.click();
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(popup).toHaveCount(0);
  await expect(page.locator('header nav')).toBeVisible();
});

test('the selected mode updates its symbol with equal optical gaps and matching CLI edges', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const demo = page.locator('[data-route=demo]');
  const box = await demo.locator('.guest-workspace').boundingBox();
  const cli = await demo.locator('.preview-terminal').boundingBox();
  expect(cli!.x).toBeCloseTo(box!.x, 1);
  expect(cli!.width).toBeCloseTo(box!.width, 1);
  const symbols = new Set();
  for (const mode of ['Agent', 'Plan', 'Ask', 'Debug']) {
    await demo.getByRole('combobox', { name: 'Mode', exact: true }).selectOption(mode);
    const option = demo.locator('.composer-option').first();
    await expect(option.locator('span')).toHaveText(mode);
    symbols.add(await option.locator('path').first().getAttribute('d'));
    const gaps = await option.evaluate((node) => {
      const [icon, label, caret] = Array.from(node.children, (el) => el.getBoundingClientRect());
      return [label.left - icon.right, caret.left - label.right];
    });
    expect(gaps).toEqual([6, 6]);
  }
  expect(symbols.size).toBe(4);
});

test('short viewports can scroll the workspace to both the composer and close button', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 225 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Try luma' }).click();
  const dialog = page.getByRole('dialog', { name: 'Team chat demo' });
  const input = dialog.getByRole('textbox', { name: 'Message the team' });
  await input.click();
  await expect(input).toBeInViewport();
  await input.fill('Keep this visible');
  await expect(dialog.getByRole('log')).toBeVisible();
  await dialog.getByRole('button', { name: 'Close demo' }).click();
  await expect(page.getByRole('button', { name: 'Menu', exact: true })).toBeFocused();
});
