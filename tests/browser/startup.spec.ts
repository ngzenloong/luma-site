import { expect, test } from '@playwright/test';

for (const width of [1440, 390]) {
  test('reload starts at the hero without a gallery frame at ' + width + 'px', async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.addInitScript(() => {
      if (performance.getEntriesByType('navigation')[0]?.toJSON().type !== 'reload') return;
      function sample() {
        const header = document.querySelector<HTMLElement>('.site-header');
        if (scrollY || Number(header?.style.getPropertyValue('--fold'))) {
          document.documentElement.dataset.restoredScroll = 'true';
        }
        if (!document.querySelector('.showcase[data-opening=done]')) requestAnimationFrame(sample);
      }
      requestAnimationFrame(sample);
    });
    for (const hash of ['', '#build', '#more']) {
      await page.goto('/?source=demo' + hash);
      await page.locator('.showcase[data-layout]').waitFor();
      if (!hash) await page.evaluate(() => window.scrollTo(0, 2100));
      if (hash === '#build')
        await expect(page.locator('[data-route=build] .guest-workspace')).toBeInViewport();
      await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(100);
      await page.reload();
      await expect(page.locator('.showcase')).toHaveAttribute('data-opening', 'done', {
        timeout: 8000,
      });
      await expect(page).toHaveURL(/\/?\?source=demo$/);
      await expect(page.locator('html')).not.toHaveAttribute('data-restored-scroll', 'true');
      expect(await page.evaluate(() => scrollY)).toBe(0);
      await expect(page.locator('.deck-title')).toBeInViewport();
    }
  });
}

test('back and forward still follow the chapter selected after a reload', async ({ page }) => {
  await page.goto('/#review');
  await expect(page.locator('[data-route=review] .guest-workspace')).toBeVisible();
  await page.reload();
  await page.locator('.showcase[data-layout=tour]').waitFor();
  await page.locator('header a[href="#build"]').click();
  await expect(page.locator('[data-route=build] .guest-workspace')).toBeVisible();
  await page.goBack();
  await expect(page.locator('.deck-title')).toBeInViewport();
  await page.goForward();
  await expect(page.locator('[data-route=build] .guest-workspace')).toBeVisible();
});

for (const width of [1440, 390]) {
  test(
    'cold and warm entries keep one workspace through hydration at ' + width + 'px',
    async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.addInitScript(() => {
        const order: string[] = [];
        const options: string[] = [];
        for (const type of ['animationstart', 'animationend', 'animationcancel']) {
          document.addEventListener(
            type,
            (event) => {
              const e = event as AnimationEvent;
              const node = e.target;
              if (!(node instanceof Element)) return;
              if (e.animationName === 'intro-option' && type === 'animationstart') {
                options.push(node.getAttribute('data-platform') ?? node.className);
                document.documentElement.dataset.options = options.join(',');
              }
              if (
                e.animationName === 'light-arrive' ||
                e.animationName === 'window-arrive' ||
                (e.animationName === 'pane-enter' && node.matches('.preview-terminal'))
              ) {
                if (e.animationName === 'light-arrive' && type === 'animationstart') {
                  if (!node.querySelector('[data-ready=true]')) order.push('premature');
                }
                order.push(type.slice(9) + ':' + e.animationName);
                document.documentElement.dataset.openingTrace = order.join(',');
              }
            },
            true,
          );
        }
      });
      let release!: () => void;
      const blocked = new Promise<void>((done) => {
        release = done;
      });
      await page.route('**/assets/*.js', async (route) => {
        await blocked;
        await route.continue();
      });
      await page.goto('/', { waitUntil: 'commit' });
      const workspace = page.locator('[data-route=demo] .guest-workspace');
      const initial = await workspace.elementHandle();
      const frame = page.locator('[data-route=demo] .preview-terminal');
      const cli = await frame.elementHandle();
      try {
        await expect(page.locator('[data-route=demo] .demo-window')).toHaveCSS('opacity', '0');
        await expect(page.locator('.showcase')).toHaveAttribute('data-opening', 'text');
      } finally {
        release();
      }
      await page.locator('.showcase[data-layout]').waitFor();
      const assertOnce = async () => {
        await expect(page.locator('.showcase')).toHaveAttribute('data-opening', 'done', {
          timeout: 8000,
        });
        await expect(page.locator('html')).toHaveAttribute(
          'data-options',
          'Terminal,macOS,Web,GitHub,reel-caption,reel-window',
        );
        const order = (await page.locator('html').getAttribute('data-opening-trace'))?.split(',');
        expect(order?.filter((name) => name !== 'end:window-arrive')).toEqual([
          'start:light-arrive',
          'end:light-arrive',
          'start:window-arrive',
          'start:pane-enter',
          'end:pane-enter',
        ]);
        expect(order?.filter((name) => name === 'end:window-arrive')).toHaveLength(1);
        await expect(page.locator('[data-route=demo] .demo-window')).toHaveCSS('opacity', '1');
      };
      await assertOnce();
      expect(
        await initial!.evaluate(
          (node) => node === document.querySelector('[data-route=demo] .guest-workspace'),
        ),
      ).toBe(true);
      expect(
        await cli!.evaluate(
          (node) => node === document.querySelector('[data-route=demo] .preview-terminal'),
        ),
      ).toBe(true);
      await page.unrouteAll();
      await page.reload();
      await assertOnce();
    },
  );
}

