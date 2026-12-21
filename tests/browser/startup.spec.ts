import { expect, test, type Page } from '@playwright/test';

// Hold the actual entry chunks so the first interaction can only reach server HTML.
async function beforeHydration<T>(page: Page, interact: () => Promise<T>, url = '/') {
  let release!: () => void;
  const blocked = new Promise<void>((resolve) => {
    release = resolve;
  });
  const scripts = '**/assets/*.js';
  await page.route(scripts, async (route) => {
    await blocked;
    await route.continue();
  });
  try {
    await page.goto(url, { waitUntil: 'commit' });
    return await interact();
  } finally {
    release();
    await page.unrouteAll({ behavior: 'wait' });
  }
}

test.describe('first interaction', () => {
  test('the first tap opens the phone menu once and Escape returns focus', async ({
    browser,
    baseURL,
  }) => {
    const page = await browser.newPage({
      baseURL,
      viewport: { width: 390, height: 844 },
      hasTouch: true,
    });
    try {
      const menu = page.getByRole('button', { name: 'Menu', exact: true });
      const dialog = page.getByRole('dialog', { name: 'Product chapters' });
      await beforeHydration(page, () => menu.locator('svg').tap());
      await expect(dialog).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(menu).toBeFocused();
      await menu.tap();
      await dialog.getByRole('button', { name: 'Try luma' }).tap();
      await expect(page.getByRole('dialog', { name: 'Team chat demo' })).toBeVisible();
    } finally {
      await page.close();
    }
  });

  for (const input of ['click', 'Enter']) {
    test('Try luma opens the workspace after an early ' + input, async ({ page }) => {
      const cta = page.getByRole('banner').getByRole('button', { name: 'Try luma' });
      await beforeHydration(page, () => (input === 'click' ? cta.click() : cta.press('Enter')));
      const dialog = page.getByRole('dialog', { name: 'Team chat demo' });
      await expect(dialog.getByRole('textbox', { name: 'Message the team' })).toBeVisible();
      await expect(dialog).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(cta).toBeFocused();
      await expect(dialog).toHaveCount(0);
    });
  }

  test('a press that starts before hydration and ends after it still activates once', async ({
    page,
  }) => {
    const terminal = page.getByRole('button', { name: 'Terminal', exact: true });
    await beforeHydration(page, async () => {
      await terminal.hover();
      await page.mouse.down();
    });
    await page.locator('.showcase[data-layout]').waitFor();
    await page.mouse.up();
    await expect(terminal).toHaveAttribute('aria-pressed', 'true');
    await terminal.click();
    await expect(terminal).toHaveAttribute('aria-pressed', 'false');
  });

  test('an early Play uses the visitor’s reduced-motion preference', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const player = page.getByRole('group', { name: 'Team chat', exact: true });
    await beforeHydration(page, () =>
      player.getByRole('button', { name: 'Play Team chat' }).click(),
    );
    await expect(player).toHaveAttribute('data-playback', 'playing');
    await player.getByRole('button', { name: 'Pause Team chat' }).click();
    await expect(player).toHaveAttribute('data-playback', 'paused');
  });

  test('the first tool choice works before the tool windows mount', async ({ page }) => {
    const shelf = page.getByRole('region', { name: 'Developer tools' });
    const restore = shelf.getByRole('button', { name: 'Restore a checkpoint.' });
    await beforeHydration(page, () => restore.click(), '/#more');
    await expect(restore).toHaveAttribute('aria-pressed', 'true');
    await expect(shelf.getByRole('button', { name: 'Restore this version' })).toBeVisible();
  });

  test('following a native chapter link supersedes a pending dialog', async ({ page }) => {
    await beforeHydration(page, async () => {
      await page.getByRole('banner').getByRole('button', { name: 'Try luma' }).click();
      await page.getByRole('link', { name: 'Build', exact: true }).click();
      await expect(page).toHaveURL(/#build$/);
    });
    await expect(page.getByRole('tablist', { name: 'Output views' })).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('a later platform choice replaces an earlier one and Escape cancels pending input', async ({
    page,
  }) => {
    const button = (name: string) => page.getByRole('button', { name, exact: true });
    await beforeHydration(page, async () => {
      await page.getByRole('banner').getByRole('button', { name: 'Try luma' }).click();
      await button('GitHub').click();
    });
    const dialog = page.getByRole('dialog', { name: 'Pull request demo' });
    await expect(dialog).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(button('GitHub')).toBeFocused();
    await beforeHydration(page, async () => {
      await button('Download for Mac (preview)').click();
      await page.keyboard.press('Escape');
    });
    await page.locator('.showcase[data-layout]').waitFor();
    await expect(page.locator('.platform-notice')).toHaveCount(0);
  });
});

test('a first visit starts the headline and actions together after the application arrives', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => {
    const trace: string[] = [];
    new MutationObserver((records) => {
      for (const { target } of records) {
        if (
          target instanceof HTMLElement &&
          target.closest('.deck-title') &&
          target.dataset.moving !== undefined
        ) {
          trace.push('headline');
        }
      }
    }).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-moving'] });
    document.addEventListener('animationstart', (event) => {
      if (
        event.animationName === 'intro-option' &&
        (event.target as HTMLElement).dataset.platform === 'macOS'
      ) {
        trace.push('download');
        document.documentElement.dataset.introSequence = trace.join(',');
      }
    });
  });
  await beforeHydration(page, async () => {
    const lead = page.locator('.opening-lead');
    await lead.waitFor({ state: 'attached' });
    // Use the header animation as a clock, past the old static title fallback.
    await page.locator('.site-header .brand').evaluate(async (node) => {
      await Promise.all(node.getAnimations().map((animation) => animation.finished));
    });
    await expect(lead).toHaveCSS('animation-play-state', 'paused');
    await expect(page.locator('.deck-title .reveal-source')).toHaveCSS('opacity', '0');
  });
  await expect(page.locator('html')).toHaveAttribute('data-intro-sequence', 'headline,download');
});

test('a page loaded in a background tab waits for its first visible entry', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() =>
    Object.defineProperty(document, 'hidden', { configurable: true, value: true }),
  );
  await page.goto('/');
  await expect(page.locator('.showcase[data-layout]')).toHaveAttribute(
    'data-entry-pending',
    'true',
  );
  await page.evaluate(() => {
    Reflect.deleteProperty(document, 'hidden');
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(page.locator('.deck-title .type-caret')).toHaveAttribute('data-moving', '');
  await expect(page.locator('.showcase')).not.toHaveAttribute('data-entry-pending', 'true');
});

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
      const [initial, cli] = await beforeHydration(page, async () => {
        const workspace = page.locator('[data-route=demo] .guest-workspace');
        const frame = page.locator('[data-route=demo] .preview-terminal');
        await expect(page.locator('[data-route=demo] .demo-window')).toHaveCSS('opacity', '0');
        await expect(page.locator('.showcase')).toHaveAttribute('data-opening', 'text');
        return Promise.all([workspace.elementHandle(), frame.elementHandle()]);
      });
      await page.locator('.showcase[data-layout]').waitFor();
      const assertOnce = async () => {
        await expect(page.locator('.showcase')).toHaveAttribute('data-opening', 'done', {
          timeout: 8000,
        });
        await expect(page.locator('html')).toHaveAttribute(
          'data-options',
          'macOS,docs,Terminal,GitHub,reel-caption,reel-window',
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
  await beforeHydration(
    page,
    async () => {
      await page.locator('.stage-stack').waitFor({ state: 'attached' });
      await expect(page.locator('.stage-stack')).toBeHidden();
    },
    '/#build',
  );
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
