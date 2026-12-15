import { test, expect, type Page } from '@playwright/test';
import { choices, hints, rendererFile } from '../../src/demo/plan';
async function openStudy(page: Page, art: string, motion: keyof typeof hints, engine: string) {
  await page.goto('/#plan');
  const app = page.locator('[data-layer=active] .guest-workspace');
  for (const [index, value] of [art, motion, engine].entries()) {
    await app.getByRole('log').locator('[data-decision]').nth(index).click();
    await app.locator('.answers').getByRole('button', { name: value, exact: true }).click();
  }
  await app.getByRole('button', { name: 'Build the gallery' }).click();
  await app.getByRole('button', { name: 'Open preview' }).click();
  await expect(app.getByRole('button', { name: 'Close preview' })).toBeVisible();
  const surface = app.locator('.gallery-sheet .light-surface');
  await expect(surface).toHaveAttribute('data-ready', 'true');
  await expect(app.locator('.study-controls')).toContainText(art);
  await expect(app.locator('.study-intro')).toHaveText(hints[motion]);
  return surface;
}

// A chapter link keeps the current session, including its playhead and pause state.
// Give each combination a fresh page so earlier gestures cannot change the next result.
for (const engine of choices.engine) {
  for (const art of choices.art) {
    for (const motion of choices.motion) {
      test(engine + ' renders ' + art + ' with ' + motion, async ({ page }) => {
        const errors: string[] = [];
        page.on('pageerror', (e) => errors.push(e.message));
        await page.setViewportSize({ width: 1280, height: 820 });
        const surface = await openStudy(page, art, motion, engine);
        await expect(surface.locator('[data-renderer]')).toHaveAttribute('data-renderer', engine);
        await expect(surface.locator('img,image')).toHaveCount(0);
        if (engine === 'SVG') expect(await surface.locator('path').count()).toBeGreaterThan(0);
        await page.mouse.move(4, 4);
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        const build = page.locator('[data-route=build] .instance');
        await expect(build).toHaveAttribute('data-playback', 'playing');
        // Stop the scripted artwork change so only the pointer can change the drawing.
        await build.getByRole('button', { name: 'Pause Build' }).click();
        await expect(build).toHaveAttribute('data-playback', 'paused');
        await expect(build.locator('.study-controls')).toContainText(art);
        await expect(surface).toHaveAttribute('data-ready', 'true');
        await expect(surface.locator('[data-renderer]')).toHaveAttribute('data-renderer', engine);
        await expect(surface).toBeInViewport({ ratio: 1 });
        const { width, height } = await surface.evaluate((art) => ({
          width: art.clientWidth,
          height: art.clientHeight,
        }));
        const drawing = () =>
          surface
            .locator('canvas,svg')
            .evaluate((node) =>
              node instanceof HTMLCanvasElement ? node.toDataURL() : node.outerHTML,
            );
        const before = await drawing();
        await surface.hover({ position: { x: width * 0.2, y: height * 0.6 } });
        await surface.hover({ position: { x: width * 0.83, y: height * 0.4 } });
        await expect.poll(async () => (await drawing()) !== before).toBe(true);
        expect(errors).toEqual([]);
      });
    }
  }
}

test('WebGL fallback keeps its plan, visibly identifies the active renderer', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value: function (name: string, ...args: unknown[]) {
        return name === 'webgl2' ? null : Reflect.apply(original, this, [name, ...args]);
      },
    });
  });
  const surface = await openStudy(page, 'Flare', 'Pulse', 'WebGL');
  await expect(surface.locator('[data-renderer]')).toHaveAttribute('data-renderer', 'Canvas 2D');
  await expect(page.locator('.light-studies output')).toContainText('Using Canvas 2D');
});

test('the narrow embedded gallery exposes the artwork to touch', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#refine');
  const gallery = page.locator('[data-route=refine] .light-studies');
  const artwork = gallery.locator('.light-surface');
  await expect(artwork).toHaveAttribute('data-ready', 'true');
  await artwork.scrollIntoViewIfNeeded();
  await expect(gallery.getByRole('button', { name: 'About', exact: true })).toHaveCount(0);
  expect(
    await artwork.evaluate((surface) => {
      const { x, y, width, height } = surface.getBoundingClientRect();
      return surface.contains(document.elementFromPoint(x + width / 2, y + height / 2));
    }),
  ).toBe(true);
});
test('a manual tab stays open across a beat change and returns to playback after three seconds', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/#build');
  const stage = page.locator('[data-layer=active] .instance');
  await expect(stage).toHaveAttribute('data-playback', 'playing');
  await page.waitForFunction(() => {
    const clock = document.querySelector<HTMLElement>('[data-layer=active] .playhead');
    return Number(clock?.style.getPropertyValue('--played')) >= 0.105;
  });
  await expect(stage).toHaveAttribute('data-step', '0');
  await stage.locator('[data-ui=view-switcher][data-variant=tabs]').getByText('Preview').click();
  const selectedAt = Date.now();
  await expect(stage.locator('.study-art')).toBeVisible();
  await expect(stage).toHaveAttribute('data-step', '1');
  await expect(stage.locator('.output-body')).toHaveAttribute('data-panel', 'Preview');
  await expect(stage.locator('.output-body')).toHaveAttribute('data-panel', 'Code', {
    timeout: 4500,
  });
  expect(Date.now() - selectedAt).toBeGreaterThanOrEqual(2700);
  await expect(stage).toHaveAttribute('data-playback', 'playing');
  await stage.locator('[data-ui=view-switcher][data-variant=tabs]').getByText('Code').click();
  await expect(stage.locator('.code-files')).toContainText(rendererFile.WebGL);
});

