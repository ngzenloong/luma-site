import { chapters, completion, readingLength, trackLength } from '../../src/demo/chapters';
import { test, expect } from '@playwright/test';

test('a single viewport-sized field stays behind the moving crop', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const field = page.locator('.workspace-grid > .spatial-light .field');
  await expect(field).toHaveAttribute('data-ready', 'true');
  const initial = await field.boundingBox();
  const canvas = await field.elementHandle();
  const stage = page.locator('.stage-stack');
  await expect(stage).toHaveCSS('border-style', 'none');
  expect(await stage.evaluate((el) => getComputedStyle(el, '::after').content)).toBe('none');
  const size = await stage.boundingBox();
  await page.getByRole('link', { name: 'Collaborate' }).click();
  await expect(stage).toHaveCSS('width', size!.width + 'px');
  await page.getByRole('link', { name: 'Plan' }).click();
  await expect(stage).not.toHaveCSS('width', size!.width + 'px');
  const after = await field.boundingBox();
  expect(after!.width).toEqual(initial!.width);
  expect(after!.height).toEqual(initial!.height);
  expect(await canvas!.evaluate((el) => el.isConnected)).toBe(true);
  await expect(page.locator('.site-header .brand')).toHaveCSS('font-weight', '400');
});
test('the team has five distinct targets including on short screens', async ({ page }) => {
  await page.goto('/');
  await page.locator('.pin-spacer').waitFor();
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [540, 320],
    [844, 390],
    [1920, 540],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(page.locator('.showcase')).toHaveAttribute(
      'data-layout',
      width < 1080 || height < 600 ? 'page' : 'tour',
    );
    await page.locator('.crew').scrollIntoViewIfNeeded();
    const targets = await page.locator('.crew button').evaluateAll((items) => {
      // Adjacent DOMRects can differ by floating-point noise at a shared edge.
      const pixel = (edge: number) => Math.round(edge * devicePixelRatio);
      return items.map((b) => {
        const r = b.getBoundingClientRect();
        return {
          x: pixel(r.left),
          y: pixel(r.top),
          right: pixel(r.right),
          bottom: pixel(r.bottom),
          hit: b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)),
        };
      });
    });
    expect(targets.length).toEqual(5);
    for (const [i, a] of targets.entries()) {
      expect(a.hit, JSON.stringify({ width, height, a })).toBe(true);
      for (const b of targets.slice(i + 1))
        expect(a.bottom <= b.y || a.right <= b.x || b.bottom <= a.y || b.right <= a.x).toBe(true);
    }
  }
});
test('tool windows and captions follow the light without resizing or reflowing', async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/#more');
  const shelf = page.locator('.miniatures');
  const apertures = shelf.locator('.tool-aperture');
  const palette = await shelf.evaluate((root) => {
    const probe = document.createElement('span');
    root.append(probe);
    const colors = ['--ink', '--silver', '--muted'].map((token) => {
      probe.style.color = 'var(' + token + ')';
      return getComputedStyle(probe).color;
    });
    probe.remove();
    return colors;
  });
  const [heading, body, muted] = palette;
  const scenes = ['search', 'history', 'mobile'];
  const tones = (focused?: number) =>
    scenes.flatMap((_, index) =>
      focused === undefined || index === focused ? [heading, body] : [body, muted],
    );
  const colors = () =>
    shelf
      .locator('[data-ui=tool-title-trigger], .tool-note')
      .evaluateAll((nodes) => nodes.map((node) => getComputedStyle(node).color));
  const lights = () =>
    page
      .locator(':is(.workspace-grid, .tool-aperture, .closing-light) > .spatial-light')
      .evaluateAll((nodes) => nodes.map((node) => Number(getComputedStyle(node).opacity)));
  const atFullLight = [1, 1, 1, 1, 1];
  expect(await colors()).toEqual(tones());
  await expect(shelf).toHaveAttribute('data-tool', 'search');
  const widths = () =>
    apertures.evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().width));
  const widthsAtRest = await widths();
  expect(Math.max(...widthsAtRest) - Math.min(...widthsAtRest)).toBeLessThanOrEqual(1);
  await expect(apertures.locator('.field[data-ready=true]')).toHaveCount(3);
  const spill = await apertures.evaluateAll((nodes) =>
    nodes.map((frame) => {
      const sky = frame.querySelector('.spatial-light')!;
      const box = frame.getBoundingClientRect();
      const light = sky.getBoundingClientRect();
      return {
        left: box.left,
        right: box.right,
        lightLeft: light.left,
        lightRight: light.right,
        overflow: getComputedStyle(sky).overflow,
      };
    }),
  );
  for (const [index, frame] of spill.entries()) {
    expect(frame.overflow).toBe('visible');
    if (index > 0) expect(frame.lightLeft).toBeLessThan(spill[index - 1].right);
    if (index + 1 < spill.length) expect(frame.lightRight).toBeGreaterThan(spill[index + 1].left);
  }
  await page.locator('[data-ui=spotlight-open]').click();
  const input = page.getByRole('textbox', { name: 'Search files' });
  await input.fill('Menu');
  const layout = () =>
    shelf.evaluate((root) => {
      const origin = root.getBoundingClientRect();
      const controls = Array.from(root.querySelectorAll('.mini-section'), (tool) => {
        function bounds(selector: string) {
          const { x, y, width, height } = tool.querySelector(selector)!.getBoundingClientRect();
          return { x: x - origin.x, y: y - origin.y, width, height };
        }
        const description = tool.querySelector('.tool-note p')!;
        const text = description.firstChild!;
        const range = document.createRange();
        const wraps = Array.from(text.textContent!.matchAll(/\S+/g), (word) => {
          range.setStart(text, word.index);
          range.setEnd(text, word.index + word[0].length);
          return range.getBoundingClientRect().top - description.getBoundingClientRect().top;
        });
        return {
          aperture: bounds('.tool-aperture'),
          window: bounds('.tool-window'),
          heading: bounds('h3'),
          caption: bounds('.tool-note'),
          wraps,
        };
      });
      return { width: origin.width, controls };
    });
  for (const selector of ['.mini-section [data-ui="tool-title-trigger"]', '.tool-note']) {
    await shelf.locator(selector).nth(1).hover();
    expect(await colors()).toEqual(tones());
    expect(await lights()).toEqual(atFullLight);
    expect(await widths()).toEqual(widthsAtRest);
  }
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.evaluate(() => document.fonts.ready);
  const atRest = await layout();
  function checkAlignment({ controls }: Awaited<ReturnType<typeof layout>>) {
    for (const [index, { aperture, window, heading, caption, wraps }] of controls.entries()) {
      const rest = atRest.controls[index];
      for (const part of ['window', 'heading', 'caption'] as const) {
        const bounds = controls[index][part];
        expect(bounds.y).toBeCloseTo(rest[part].y, 3);
        expect(bounds.width).toBeCloseTo(rest[part].width, 3);
        expect(bounds.height).toBeCloseTo(rest[part].height, 3);
      }
      expect(wraps).toEqual(rest.wraps);
      expect(heading.x).toBeCloseTo(aperture.x, 1);
      expect(caption.x).toBeCloseTo(aperture.x, 1);
      expect(caption.width).toBeLessThanOrEqual(aperture.width + 0.1);
      expect(window.x + window.width / 2).toBeCloseTo(aperture.x + aperture.width / 2, 1);
    }
  }
  for (const index of [1, 2, 0]) {
    await shelf.locator('.tool-frame').nth(index).hover();
    await expect(shelf).toHaveAttribute('data-tool', scenes[index]);
    await expect.poll(colors).toEqual(tones(index));
    await expect.poll(async () => (await widths())[index]).toBeGreaterThan(widthsAtRest[index] + 5);
    checkAlignment(await layout());
    await shelf.evaluate(async (node) => {
      await Promise.all(node.getAnimations().map((motion) => motion.finished));
    });
    const settled = await layout();
    checkAlignment(settled);
    const [gallery, ...surroundings] = await lights();
    expect(gallery).toBeGreaterThan(0);
    expect(gallery).toBeLessThan(1);
    expect(surroundings).toEqual([...scenes.map((_, i) => (i === index ? 1 : gallery)), gallery]);
    const expanded = settled.controls.map(({ aperture }) => aperture.width);
    const last = settled.controls.at(-1)!.aperture;
    const folded = expanded.filter((_, i) => i !== index);
    expect(Math.abs(folded[0] - folded[1])).toBeLessThan(1);
    expect(expanded[index]).toBeGreaterThan(widthsAtRest[index]);
    expect(expanded[index]).toBeLessThan(widthsAtRest[index] * 1.15);
    expect(last.x + last.width).toBeCloseTo(settled.width, 1);
    expect(settled.controls[1].caption.x).not.toBeCloseTo(atRest.controls[1].caption.x, 1);
    expect(settled.controls[0].window.x).not.toBeCloseTo(atRest.controls[0].window.x, 1);
    await expect(apertures.locator('.spatial-light canvas')).toHaveCount(3);
  }
  await shelf.locator('.tool-note').nth(1).hover();
  await expect.poll(colors).toEqual(tones());
  await expect.poll(lights).toEqual(atFullLight);
  await expect.poll(widths).toEqual(widthsAtRest);
  expect(await layout()).toEqual(atRest);
  await expect(shelf).toHaveAttribute('data-tool', 'search');
  await expect(input).toHaveValue('Menu');
});

