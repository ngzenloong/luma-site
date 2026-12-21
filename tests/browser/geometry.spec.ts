import { expect, test } from '@playwright/test';

test.use({ reducedMotion: 'no-preference', viewport: { width: 1440, height: 900 } });

test('the menu follows the crop while the team rail keeps its own geometry', async ({ page }) => {
  await page.goto('/');
  await page.locator('.pin-spacer').waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.locator('[data-route=demo] [data-ui=message] textarea').focus();
  const nav = page.locator('header nav a').first();
  const heading = (await page.locator('h1').boundingBox())!;
  const lead = (await page.locator('.lead').boundingBox())!;
  const row = (await page.locator('.platform-actions').boundingBox())!;
  expect(Math.abs((await nav.boundingBox())!.x - heading.x)).toBeLessThan(1);
  const gap = lead.y - heading.y - heading.height;
  expect(gap).toBeGreaterThan(0);
  expect(Math.abs(row.y - lead.y - lead.height - 2 * gap)).toBeLessThan(0.1);
  const frames = await page.evaluate(async () => {
    function sample() {
      const rect = (s: string) =>
        document.querySelector('[data-route=demo] ' + s)!.getBoundingClientRect();
      const app = rect('.guest-workspace');
      const icon = rect('.crew .bot-slot');
      return [
        app.width,
        rect('.crew').width,
        icon.x - app.x,
        icon.width,
        rect('.discussion-header').x - app.x,
      ];
    }
    const values = [sample()];
    document.querySelector<HTMLAnchorElement>('header a[href="#plan"]')!.click();
    const end = performance.now() + 1800;
    while (performance.now() < end) {
      await new Promise(requestAnimationFrame);
      if (!document.querySelector('[data-route=demo] .crew')) break;
      const frame = sample();
      if (frame[0] && frame[1]) values.push(frame);
    }
    return values;
  });
  const range = (i: number) => {
    const values = frames.map((row) => row[i]);
    return Math.max(...values) - Math.min(...values);
  };
  expect(range(0)).toBeGreaterThan(40);
  for (const index of [1, 2, 3, 4]) expect(range(index)).toBeLessThan(0.1);
  await expect
    .poll(async () =>
      Math.abs(
        (await nav.boundingBox())!.x - (await page.locator('.tour-aperture').boundingBox())!.x,
      ),
    )
    .toBeLessThan(1);
});

test('the active headline remains painted through interrupted platform changes', async ({
  page,
}) => {
  await page.goto('/');
  await page.locator('.pin-spacer').waitFor();
  const title = page.locator('.deck-title');
  const moving = title.locator('.type-caret[data-moving]');
  await expect(title).toHaveCSS('opacity', '1');
  await expect(moving).toHaveCount(0);
  const top = (await page.locator('.platforms').boundingBox())!.y;
  const toggle = page.getByRole('button', { name: 'Terminal', exact: true });
  for (let i = 0; i < 4; i++) {
    await toggle.click();
    await expect(moving.locator('i[data-letter]:not([hidden])').first()).toBeVisible();
    await expect(title).toHaveCSS('opacity', '1');
    expect((await page.locator('.platforms').boundingBox())!.y).toBeCloseTo(top, 1);
  }
  await expect(moving).toHaveCount(0);
  await expect(title.locator('.reveal-source')).toHaveCSS('opacity', '1');
  await expect(title.locator('.copy-emphasis')).toHaveText('One conversation');
  await toggle.click();
  const action = page.getByRole('button', { name: 'Copy command' });
  const initial = (await action.boundingBox())!;
  await expect(moving).toHaveCount(0);
  const settled = (await action.boundingBox())!;
  expect(settled.x).toBeCloseTo(initial.x, 1);
  expect(settled.y).toBeCloseTo(initial.y, 1);
  await action.focus();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Terminal', exact: true })).toBeFocused();
});

