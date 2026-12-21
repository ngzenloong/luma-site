import { expect, test, type Page } from '@playwright/test';
import {
  chapterIndex,
  chapters,
  trackLength,
  completion,
  type ChapterKey,
} from '../../src/demo/chapters';
import copy from '../../src/content/landing.json' with { type: 'json' };
import { chapterStop } from '../../src/landing/tour/stage';

test.use({ reducedMotion: 'no-preference', viewport: { width: 1440, height: 900 } });

const link = (page: Page, hash: string) => page.locator('header a[href="#' + hash + '"]');

async function settled(page: Page, key: ChapterKey) {
  const demo = page.locator(
    '.showcase:not([data-transition]) [data-layer=active] .demo-window:not([inert]) [data-scene=' +
      key +
      ']',
  );
  await expect(demo).toBeVisible();
  await expect(page.locator('[data-layer=active]')).toHaveCount(1);
  await expect(page.locator('.demo-window:not([inert])')).toHaveCount(1);
  await expect(
    page.locator('[data-layer=outgoing], [data-layer=hidden] [data-playback=playing]'),
  ).toHaveCount(0);
  const frame = page.locator('[data-layer=active] .stage-content');
  await expect(frame).toHaveCSS('clip-path', 'none');
  await expect(frame).toHaveCSS('opacity', '1');
  return demo;
}

async function open(page: Page, key: ChapterKey) {
  await page.goto('/#' + chapters[chapterIndex(key)].link);
  await page.locator('.pin-spacer').waitFor();
  await page.evaluate(() => document.fonts.ready);
  return settled(page, key);
}

async function enter(page: Page, key: Exclude<ChapterKey, 'desktop'>) {
  await link(page, chapters[chapterIndex(key)].link).click();
  const moving = page.locator('.showcase[data-transition=' + key + ']');
  await expect(
    moving.locator('[data-layer=active] .demo-window [data-scene=' + key + ']'),
  ).toHaveCount(1);
}

test('five linked views on desktop', async ({ page }) => {
  await open(page, 'desktop');
  for (const key of ['plan', 'cloud', 'tools', 'team'] as const) {
    await enter(page, key);
    await settled(page, key);
  }
});

test('choosing a chapter cancels a return to the opening already in motion', async ({ page }) => {
  await open(page, 'tools');
  const plan = page.locator('.chapter-guide button[aria-controls=guide-plan]');
  await expect(plan).toBeVisible();
  // Interrupt on the first real scroll event, before another browser round trip.
  await plan.evaluate((button) => {
    const from = scrollY;
    function interrupt() {
      if (scrollY >= from) return;
      window.removeEventListener('scroll', interrupt);
      (button as HTMLButtonElement).click();
    }
    window.addEventListener('scroll', interrupt);
  });
  await link(page, 'demo').click();
  await expect(plan).toHaveAttribute('aria-expanded', 'true');
  const selected = Math.round((await tourDistance(page)) * chapterStop(1, trackLength));
  await settled(page, 'plan');
  await expect(plan).toHaveAttribute('aria-expanded', 'true');
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(selected);
});

test('a queued resize uses the newest navigation destination', async ({ page }) => {
  await open(page, 'cloud');
  await page.evaluate(() => {
    window.dispatchEvent(new Event('resize'));
    document.querySelector<HTMLAnchorElement>('header a[href="#review"]')!.click();
  });
  await settled(page, 'team');
  const distance = await tourDistance(page);
  await expect
    .poll(() => page.evaluate(() => scrollY))
    .toBe(Math.round(distance * chapterStop(chapterIndex('team'), trackLength)));
});