test('live resizing switches the tour and tool grid at the same layout boundary', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1080, height: 600 });
  await page.goto('/');
  const tour = page.locator('.showcase');
  const tool = page.locator('.mini-section').first();
  for (const [width, height, layout] of [
    [1080, 600, 'tour'],
    [1079, 600, 'page'],
    [1080, 599, 'page'],
    [1080, 600, 'tour'],
  ] as const) {
    await page.setViewportSize({ width, height });
    await expect(tour).toHaveAttribute('data-layout', layout);
    await expect(tool).toHaveCSS('grid-column-start', layout === 'tour' ? 'span 3' : '1');
  }
});

test.describe('phone shelf', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });
  test('scrolling centers an independent interactive tool in the mobile page', async ({ page }) => {
    await page.goto('/#more');
    const shelf = page.locator('.miniatures');
    await page.locator('.showcase[data-layout=page]').waitFor();
    const frames = shelf.locator('.tool-frame');
    await expect(frames).toHaveCount(3);
    for (const key of ['search', 'history', 'mobile', 'history']) {
      const tool = shelf.locator('[data-tool-id=' + key + ']');
      await tool.locator('.tool-frame').evaluate((el) => el.scrollIntoView({ block: 'center' }));
      await expect(shelf).toHaveAttribute('data-tool', key);
      await expect(tool.locator('.tool-window')).not.toHaveAttribute('inert');
      await expect(shelf.locator('.tool-window:not([inert])')).toHaveCount(1);
      await expect(tool.locator('.tool-window')).toBeInViewport();
    }
    const positions = await frames.evaluateAll((nodes) =>
      nodes.map((node) => node.getBoundingClientRect().top),
    );
    expect(positions[1]).toBeGreaterThan(positions[0] + 400);
    expect(positions[2]).toBeGreaterThan(positions[1] + 400);
  });
});