test('light artwork shares a stationary origin across hover, rest and repaint', async ({
  page,
}) => {
  await page.goto('/#build');
  // Keep the preview mounted while measuring. The three-second return to
  // playback has its own test in gallery.spec.ts.
  const build = page.locator('[data-route=build] .instance');
  await build.getByRole('button', { name: 'Pause Build' }).click();
  await expect(build).toHaveAttribute('data-playback', 'paused');
  await build.getByRole('tab', { name: 'Preview', exact: true }).click();
  const art = build.locator('.study-art .light-surface');
  await expect(art).toHaveAttribute('data-ready', 'true');
  const initial = (await art.boundingBox())!;
  await page.mouse.move(initial.x + initial.width * 0.6, initial.y + initial.height * 0.6);
  await expect(art).toHaveAttribute('data-ready', 'true');
  await expect(art).toHaveCSS('border-style', 'none');
  for (const node of [art.locator('canvas'), art.locator('div[data-renderer]')]) {
    expect(await node.boundingBox()).toEqual(initial);
  }
  await page.mouse.move(12, 50);
  await art.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
  expect(await art.boundingBox()).toEqual(initial);
});

test('a single uninterrupted field covers both the closing prompt and footer', async ({ page }) => {
  await page.goto('/');
  const field = page.locator('.page-end .closing-light');
  const footer = page.locator('.site-footer');
  const bounds = (await field.boundingBox())!;
  const end = (await footer.boundingBox())!;
  const { width, dpr } = await page.evaluate(() => ({
    width: document.documentElement.clientWidth,
    dpr: devicePixelRatio,
  }));
  expect(Math.round(bounds.x * dpr)).toBe(0);
  expect(Math.round((bounds.x + bounds.width) * dpr)).toBe(Math.round(width * dpr));
  expect(bounds.y).toBeLessThan(end.y);
  expect(bounds.y + bounds.height).toBeCloseTo(end.y + end.height, 0);
  await expect(footer).toHaveCSS('border-style', 'none');
  expect(await footer.evaluate((n) => getComputedStyle(n, '::before').borderTopWidth)).toBe('0px');
});

test('agent light follows a pointer across the icon without moving its slot', async ({ page }) => {
  await page.goto('/');
  await page.locator('.pin-spacer').waitFor();
  await page.locator('[data-route=demo] textarea').first().focus();
  await expect(page.locator('.showcase')).not.toHaveAttribute('data-first-entry');
  const icon = page.locator('.crew [data-agent=design]');
  await expect(icon).toHaveAttribute('data-rendered', 'true');
  const box = (await icon.boundingBox())!;
  const center = () =>
    icon.locator('canvas').evaluate((canvas: HTMLCanvasElement) => {
      const { width, height } = canvas;
      const pixels = canvas.getContext('2d')!.getImageData(0, 0, width, height).data;
      let total = 0,
        weighted = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        const light = pixels[i] + pixels[i + 1] + pixels[i + 2];
        total += light;
        weighted += ((i / 4) % width) * light;
      }
      return weighted / total / width;
    });
  const move = (fraction: number) =>
    icon.hover({ position: { x: box.width * fraction, y: box.height / 2 } });
  await move(0.05);
  await expect.poll(center).toBeLessThan(0.47);
  await move(0.95);
  await expect.poll(center).toBeGreaterThan(0.53);
  expect(await icon.boundingBox()).toEqual(box);
});

test('opening a partially visible tool keeps the page stationary', async ({ page }) => {
  await page.goto('/#more');
  const shelf = page.locator('#more');
  await expect(shelf).toBeInViewport();
  await expect(shelf.locator('.field[data-ready=true]')).toHaveCount(3);
  const trigger = shelf.locator('[data-ui=spotlight-open]');
  const box = (await trigger.boundingBox())!;
  await page.evaluate((y) => scrollBy(0, y), box.y - 185);
  await page.waitForFunction(() => {
    const content = document.getElementById('smooth-content')!;
    return Math.abs(content.getBoundingClientRect().top + scrollY) < 0.05;
  });
  await expect.poll(async () => Math.abs((await trigger.boundingBox())!.y - 185)).toBeLessThan(2);
  const y = await page.evaluate(() => scrollY);
  const frame = shelf.locator('.tool-frame').first();
  const top = (await frame.boundingBox())!.y;
  await trigger.click();
  await expect(shelf.locator('input')).toBeFocused();
  await page.waitForFunction(
    () =>
      Math.abs(document.getElementById('smooth-content')!.getBoundingClientRect().top + scrollY) <
      0.05,
  );
  expect(await page.evaluate(() => scrollY)).toBe(y);
  expect((await frame.boundingBox())!.y).toBeCloseTo(top, 0);
});