test('interrupting a chapter jump without extra scroll keeps the workspace on the ruler', async ({
  page,
}) => {
  await open(page, 'team');
  const plan = page.locator('.chapter-guide [aria-controls=guide-plan]');
  await expect(page.locator('.chapter-guide button')).toHaveCount(4);
  const distance = await tourDistance(page);
  // Stop on an intermediate chapter. A trackpad can cancel without adding a pixel of travel.
  const stopped = await plan.evaluate(async (el, distance) => {
    (el as HTMLButtonElement).click();
    while (scrollY / distance > 0.65) await new Promise(requestAnimationFrame);
    window.dispatchEvent(new WheelEvent('wheel'));
    return scrollY;
  }, distance);
  const expected = chapters.findLast((ch) => ch.start <= (stopped / distance) * trackLength)!;
  expect(['tools', 'cloud']).toContain(expected.key);
  await settled(page, expected.key);
  await expect(link(page, expected.link)).toHaveAttribute('aria-current', 'step');
  await expect(page.locator('.chapter-guide button[aria-expanded=true]')).toHaveAttribute(
    'aria-controls',
    'guide-' + expected.link,
  );
  expect(await page.evaluate(() => scrollY)).toBe(stopped);
});

test('an interrupted transition restores manual plan state', async ({ page }) => {
  const plan = await open(page, 'plan');
  await plan.locator('[data-field=art]').getByRole('button', { name: 'Prism' }).click();
  await enter(page, 'cloud');
  await link(page, 'refine').click();
  await settled(page, 'tools');
  await link(page, 'plan').click();
  await settled(page, 'plan');
  await expect(plan.locator('.guest-workspace')).toHaveAttribute('data-choice', 'Prism');
  await expect(plan).toHaveAttribute('data-playback', 'playing');
});
test('changing motion preference stops the transition without losing the chapter or decision', async ({
  page,
}) => {
  const plan = await open(page, 'plan');
  await plan
    .locator('[data-field=art]')
    .getByRole('button', { name: 'Prism', exact: true })
    .press('Enter');
  await enter(page, 'cloud');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const build = await settled(page, 'cloud');
  await expect(build.locator('.study-controls')).toContainText('Prism');
  await expect
    .poll(() =>
      page.locator('.pin-spacer').evaluate((el) => {
        const box = el.getBoundingClientRect();
        return -box.top / (box.height - innerHeight);
      }),
    )
    .toBeCloseTo(chapterStop(chapterIndex('cloud'), trackLength), 2);
  await link(page, 'plan').click();
  await settled(page, 'plan');
  await expect(plan.locator('.guest-workspace')).toHaveAttribute('data-choice', 'Prism');
});
test('back to top cancels a pending jump and keeps the chat accessible', async ({ page }) => {
  await open(page, 'desktop');
  await enter(page, 'team');
  await page.locator('header a.brand').click();
  await expect(page.locator('.showcase')).toHaveAttribute('data-intro', 'true');
  await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(2);
  await page.getByRole('textbox', { name: 'Message the team' }).fill('Check expiry');
});
test('the header logo returns to the hero after a fast wheel scroll to the footer', async ({
  page,
}) => {
  await page.goto('/#more');
  await expect(page.locator('#more')).toBeInViewport();
  await page.mouse.move(5, 440);
  await page.mouse.wheel(0, await page.evaluate(() => document.body.scrollHeight * 2));
  await expect(page.getByRole('contentinfo')).toBeInViewport();
  const home = page.getByRole('link', { name: 'luma home' });
  await home.click();
  await expect(page.locator('.site-header .brand')).toBeFocused();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await expect(page.locator('.deck-title')).toBeInViewport();
  await expect(page.locator('.showcase')).toHaveAttribute('data-intro', 'true');
});
test('the first focused frame stays fixed while the lights and workspace change', async ({
  page,
}) => {
  test.setTimeout(48000);
  await open(page, 'desktop');
  const sky = page.locator('.workspace-grid > .spatial-light canvas');
  const original = await sky.elementHandle();
  const aperture = page.locator('.tour-aperture');
  const app = page.locator('[data-layer=active] .guest-workspace');
  const sizes = new Set<string>();
  const initialWindow = await app.elementHandle();
  const frameLayout = () =>
    aperture.evaluate((node) => {
      const style = getComputedStyle(node);
      return [style.left, style.top, style.width, style.height];
    });
  let first: string[] | undefined;
  for (const key of ['plan', 'cloud', 'tools', 'team'] as const) {
    await enter(page, key);
    if (first) {
      expect(await frameLayout()).toEqual(first);
    }
    await settled(page, key);
    const frame = (await aperture.boundingBox())!;
    first ??= await frameLayout();
    expect(await frameLayout()).toEqual(first);
    expect(frame.y).toBeCloseTo(150, 0);
    expect(frame.x + frame.width).toBeCloseTo(1410, 0);
    expect(frame.y + frame.height).toBeCloseTo(900, 0);
    expect(
      await initialWindow!.evaluate((node) => node === document.querySelector('.guest-workspace')),
    ).toBe(true);
    const box = (await app.boundingBox())!;
    sizes.add([box.width, box.height, box.x, box.y].map((v) => v.toFixed(2)).join('/'));
    expect(Math.abs(frame.x + frame.width / 2 - box.x - box.width / 2)).toBeLessThan(1);
    expect(Math.abs(frame.y + frame.height / 2 - box.y - box.height / 2)).toBeLessThan(1);
    await expect(sky).toHaveAttribute('data-scene', key);
    expect(
      await original!.evaluate(
        (el) => el === document.querySelector('.workspace-grid > .spatial-light canvas'),
      ),
    ).toBe(true);
    if (key === 'cloud') {
      const prior = page.locator('.chapter-guide button').first();
      await expect(prior).toHaveCSS('font-weight', '300');
      await expect(page.locator('.chapter-guide .guide-copy').first()).toHaveCSS('opacity', '1');
      await expect(prior).toHaveCSS(
        'color',
        await page.locator('.reel-caption').evaluate((node) => getComputedStyle(node).color),
      );
    }
  }
  expect(sizes.size).toBe(1);
});