test('only the current chapter follows the tip of the progress line', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const ruler = page.locator('.tour-ruler');
  await expect(ruler).toHaveCSS('mix-blend-mode', 'normal');
  await expect(ruler).toBeHidden();
  await page.evaluate(() => scrollTo(0, 30));
  await expect(ruler).toBeVisible();
  await expect(ruler.locator('[data-ruler-current]')).toHaveText('Collaborate');
  const titles = ['Plan', 'Build', 'Refine', 'Review'];
  let prior = 0;
  for (const name of titles) {
    await page.getByRole('link', { name, exact: true }).click();
    await expect(ruler.locator('[data-ruler-current]')).toHaveText(name);
    await expect(ruler).toHaveText(name);
    const label = await ruler.locator('[data-ruler-current]').boundingBox();
    const line = await ruler.locator('.ruler-fill').boundingBox();
    expect(Math.abs(label!.x + label!.width / 2 - (line!.x + line!.width))).toBeLessThan(1.5);
    expect(line!.y + line!.height).toBeCloseTo(900, 1);
    const info = await ruler.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const pin = el.closest('.pin-spacer')!.getBoundingClientRect();
      return [
        r.width,
        r.bottom,
        Number(el.getAttribute('aria-valuenow')),
        (-100 * pin.top) / (pin.height - innerHeight),
      ];
    });
    expect(info[0]).toBe(1440);
    expect(info[1]).toBeCloseTo(900, 0);
    expect(info[2]).toBeGreaterThan(prior);
    expect(Math.abs(info[3] / completion - info[2])).toBeLessThan(1);
    prior = info[2];
  }
  const end = await page.locator('.pin-spacer').evaluate((node) => node.scrollHeight - innerHeight);
  await page.evaluate((stop) => scrollTo(0, stop + 60), end);
  await expect(ruler).toBeHidden();
  await page.evaluate((stop) => scrollTo(0, stop - 75), end);
  await expect(ruler).toBeVisible();
  await expect(ruler).toHaveAccessibleName('Product tour');
  await page.evaluate(() => scrollTo(0, 0));
  await expect(ruler).toBeHidden();
});