test('crop, copy and CLI scrub in both directions without a dead zone or a delayed return', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.locator('.showcase')).toHaveAttribute('data-opening', 'done', {
    timeout: 8000,
  });
  const positions = await page.evaluate(async () => {
    const aperture = document.querySelector('.tour-aperture')!;
    const top = aperture.getBoundingClientRect().top;
    const sample = () => {
      const rect = aperture.getBoundingClientRect();
      const opacity = (selector: string) =>
        Number(getComputedStyle(document.querySelector(selector)!).opacity);
      const row = document.querySelector('.entry-row')!.getBoundingClientRect();
      return {
        left: rect.left,
        top: rect.top,
        lead: opacity('.lead'),
        last: opacity('.platforms button:last-child'),
        reel: opacity('.brand-reel'),
        buttonY: document.querySelector('.platforms button')!.getBoundingClientRect().top,
        titleY: document.querySelector('.deck-title')!.getBoundingClientRect().top,
        cli: opacity('.preview-terminal'),
        row: row.bottom,
        buttons: opacity('.platforms button'),
        title: opacity('.deck-title'),
      };
    };
    const first = sample();
    const frames = [];
    // Land inside both stagger intervals even on low frame rate displays.
    for (const y of [36, 66, 220, 66, 36, 0]) {
      scrollTo(0, y);
      const deadline = performance.now() + 1600;
      do {
        await new Promise(requestAnimationFrame);
        const s = sample();
        frames.push(s);
        if (
          y === 0
            ? s.top === top
            : Math.abs(document.getElementById('smooth-content')!.getBoundingClientRect().top + y) <
              0.05
        )
          break;
      } while (performance.now() < deadline);
    }
    return { first, frames };
  });
  const { first, frames } = positions;
  expect(frames.some((f) => f.left > 0 && f.left < 35)).toBe(true);
  expect(frames.some((f) => f.left > 150)).toBe(true);
  expect(frames.some((f) => f.title === 1 && f.buttons < 1 && f.buttons > 0)).toBe(true);
  expect(frames.some((f) => f.title < 1 && f.lead < f.title && f.buttons < f.lead)).toBe(true);
  for (const f of frames) {
    expect(f.row).toBeCloseTo(first.row, 1);
    expect(f.cli).toBeCloseTo((f.top - 150) / (first.top - 150), 3);
    expect(f.title).toBeGreaterThanOrEqual(f.lead);
    expect(f.lead).toBeGreaterThanOrEqual(f.buttons);
    expect(f.buttons).toBeGreaterThanOrEqual(f.last);
    expect(f.last).toBeGreaterThanOrEqual(f.reel);
    expect(f.titleY).toBeCloseTo(first.titleY, 1);
    expect(f.buttonY).toBeCloseTo(first.buttonY, 1);
  }
  expect(frames.at(-1)).toEqual({
    ...first,
    titleY: expect.closeTo(first.titleY, 1),
    buttonY: expect.closeTo(first.buttonY, 1),
    row: expect.closeTo(first.row, 1),
  });
});