async function tourDistance(page: Page) {
  return page
    .locator('.pin-spacer')
    .evaluate((node) => node.getBoundingClientRect().height - innerHeight);
}
async function scrollToPosition(page: Page, top: number) {
  await page.evaluate((y) => window.scrollTo(0, y), Math.round(top));
}
test('stopping inside a chapter never leaves its description half folded', async ({ page }) => {
  await open(page, 'plan');
  const distance = await tourDistance(page);
  const guide = page.locator('.chapter-guide');
  const plan = guide.locator('#guide-plan');
  const height = async () => (await plan.boundingBox())!.height;
  const full = await plan
    .locator('.guide-description')
    .evaluate((node) => node.getBoundingClientRect().height);
  expect(full).toBeGreaterThan(0);
  await expect.poll(height).toBeCloseTo(full, 1);
  const position = chapters[1].start + (chapters[2].start - chapters[1].start) * 0.875;
  await scrollToPosition(page, (distance * position) / trackLength);
  await expect(page.locator('.tour-ruler')).toHaveAttribute(
    'aria-valuenow',
    String(Math.floor((100 * position) / (completion * trackLength))),
  );
  await expect(plan).toHaveCSS('opacity', '1');
  expect(await height()).toBeCloseTo(full, 1);
  await scrollToPosition(page, distance * chapterStop(2, trackLength));
  await settled(page, 'cloud');
  await expect.poll(height).toBe(0);
  await expect(guide.locator('#guide-build')).toHaveCSS('opacity', '1');
  await guide.getByRole('button').first().click();
  await expect.poll(height).toBeCloseTo(full, 1);
  await expect(guide.locator('#guide-build')).toHaveCSS('opacity', '0');
  const next = guide.getByRole('button').nth(1);
  expect((await plan.boundingBox())!.y + full).toBeLessThanOrEqual(
    (await next.boundingBox())!.y + 0.5,
  );
});