test('scrollback holds the conversation until the reader returns to the latest message', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 1200, height: 700 });
  await page.goto('/#demo');
  const chat = page.locator('.chat-log');
  const demo = page.locator('.instance[data-scene=desktop]');
  await expect
    .poll(() => chat.evaluate((log) => log.scrollTop), { timeout: 20000 })
    .toBeGreaterThan(65);
  const distanceFromLatest = () =>
    chat.evaluate((log) => log.scrollHeight - log.clientHeight - log.scrollTop);
  await chat.hover();
  await expect.poll(distanceFromLatest).toBeLessThan(2);
  await page.mouse.wheel(0, -60);
  // A reply can arrive between the wheel event and the next layout.
  await expect.poll(distanceFromLatest).toBeGreaterThan(50);
  await expect(demo).toHaveAttribute('data-playback', 'playing');
  const top = await chat.evaluate((log) => log.scrollTop);
  const pageTop = await page.evaluate(() => scrollY);
  const rail = page.locator('.chat-log + [data-rail=y]');
  await expect(rail).toHaveCSS('opacity', '1');
  await expect
    .poll(() => chat.evaluate((log) => getComputedStyle(log).getPropertyValue('--fade-end')))
    .toBe('18px');
  expect(await chat.evaluate((log) => log.scrollTop)).toBe(top);
  const thumb = await rail.locator('i').boundingBox();
  const railBox = await rail.boundingBox();
  await page.mouse.move(thumb!.x + 2, thumb!.y + 4);
  await expect(rail).toBeVisible();
  expect(await rail.evaluate((node) => node.matches(':hover'))).toBe(true);
  await page.mouse.down();
  await expect(rail).toHaveAttribute('data-dragging', '');
  await page.mouse.move(thumb!.x + 2, railBox!.y + railBox!.height, { steps: 5 });
  await page.mouse.up();
  await expect(demo).toHaveAttribute('data-playback', 'playing');
  await expect.poll(distanceFromLatest).toBeLessThan(2);
  expect(await page.evaluate(() => scrollY)).toBe(pageTop);
  await page.getByRole('button', { name: 'Pause Team chat' }).click();
  await chat.evaluate((log) => log.scrollTo(0, 0));
  await chat.evaluate((log) => log.scrollTo(0, log.scrollHeight));
  await expect(demo).toHaveAttribute('data-playback', 'paused');
});

test('animated panes never allocate scrollbar space at entry', async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    reducedMotion: 'no-preference',
  });
  try {
    const page = await context.newPage();
    await page.goto('/#plan');
    await page.locator('.showcase[data-chapter="1"]').waitFor();
    const samples = await page.locator('[data-route=plan] .desk').evaluate(async (node) => {
      const widths = new Set<number>();
      const end = performance.now() + 1250;
      while (performance.now() < end) {
        widths.add(node.clientWidth);
        await new Promise(requestAnimationFrame);
      }
      return { widths: [...widths], overflow: getComputedStyle(node).overflowY };
    });
    expect(samples.widths).toHaveLength(1);
    expect(samples.overflow).toBe('clip');
  } finally {
    await context.close();
  }
});

test('four fixed markers predict the chapter changes in both directions', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const ruler = page.locator('.tour-ruler');
  const markers = ruler.locator('[data-marker]');
  await expect(markers).toHaveCount(4);
  const distance = await page
    .locator('.pin-spacer')
    .evaluate((n) => n.getBoundingClientRect().height - innerHeight);
  for (const i of [1, 2, 3, 4, 3, 2, 1]) {
    const chapter = chapters[i];
    const edge = (distance * chapter.start) / trackLength;
    for (const delta of [-2, 2]) {
      await page.evaluate((y) => scrollTo(0, y), Math.round(edge) + delta);
      const current = delta < 0 ? i - 1 : i;
      await expect(ruler.locator('[data-ruler-current]')).toHaveText(chapters[current].title);
      await expect(markers.and(page.locator('[data-reached]'))).toHaveCount(current);
      const marker = markers.nth(i - 1);
      await expect(marker).toHaveAttribute('data-marker', chapter.link);
      if (delta < 0) await expect(marker).toHaveAttribute('data-next', '');
      const rect = (await marker.boundingBox())!;
      expect(rect.y + rect.height).toBeCloseTo(900, 1);
      expect(
        Math.abs(rect.x + rect.width / 2 - (1440 * chapter.start) / readingLength),
      ).toBeLessThan(0.1);
    }
  }
});