test('the playback track stays centered under its own control, including beside Close', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.locator('.showcase')).toHaveAttribute('data-opening', 'done', {
    timeout: 8500,
  });
  async function aligned(scope: string) {
    const control = page.locator(scope + ' .window-actions button:has(.playhead)').first();
    await expect(control).toBeVisible();
    const bounds = await control.evaluate(async (button) => {
      // The pressed scale can still be returning to rest after the label changes.
      await Promise.allSettled(button.getAnimations().map((animation) => animation.finished));
      const box = button.getBoundingClientRect();
      const icon = button
        .querySelector('.playback-control > :first-child')!
        .getBoundingClientRect();
      const bar = button.closest('.window-bar')!;
      const edge = bar.getBoundingClientRect();
      const left = bar.querySelector('.window-context')!.getBoundingClientRect().left - edge.left;
      const track = button.querySelector('.playhead')!.getBoundingClientRect();
      return {
        buttonWidth: box.width,
        left,
        right: button.nextElementSibling ? null : edge.right - track.right,
        offset: Math.abs(icon.x + icon.width / 2 - track.x - track.width / 2),
        gap: track.top - icon.bottom,
        center: Math.abs(track.x + track.width / 2 - box.x - box.width / 2),
      };
    });
    expect(bounds.buttonWidth).toBeGreaterThanOrEqual(32);
    if (bounds.right !== null) {
      expect(bounds.right).toBeCloseTo(bounds.left, 1);
      expect(bounds.right).toBeGreaterThanOrEqual(14);
    }
    expect(bounds.offset).toBeLessThan(0.1);
    expect(bounds.center).toBeLessThan(0.1);
    expect(bounds.gap).toBeCloseTo(1, 1);
  }
  const home = '[data-route=demo]';
  await aligned(home);
  await page.getByRole('button', { name: 'Pause Team chat' }).click();
  await expect(page.getByRole('button', { name: 'Play Team chat' })).toBeVisible();
  await aligned(home);
  await page.locator('header [data-header-action]').click();
  await aligned('[role=dialog]');
  await page.keyboard.press('Escape');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator('.showcase')).toHaveAttribute('data-layout', 'page');
  await aligned(home);
  await page.goto('/#more');
  await aligned('#more .mini-section');
});

test('opening platform row, paired windows and composer keep equal vertical gaps', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.locator('.showcase')).toHaveAttribute('data-opening', 'done', {
    timeout: 8000,
  });
  for (const [width, height] of [
    [1440, 900],
    [1080, 600],
    [1079, 780],
    [820, 1180],
    [390, 844],
    [320, 690],
    [844, 390],
    [1920, 1080],
    [2400, 1200],
    [2560, 1440],
  ]) {
    await page.setViewportSize({ width, height });
    const tour = width >= 1080 && height >= 600;
    await expect(page.locator('.showcase')).toHaveAttribute('data-layout', tour ? 'tour' : 'page');
    const pairs = await page.evaluate((tour) => {
      const rect = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
      const frame = rect(tour ? '.tour-aperture' : '[data-route=demo] .stage');
      const message = rect('[data-route=demo] [data-ui=message]');
      const platforms = rect('.entry-row');
      const gaps = [
        [platforms.top - rect('.lead').bottom, frame.top - platforms.bottom],
        [
          rect('[data-route=demo] .guest-workspace').top - frame.top,
          frame.bottom - rect('[data-route=demo] .preview-terminal').bottom,
        ],
        [
          rect('[data-route=demo] textarea').top - message.top,
          message.bottom - rect('[data-route=demo] .composer-controls button').bottom,
        ],
      ];
      if (tour) {
        const title = rect('.deck-title');
        const lead = rect('.lead');
        const token = getComputedStyle(document.documentElement).getPropertyValue(
          '--hero-copy-gap',
        );
        const gap = lead.top - title.bottom;
        if (!token.trim() || gap < 5.99 || gap > 12.01)
          throw Error('Hero gap outside the design scale');
        if (title.top <= rect('.site-header').bottom || rect('.brand-reel').bottom >= frame.top)
          throw Error('Hero overlaps the navigation or aurora');
        gaps.push([gap * 2, frame.top - platforms.bottom]);
        gaps.push([rect('.platforms').top - rect('.platform-actions').bottom, gap]);
      }
      return gaps;
    }, tour);
    for (const [above, below] of pairs) {
      expect(above).toBeGreaterThan(0);
      expect(Math.abs(above - below), width + ' × ' + height).toBeLessThan(0.1);
    }
  }
});