test('a direct chapter URL does not paint the opening window before the requested chapter', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 1440, height: 900 });
  let release!: () => void;
  const blocked = new Promise<void>((done) => {
    release = done;
  });
  await page.route('**/assets/*.js', async (route) => {
    await blocked;
    await route.continue();
  });
  await page.goto('/#build', { waitUntil: 'commit' });
  try {
    await page.locator('.stage-stack').waitFor({ state: 'attached' });
    await expect(page.locator('.stage-stack')).toBeHidden();
  } finally {
    release();
  }
  await expect(page.locator('[data-route=build] .guest-workspace')).toBeVisible();
  await expect(page.locator('.guest-workspace')).toHaveCount(1);
});

test('five thumbnails stay until each connected canvas has light, then dissolve once', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => {
    const observe = ResizeObserver.prototype.observe;
    let delayed = true;
    window.addEventListener(
      'release-lights',
      () => {
        delayed = false;
      },
      { once: true },
    );
    ResizeObserver.prototype.observe = function (node, options) {
      if (delayed && node.matches('.crew .bot-slot')) {
        window.addEventListener('release-lights', () => observe.call(this, node, options), {
          once: true,
        });
      } else observe.call(this, node, options);
    };
    const drawn = new Set<Element>();
    const swaps: string[] = [];
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        const slot = record.target;
        if (!(slot instanceof HTMLElement) || !slot.matches('.crew .bot-slot')) continue;
        if (record.type === 'attributes' && slot.dataset.rendered === 'true') {
          const canvas = slot.querySelector('canvas')!;
          const src = slot.querySelector('img');
          const pixels = canvas
            .getContext('2d')!
            .getImageData(0, 0, canvas.width, canvas.height).data;
          if (src && canvas.isConnected && pixels.some((v, i) => i % 4 !== 3 && v > 90))
            drawn.add(canvas);
        }
        for (const node of record.removedNodes) {
          if (!(node instanceof HTMLImageElement)) continue;
          const canvas = slot.querySelector('canvas');
          swaps.push(canvas?.isConnected && drawn.has(canvas) ? slot.dataset.agent! : 'blank');
          document.documentElement.dataset.swaps = JSON.stringify(swaps);
        }
      }
    });
    observer.observe(document, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['data-rendered'],
    });
  });
  await page.goto('/');
  const crew = page.locator('.crew');
  await expect(page.locator('.showcase')).toHaveAttribute('data-opening', 'done', {
    timeout: 8000,
  });
  const placeholders = crew.locator('.bot-slot img');
  await expect(placeholders).toHaveCount(5);
  await placeholders.evaluateAll((images) =>
    Promise.all(images.map((image) => (image as HTMLImageElement).decode())),
  );
  const before = await crew.boundingBox();
  await page.evaluate(() => window.dispatchEvent(new Event('release-lights')));
  await expect(page.locator('.crew .bot-slot[data-rendered=true]')).toHaveCount(5);
  await expect(page.locator('.crew .bot-slot img')).toHaveCount(0);
  expect(await crew.boundingBox()).toEqual(before);
  const keys = await page
    .locator('.crew .bot-slot')
    .evaluateAll((nodes) => nodes.map((n) => n.getAttribute('data-agent')));
  expect(JSON.parse((await page.locator('html').getAttribute('data-swaps'))!).sort()).toEqual(
    keys.sort(),
  );
});

test('scrolling through the entrance hands control to the reader without restarting', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const host = page.locator('.showcase');
  await expect(host).toHaveAttribute('data-opening', 'light');
  await page.evaluate(() => window.scrollBy(0, 60));
  await expect(host).toHaveAttribute('data-opening', 'done');
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(page.locator('.demo-window').first()).toHaveCSS('opacity', '1');
  expect(
    await host.evaluate((node) =>
      node
        .getAnimations({ subtree: true })
        .some(
          (motion) =>
            motion instanceof CSSAnimation &&
            ['window-arrive', 'light-arrive'].includes(motion.animationName),
        ),
    ),
  ).toBe(false);
});