test('Review folds at 100% and opens when scrolling back', async ({ page }) => {
  await open(page, 'team');
  const guide = page.locator('.chapter-guide');
  const last = guide.getByRole('button').last();
  const aperture = page.locator('.tour-aperture');
  const panel = page.locator('#guide-review');
  const height = async () => (await panel.boundingBox())!.height;
  const full = await panel
    .locator('.guide-description')
    .evaluate((node) => node.getBoundingClientRect().height);
  expect(full).toBeGreaterThan(0);
  await expect.poll(height).toBeCloseTo(full, 1);
  const pinEnd = await tourDistance(page);
  await scrollToPosition(page, pinEnd * completion - 1);
  await expect
    .poll(async () => Number(await page.locator('.tour-ruler').getAttribute('aria-valuenow')))
    .toBe(99);
  expect((await aperture.boundingBox())!.y).toBeCloseTo(150, 0);
  expect(await height()).toBeCloseTo(full, 1);
  await scrollToPosition(page, pinEnd * completion);
  await expect(page.locator('.tour-ruler')).toHaveAttribute('aria-valuenow', '100');
  await expect.poll(height).toBe(0);
  await expect(page.locator('.ruler-complete')).toHaveCSS('stroke-dashoffset', '0px');
  await scrollToPosition(page, pinEnd - 50);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(Math.round(pinEnd - 50));
  expect((await aperture.boundingBox())!.y).toBeCloseTo(150, 0);
  await expect(last).toHaveAttribute('aria-expanded', 'false');
  await expect(guide.locator('.guide-toggle')).toHaveCount(4);
  await scrollToPosition(page, pinEnd * completion - 1);
  await expect(last).toHaveAttribute('aria-expanded', 'true');
  await expect.poll(height).toBeCloseTo(full, 1);
});

function titleSequence(page: Page) {
  return page.locator('.chapter-guide').evaluate(async (element) => {
    const counts: number[] = [];
    const entries: string[] = [];
    const started = performance.now();
    while (performance.now() - started < 7500) {
      const titles = Array.from(element.querySelectorAll('h2 button')).filter((button) =>
        button.checkVisibility({ opacityProperty: true }),
      );
      if (titles.length !== counts.at(-1)) {
        const newest = titles.at(-1);
        if (counts.length && newest?.querySelector('.type-caret[data-moving]'))
          entries.push(newest.getAttribute('aria-controls')!);
        counts.push(titles.length);
      }
      if (titles.length === 4) break;
      await new Promise(requestAnimationFrame);
    }
    return { counts, entries };
  });
}

test('leaving the window settles chapter text before another frame can run', async ({ page }) => {
  await open(page, 'plan');
  const guide = page.locator('.chapter-guide');
  const result = await guide.evaluate(async (root) => {
    // Inspect the same turn as the interruption. Waiting for visibility would
    // also pass if the animation eventually finished after the visitor returned.
    const entry = new Promise<HTMLElement>((resolve) => {
      const observer = new MutationObserver(() => {
        const row = root.querySelector<HTMLElement>('[data-expanded=true]');
        if (!row?.querySelector('[aria-controls=guide-build] [data-moving]')) return;
        observer.disconnect();
        resolve(row);
      });
      observer.observe(root, { childList: true, subtree: true });
    });
    document.querySelector<HTMLAnchorElement>('header a[href="#build"]')!.click();
    const row = await entry;
    window.dispatchEvent(new Event('blur'));
    return {
      clipped: getComputedStyle(row.querySelector('.reveal-source')!).clipPath,
      temporaryLetters: root.querySelectorAll('[data-moving] i').length,
      description: row.querySelector('p')?.textContent,
    };
  });
  expect(result).toEqual({
    clipped: 'none',
    temporaryLetters: 0,
    description: copy.features.cloud.description,
  });
  await settled(page, 'cloud');
  await expect(guide.locator('[aria-expanded=true]')).toHaveAccessibleName(
    copy.features.cloud.heading,
  );
});

test('switching chapters fades the outgoing letters at their current brightness', async ({
  page,
}) => {
  await open(page, 'cloud');
  const build = page.locator('#guide-build');
  await expect(build).toHaveCSS('opacity', '1');
  const letters = build.locator('.guide-description > span');
  const initial = await letters.evaluateAll((nodes) =>
    nodes.map((node) => getComputedStyle(node).color),
  );
  expect(initial[0]).not.toBe(initial.at(-1));
  const exit = build.evaluate(async (detail, before) => {
    const letters = Array.from(detail.querySelectorAll('.guide-description > span'));
    const changed = new Set<number>();
    let frames = 0;
    while (getComputedStyle(detail).opacity !== '0') {
      if (detail.getAttribute('aria-hidden') === 'true') {
        frames++;
        letters.forEach((letter, i) => {
          if (getComputedStyle(letter).color !== before[i]) changed.add(i);
        });
      }
      await new Promise(requestAnimationFrame);
    }
    return { frames, changed: [...changed] };
  }, initial);
  await page.locator('.chapter-guide button[aria-controls=guide-plan]').click();
  const result = await exit;
  expect(result.frames).toBeGreaterThan(0);
  expect(result.changed).toEqual([]);
  await expect(page.locator('#guide-plan')).toHaveCSS('opacity', '1');
  await expect(page.locator('#guide-plan .guide-description > span').last()).toHaveCSS(
    'color',
    initial[0],
  );
});