test('the active agent light stays inside its row and clear of the label', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/storybook/iframe.html?id=product-workbench--team-chat&viewMode=story');
  const host = page.locator('.kit-workspace');
  const current = host.locator('.crew button[data-active=true]');
  await expect(current).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.addStyleTag({ content: ':root { --stroke-size: 3px; --crew-tile-inset: 18px; }' });
  for (const width of [1024, 851, 850, 725, 724, 500, 900]) {
    await host.evaluate((node, width) => {
      node.style.width = width + 'px';
    }, width);
    await current.hover();
    const light = current.locator('.crew-presence');
    if (width <= 724) {
      await expect(light).toBeHidden();
      continue;
    }
    await expect(light).toHaveCSS('box-shadow', /rgb/);
    const rows = await host.locator('.crew button').evaluateAll((buttons) =>
      buttons.map((button) => {
        const row = button.getBoundingClientRect();
        const mark = button.querySelector('.crew-presence')!.getBoundingClientRect();
        const label = button.querySelector('.crew-label')!.getBoundingClientRect();
        const style = getComputedStyle(button);
        return {
          inset: row.right - mark.right,
          expected: parseFloat(style.getPropertyValue('--crew-presence-inset')),
          gap: mark.left - label.right,
          minGap: parseFloat(style.columnGap),
          offset: (mark.top + mark.bottom - row.top - row.bottom) / 2,
        };
      }),
    );
    for (const row of rows) {
      expect(row.inset).toBeCloseTo(row.expected, 1);
      expect(row.gap).toBeGreaterThanOrEqual(row.minGap);
      expect(row.offset).toBeCloseTo(0, 1);
    }
  }
});

test('changing icon sizes leaves modal margins and scroll rails alone', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Try luma' }).click();
  const modal = page.locator('[data-ui=workspace-modal]');
  await expect(modal).toBeVisible();
  const measure = () =>
    modal.evaluate((node) => {
      const box = node.getBoundingClientRect();
      const rail = node.querySelector('[data-rail=y]')!;
      return {
        edges: [box.left, box.top, innerWidth - box.right, innerHeight - box.bottom],
        rail: rail.getBoundingClientRect().width,
        thumb: rail.firstElementChild!.getBoundingClientRect().width,
      };
    });
  const initial = await measure();
  expect(new Set(initial.edges).size).toBe(1);
  expect(initial.rail).toBeGreaterThan(initial.thumb);
  expect(initial.thumb).toBeGreaterThan(0);
  await page.addStyleTag({
    content: ':root { --glyph-lg: 24px; --glyph-sm: 18px; --dot-sm: 7px; }',
  });
  expect(await measure()).toEqual(initial);
});

test('each horizontal agent tile balances the icon and name between the two rules', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.locator('.showcase')).toHaveAttribute('data-opening', 'done', {
    timeout: 8000,
  });
  for (const width of [320, 375, 390, 430, 540]) {
    await page.setViewportSize({ width, height: 844 });
    const tiles = await page.locator('[data-route=demo] .crew').evaluate((rail) => {
      const bounds = rail.getBoundingClientRect();
      const bottom = bounds.bottom - parseFloat(getComputedStyle(rail).borderBottomWidth);
      return Array.from(rail.querySelectorAll('button'), (button) => {
        const icon = button.querySelector('.bot-slot')!.getBoundingClientRect();
        const label = button.querySelector('.crew-label')!.getBoundingClientRect();
        return {
          top: icon.top - bounds.top,
          bottom: bottom - label.bottom,
          gap: label.top - icon.bottom,
        };
      });
    });
    expect(tiles).toHaveLength(5);
    for (const tile of tiles) {
      expect(tile.top).toBeGreaterThanOrEqual(10);
      expect(tile.top).toBeCloseTo(tile.bottom, 1);
      expect(tile.gap).toBeGreaterThanOrEqual(3);
    }
  }
});