for (const deviceScaleFactor of [1, 2, 3]) {
  test(
    'the procedural preview resizes at ' + deviceScaleFactor + 'x without fetching bitmap art',
    async ({ browser, baseURL }) => {
      const page = await browser.newPage({
        baseURL,
        deviceScaleFactor,
        reducedMotion: 'reduce',
        viewport: { width: 1440, height: 900 },
      });
      const files: string[] = [];
      page.on('request', (r) => {
        if (/art\/(halo|prism|flare|flux|bloom|veil)\.webp/.test(r.url())) files.push(r.url());
      });
      try {
        await page.goto('/#build');
        const art = page.locator('.gallery-sheet .light-surface');
        const measure = async () => {
          await expect
            .poll(() =>
              art.evaluate((host) => {
                const c = host.querySelector('canvas');
                if (!c) return false;
                return (
                  c.width === c.height &&
                  Math.abs(c.width - host.getBoundingClientRect().width * devicePixelRatio) < 1.01
                );
              }),
            )
            .toBe(true);
        };
        await measure();
        await page.setViewportSize({ width: 1920, height: 1080 });
        await measure();
        await page.getByRole('button', { name: 'Toggle narrow preview' }).click();
        await page.locator('.gallery-sheet').evaluate(async (el) => {
          await Promise.allSettled(el.getAnimations().map((animation) => animation.finished));
        });
        await measure();
        expect(files).toEqual([]);
      } finally {
        await page.close();
      }
    },
  );
}

test('autoplay keeps the keyboard user on the focused preview control', async ({ page }) => {
  await page.clock.install();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/#build');
  const output = page.getByRole('tablist', { name: 'Output views' });
  const preview = output.getByRole('tab', { name: 'Preview' });
  await preview.click();
  await page.keyboard.press('Tab');
  const next = page.getByRole('button', { name: 'Next artwork' });
  await next.press('Enter');
  await expect(next).toBeFocused();
  await page.clock.fastForward(3800);
  await expect(next).toBeFocused();
  await expect(preview).toHaveAttribute('aria-selected', 'true');
  await next.blur();
  await page.clock.fastForward(3800);
  await expect(preview).toHaveAttribute('aria-selected', 'false');
});

test('preview gestures renew the manual view, and a CLI draft survives automatic playback', async ({
  page,
}) => {
  await page.clock.install();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/#build');
  const app = page.locator('[data-layer=active] .instance');
  const output = app.locator('.output-body');
  await expect(app).toHaveAttribute('data-playback', 'playing');
  await app.locator('[data-ui=view-switcher][data-variant=tabs]').getByText('Preview').click();
  await expect(output).toHaveAttribute('data-panel', 'Preview');
  await page.clock.fastForward(1650);
  await app.getByRole('button', { name: 'Next artwork' }).click();
  await expect(app.locator('.study-controls')).toContainText('Prism');
  await page.clock.fastForward(1650);
  await expect(output).toHaveAttribute('data-panel', 'Preview');
  await page.clock.fastForward(1500);
  await expect(output).toHaveAttribute('data-panel', 'Code');
  await app.locator('[data-ui=view-switcher][data-variant=tabs]').getByText('Terminal').click();
  const input = app.getByRole('textbox', { name: 'CLI command' });
  await input.fill('luma status');
  const before = await app.getAttribute('data-step');
  await expect.poll(() => app.getAttribute('data-step'), { timeout: 6000 }).not.toEqual(before);
  await page.clock.fastForward(3200);
  await expect(input).toBeFocused();
  await expect(input).toHaveValue('luma status');
  await input.press('Enter');
  await expect(app.locator('.terminal-output')).toContainText('$ luma status');
  await input.blur();
  await expect(output).not.toHaveAttribute('data-panel', 'Terminal', { timeout: 6000 });
});
test('an expanded review preview stays in the same workspace and returns to the PR', async ({
  page,
}) => {
  await page.goto('/#review');
  const app = page.locator('[data-layer=active] .guest-workspace');
  await app.locator('.test-run').getByRole('button', { name: 'Open preview' }).click();
  await expect(app.locator('.study-controls')).toContainText('Halo');
  const art = app.locator('.light-surface');
  await expect(art).toHaveAttribute('data-ready', 'true');
  const topEdge = await art.evaluate((surface) => {
    const { x, y, width } = surface.getBoundingClientRect();
    return surface.contains(document.elementFromPoint(x + width / 2, y + 2));
  });
  expect(topEdge, 'The preview heading must leave the artwork interactive').toBe(true);
  await app.getByRole('button', { name: 'Next artwork' }).click();
  await expect(app.locator('.study-controls')).toContainText('Prism');
  await app.getByRole('button', { name: 'Close preview' }).click();
  await expect(app.getByRole('button', { name: 'Approve changes' })).toBeVisible();
  await expect(page).toHaveURL(/#review$/);
  expect(page.context().pages()).toHaveLength(1);
});

test('comparing the release preserves the visible rendering surface', async ({ page }) => {
  await page.goto('/#refine');
  const art = page.locator('.gallery-sheet .light-surface[data-ready=true] canvas');
  const surface = await art.elementHandle();
  const versions = page.getByRole('group', { name: 'Compare versions' });
  const initial = await art.boundingBox();
  for (const label of ['Before', 'After']) {
    const choice = versions.getByRole('button', { name: label, exact: true });
    await choice.click();
    await expect(choice).toHaveAttribute('aria-pressed', 'true');
    await expect(choice).toHaveCSS('border-radius', '0px');
    await expect(choice).toHaveCSS('box-shadow', 'none');
    expect(await choice.evaluate((node) => getComputedStyle(node, '::before').top)).toBe('0px');
    expect(await art.boundingBox()).toEqual(initial);
    expect(await surface!.evaluate((el) => el.isConnected)).toBe(true);
  }
});