test('manual browsing keeps the same four titles as scrolling takes over in either direction', async ({
  page,
}) => {
  // The full round trip visits eleven views. Each settled-state assertion keeps its own deadline.
  test.setTimeout(75_000);
  await open(page, 'cloud');
  const guide = page.locator('.chapter-guide');
  const buttons = guide.getByRole('button');
  const sky = page.locator('.workspace-grid > .spatial-light canvas');
  const distance = await tourDistance(page);
  await expect(buttons).toHaveCount(2);
  const sequence = titleSequence(page);
  await buttons.first().click();
  expect(await sequence).toEqual({ counts: [2, 3, 4], entries: ['guide-refine', 'guide-review'] });
  const titles = await buttons.locator('.reveal-source').elementHandles();
  expect(titles).toHaveLength(4);
  const check = async (index: number) => {
    const chapter = chapters[index];
    const demo = await settled(page, chapter.key);
    await expect(demo.locator('.guest-workspace')).toHaveAttribute('data-project', chapter.key);
    await expect(demo).toHaveAttribute('data-playback', 'playing');
    await expect(sky).toHaveAttribute('data-scene', chapter.key);
    await expect(page.locator('header nav [aria-current]')).toHaveText(chapter.title);
    await expect(guide.locator('button[aria-expanded=true]')).toHaveCount(1);
    await expect(buttons.nth(index - 1)).toHaveAttribute('aria-expanded', 'true');
    await expect(guide).toHaveAttribute('data-complete', 'true');
    await expect(guide.locator('.type-caret[data-moving]')).toHaveCount(0);
    for (const title of titles) expect(await title.isVisible()).toBe(true);
  };
  await check(1);
  await expect
    .poll(() => page.evaluate(() => scrollY))
    .toBe(Math.round(distance * chapterStop(1, trackLength)));
  await page.mouse.move(1400, 440);
  for (const index of [2, 3, 4, 3, 2, 1]) {
    await scrollToPosition(page, distance * chapterStop(index, trackLength));
    await check(index);
  }
  await buttons.last().press('Enter');
  await buttons.nth(1).press('Enter');
  await check(2);
  await link(page, 'refine').click();
  await check(3);
  await link(page, 'demo').click();
  await settled(page, 'desktop');
  await expect(buttons).toHaveCount(0);
  await link(page, 'plan').click();
  await settled(page, 'plan');
  await expect(buttons).toHaveCount(1);
});

test('the final description folds into a single-open accordion', async ({ page }) => {
  await open(page, 'team');
  const guide = page.locator('.chapter-guide');
  const buttons = guide.getByRole('button');
  const expanded = guide.locator('button[aria-expanded=true]');
  await expect(buttons).toHaveCount(4);
  await expect(buttons.last()).toHaveAttribute('aria-expanded', 'true');
  const toggle = buttons.last().locator('.guide-toggle');
  const verticalStroke = toggle.locator('path').last();
  await expect(verticalStroke).toHaveCSS('scale', '1 0');
  const before = await toggle.boundingBox();
  await buttons.last().click();
  await expect(expanded).toHaveCount(0);
  await expect(guide.locator('.guide-toggle')).toHaveCount(4);
  await expect(verticalStroke).toHaveCSS('scale', 'none');
  const [horizontal, vertical] = await toggle.locator('path').evaluateAll((paths) =>
    paths.map((path) => {
      // Measure the stroke endpoints in screen space. Rounded stroke bounds differ by engine.
      const stroke = path as SVGPathElement;
      const matrix = stroke.getScreenCTM()!;
      const start = stroke.getPointAtLength(0).matrixTransform(matrix);
      const end = stroke.getPointAtLength(stroke.getTotalLength()).matrixTransform(matrix);
      return {
        x: (start.x + end.x) / 2,
        y: (start.y + end.y) / 2,
        length: Math.hypot(end.x - start.x, end.y - start.y),
      };
    }),
  );
  expect(vertical.x).toBeCloseTo(horizontal.x, 3);
  expect(vertical.y).toBeCloseTo(horizontal.y, 3);
  expect(vertical.length).toBeCloseTo(horizontal.length, 3);
  expect(await toggle.boundingBox()).toEqual(before);
  await expect
    .poll(async () => (await guide.locator('#guide-review').boundingBox())!.height)
    .toBe(0);
  const rows = await guide.locator('.guide-copy').evaluateAll((nodes) =>
    nodes.map((n) => {
      const rect = n.getBoundingClientRect();
      return {
        top: rect.top,
        bottom: rect.bottom,
        divider: getComputedStyle(n, '::after').content,
      };
    }),
  );
  expect(rows.every((row) => row.divider === 'none')).toBe(true);
  expect(Math.abs(rows[3].top - rows[2].bottom)).toBeLessThan(1);
  await buttons.first().click();
  await expect(buttons.first()).toHaveAttribute('aria-expanded', 'true');
  await buttons.nth(1).focus();
  await page.keyboard.press('Enter');
  await expect(buttons.nth(1)).toHaveAttribute('aria-expanded', 'true');
  await expect(expanded).toHaveCount(1);
  await page.keyboard.press('Space');
  await expect(expanded).toHaveCount(0);
  await expect(guide).toHaveAttribute('data-complete', 'true');
  for (const item of await guide.locator('.guide-copy').all())
    await expect(item).toHaveCSS('opacity', '1');
});

test('a jump to Review still introduces titles one at a time', async ({ page }) => {
  await open(page, 'desktop');
  const sequence = titleSequence(page);
  await link(page, 'review').click();
  expect(await sequence).toEqual({
    counts: [0, 1, 2, 3, 4],
    entries: ['guide-plan', 'guide-build', 'guide-refine', 'guide-review'],
  });
});

test('each guide choice reaches its scroll stop while the aperture stays pinned', async ({
  page,
}) => {
  test.setTimeout(40000);
  await open(page, 'team');
  const guide = page.locator('.chapter-guide');
  const buttons = guide.getByRole('button');
  const titlePositions = () =>
    buttons.evaluateAll((nodes) =>
      nodes.map((node) => {
        const r = node.getBoundingClientRect();
        return [r.x, r.y, r.width, r.height].map((v) => Number(v.toFixed(3)));
      }),
    );
  const aperture = page.locator('.tour-aperture');
  const sky = page.locator('.workspace-grid > .spatial-light canvas');
  const distance = await tourDistance(page);
  const bounds = await aperture.boundingBox();
  await expect(guide).toHaveAttribute('data-complete', 'true');
  await expect(buttons).toHaveCount(4);
  await expect(guide.locator('.guide-copy').last()).toHaveCSS('opacity', '1');
  await expect(guide.locator('.guide-copy').last()).toHaveCSS('translate', 'none');
  const before = await titlePositions();
  for (const [i, chapter] of chapters.slice(1).entries()) {
    const button = buttons.nth(i);
    await button.click();
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await expect(guide.locator('button[aria-expanded=true]')).toHaveCount(1);
    await expect(sky).toHaveAttribute('data-scene', chapter.key);
    await expect(page.locator('[data-ruler-current]')).toHaveText(chapter.title);
    await expect(page.locator('.tour-ruler')).toHaveAccessibleDescription(chapter.title);
    await expect(page.locator('header nav [aria-current]')).toHaveText(chapter.title);
    await settled(page, chapter.key);
    await expect
      .poll(() => page.evaluate(() => scrollY))
      .toBe(Math.round(distance * chapterStop(i + 1, trackLength)));
    const actual = (await aperture.boundingBox())!;
    for (const field of ['x', 'y', 'width', 'height'] as const)
      expect(actual[field]).toBeCloseTo(bounds![field], 3);
    await expect(button).toHaveCSS(
      'color',
      await page
        .locator('.opening-headline')
        .first()
        .evaluate((node) => getComputedStyle(node).color),
    );
    await expect(button).toHaveCSS('font-weight', '300');
    await expect(button.locator('.copy-emphasis').first()).toHaveCSS('font-weight', '500');
    const positions = await titlePositions();
    expect(positions[i][3]).toBe(before[i][3]);
    const detail = (await guide.locator('#guide-' + chapter.link).boundingBox())!;
    expect(detail.height).toBeGreaterThan(0);
    expect(detail.y).toBeCloseTo(positions[i][1] + positions[i][3], 1);
    for (const [row, box] of positions.entries()) {
      const shift = row > i ? detail.height : 0;
      expect(box[1]).toBeCloseTo(before[row][1] + shift, 1);
    }
    if (i + 1 < positions.length)
      expect(positions[i + 1][1]).toBeCloseTo(detail.y + detail.height, 1);
  }
  await buttons.first().click();
  await buttons.first().click();
  await settled(page, 'plan');
  await expect(buttons.first()).toHaveAttribute('aria-expanded', 'false');
  // The workspace can settle while the last caption is still folding.
  await expect.poll(titlePositions).toEqual(before);
  await expect
    .poll(() => page.evaluate(() => scrollY))
    .toBe(Math.round(distance * chapterStop(1, trackLength)));
  await buttons.last().click();
  await settled(page, 'team');
  await page.mouse.move(1400, 440);
  await page.mouse.wheel(0, -760);
  await settled(page, 'tools');
  await expect(buttons).toHaveCount(4);
});

test('Review to Plan animates real scroll and restores the full reading distance', async ({
  page,
}) => {
  await open(page, 'team');
  const distance = await tourDistance(page);
  const ruler = page.getByRole('progressbar', { name: 'Product tour' });
  await scrollToPosition(page, distance * 0.982);
  await expect(ruler).toHaveAttribute('aria-valuenow', '100');
  const plan = page.locator('[aria-controls=guide-plan]');
  const stop = Math.round(distance * chapterStop(1, trackLength));
  const frames = ruler.evaluate(async (node, target) => {
    const start = performance.now();
    const values: [number, number][] = [];
    while (performance.now() - start < 2500) {
      const percent = Number(node.getAttribute('aria-valuenow'));
      if (values.at(-1)?.[0] !== percent) values.push([percent, scrollY]);
      if (scrollY === target) break;
      await new Promise(requestAnimationFrame);
    }
    return values;
  }, stop);
  await plan.click();
  const samples = await frames;
  expect(samples.length).toBeGreaterThan(2);
  for (let i = 1; i < samples.length; i++) {
    expect(samples[i][0]).toBeLessThan(samples[i - 1][0]);
    expect(samples[i][1]).toBeLessThan(samples[i - 1][1]);
  }
  await settled(page, 'plan');
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(stop);
  await page.mouse.move(1400, 440);
  await page.mouse.wheel(0, 95);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(stop);
  await expect(ruler).toHaveAttribute(
    'aria-valuenow',
    String(Math.floor((100 * (stop + 95)) / (distance * completion))),
  );
  await expect(plan).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('.chapter-guide button')).toHaveCount(4);
  const boundary = (distance * chapters[2].start) / trackLength;
  await scrollToPosition(page, boundary - 4);
  await expect
    .poll(() =>
      ruler.evaluate((node) => {
        const edge = node.querySelector('.ruler-fill')!.getBoundingClientRect().right;
        const marker = node.querySelector('[data-marker=build]')!.getBoundingClientRect();
        return Math.abs(edge - (marker.x + marker.width / 2));
      }),
    )
    .toBeLessThan(3);
  await expect(plan).toHaveAttribute('aria-expanded', 'true');
  await scrollToPosition(page, boundary + 4);
  await settled(page, 'cloud');
});
