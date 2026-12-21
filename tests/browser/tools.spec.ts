import { expect, test } from '@playwright/test';
import { milliseconds } from '../../src/ui/foundations/css-values';

test('tools light up once, then reveal the windows and titles left to right', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/#review');
  await page.locator('.pin-spacer').waitFor();
  const shelf = page.getByRole('region', { name: 'Developer tools' });
  const heading = shelf.getByRole('heading', { name: 'Developer tools' });
  await heading.evaluate((el) => {
    const top = el.closest('#smooth-content')!.getBoundingClientRect().top;
    scrollTo(0, el.getBoundingClientRect().bottom - top - innerHeight);
  });
  await expect(heading).toBeInViewport();
  await expect(heading.locator('.reveal-source')).toHaveAttribute('data-ready', '');
  await expect(heading.locator('.reveal-source')).toHaveCSS('clip-path', 'none');
  const windows = shelf.locator('.tool-window');
  await expect(windows.first()).not.toBeInViewport();
  await expect(windows.first()).toHaveCSS('opacity', '0');

  await page.evaluate(() => scrollBy(0, innerHeight / 2));
  const windowInsets = () =>
    windows.evaluateAll((nodes) =>
      nodes.map(
        (el) => el.getBoundingClientRect().top - el.parentElement!.getBoundingClientRect().top,
      ),
    );
  let duringLight: number[] = [];
  for (const phase of ['light', 'window']) {
    await page.waitForFunction((phase) => {
      const opacity = (selector: string) =>
        Array.from(document.querySelectorAll(selector), (el) =>
          Number(getComputedStyle(el).opacity),
        );
      const lights = opacity('#more .tool-aperture');
      const windows = opacity('#more .tool-window');
      const [left, middle, right] = phase === 'light' ? lights : windows;
      return (
        left > middle &&
        middle > right &&
        (phase === 'light' ? windows.every((v) => v === 0) : lights.every((v) => v === 1))
      );
    }, phase);
    if (phase === 'light') duringLight = await windowInsets();
  }
  await expect(windows.last()).toHaveCSS('opacity', '1');
  const settled = await windowInsets();
  settled.forEach((inset, index) => expect(inset).toBeCloseTo(duringLight[index], 0));
  await page.evaluate(() => scrollBy(0, innerHeight / 2));
  const titles = shelf.locator('h3 .reveal-source');
  await expect(titles).toHaveCount(3);
  for (const title of await titles.all()) {
    await expect(title).toHaveAttribute('data-ready', '');
    await expect(title).toHaveCSS('clip-path', 'none');
  }
  await expect(shelf.locator('h3 [data-moving]')).toHaveCount(0);

  const y = await page.evaluate(() => scrollY);
  await page.evaluate(() => scrollTo(0, 0));
  await expect(shelf).not.toBeInViewport();
  await page.evaluate((y) => scrollTo(0, y), y);
  await expect(windows.first()).toBeInViewport();
  const layers = shelf.locator('.tool-window, .tool-aperture');
  expect(
    await layers.evaluateAll((nodes) => nodes.map((el) => getComputedStyle(el).opacity)),
  ).toEqual(Array(6).fill('1'));
});

test('tool titles start one motion step apart from left to right', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.clock.install({ time: new Date(0) });
  await page.goto('/#review');
  await expect(page.locator('.showcase')).toHaveAttribute('data-layout', 'tour');
  const step = await page.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue('--entry-step'),
  );
  // A slow renderer can paint two adjacent starts in one frame. Sample halfway
  // between starts on the animation clock, independent of the runner's frame rate.
  await page.clock.pauseAt(new Date(60_000));
  await page.getByRole('link', { name: 'Skip the tour' }).press('Enter');
  const titles = page.locator('#more h3 .type-caret');
  await expect(page.locator('#more h3 [data-moving]')).toHaveCount(3);
  const visible = () =>
    titles.evaluateAll((nodes) =>
      nodes.map((node) => Number(getComputedStyle(node, '::after').opacity) > 0),
    );
  await page.clock.runFor(milliseconds(step) / 2);
  expect(await visible()).toEqual([true, false, false]);
  await page.clock.runFor(milliseconds(step));
  expect(await visible()).toEqual([true, true, false]);
  await page.clock.runFor(milliseconds(step));
  expect(await visible()).toEqual([true, true, true]);
});

test('a phone deep link leaves the next tool title ready for its first entrance', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/#review');
  const review = page.locator('[data-route=review] .guide-copy');
  await expect(review).toBeInViewport();
  const first = page.locator('#more h3').first();
  const title = first.locator('.reveal-source');
  await expect(first).not.toBeInViewport();
  await expect(title).toHaveCSS('opacity', '0');
  await first.scrollIntoViewIfNeeded();
  await expect(first.locator('[data-moving]')).toHaveCount(1);
  await expect(title).toHaveCSS('opacity', '1');
  await expect(title).toHaveCSS('clip-path', 'none');
  await review.scrollIntoViewIfNeeded();
  await expect(first).not.toBeInViewport();
  await first.scrollIntoViewIfNeeded();
  await expect(first).toBeInViewport();
  await expect(first.locator('[data-moving]')).toHaveCount(0);
  await expect(title).toHaveCSS('opacity', '1');
});

test('the landing page ends with project links and a linked author credit', async ({
  page,
  request,
}) => {
  await page.goto('/');
  const footer = page.getByRole('contentinfo');
  const project = page.getByRole('navigation', { name: 'Project', exact: true });
  const github = project.getByRole('link', { name: 'GitHub' });
  await expect(github).toHaveAttribute('data-variant', 'secondary');
  await expect(github).toHaveAttribute('href', 'https://github.com/ngzenloong/luma-site');
  await expect(footer).toContainText('Made by Zhenlong');
  await expect(footer.getByRole('link', { name: 'Zhenlong', exact: true })).toHaveAttribute(
    'href',
    'https://zhenlong.design/',
  );
  await expect(page.getByRole('heading', { name: 'Developer tools' })).toHaveCount(1);
  const design = page.getByRole('link', { name: 'Design system' });
  await expect(design).toHaveAttribute('data-variant', 'primary');
  await expect(project.getByRole('link')).toHaveCount(2);
  const profile = footer.getByRole('link', { name: 'Zhenlong on LinkedIn' });
  await expect(profile).toHaveAttribute('href', 'https://www.linkedin.com/in/zhenlongwu/');
  await expect(profile.locator('svg')).toHaveAttribute('data-icon', 'linkedin');
  await expect(design).toHaveAttribute('href', '/storybook/?path=/story/overview--overview');
  expect((await request.get('/storybook/')).status()).toBe(200);
  expect((await request.get('/unknown-page/', { headers: { Accept: 'text/html' } })).status()).toBe(
    404,
  );
});

test('the team call meets the bottom edge and leaves the credits clear', async ({ page }) => {
  await page.goto('/#more');
  const footer = page.getByRole('contentinfo');
  const meeting = footer.getByRole('group', { name: 'Team call' });
  for (const width of [1440, 1024, 820, 600, 390, 320]) {
    await page.setViewportSize({ width, height: 820 });
    await footer.scrollIntoViewIfNeeded();
    await expect(meeting).toBeVisible();
    const feeds = meeting.locator('.call-feed');
    await expect(feeds).toHaveCount(5);
    const [lead, one, two, three, four] = await feeds.evaluateAll((nodes) =>
      nodes.map((n) => n.getBoundingClientRect().toJSON()),
    );
    if (width <= 600) {
      expect(lead.top).toBeGreaterThan(one.bottom);
      expect(lead.left).toBeCloseTo(one.left, 0);
      expect(lead.right).toBeCloseTo(four.right, 0);
      for (const tile of [two, three, four]) expect(tile.top).toBeCloseTo(one.top, 0);
      expect(two.right).toBeLessThan(three.left);
    } else {
      expect(lead.right).toBeLessThan(one.left);
      expect(lead.top).toBeCloseTo(one.top, 0);
      expect(lead.bottom).toBeCloseTo(four.bottom, 0);
      expect(one.left).toBeCloseTo(three.left, 0);
      expect(two.left).toBeCloseTo(four.left, 0);
      expect(one.bottom).toBeLessThan(three.top);
    }
    expect(three.right).toBeLessThan(four.left);
    const buttons = await meeting
      .locator('.call-listeners button')
      .evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().toJSON()));
    expect(buttons).toEqual([one, two, three, four]);
    const box = (await meeting.boundingBox())!;
    const bar = (await meeting.locator('.window-bar').boundingBox())!;
    const grid = (await meeting.locator('.call-feeds').boundingBox())!;
    const inset = grid.y - bar.y - bar.height;
    expect(grid.x - box.x).toBeCloseTo(inset, 0);
    expect(box.x + box.width - grid.x - grid.width).toBeCloseTo(inset, 0);
    const edge = (await footer.boundingBox())!;
    expect(box.y + box.height).toBeCloseTo(edge.y + edge.height, 0);
    const credits = await footer
      .locator('.footer-credits > *')
      .evaluateAll((items) => items.map((el) => el.getBoundingClientRect().toJSON()));
    const mark = (await footer
      .getByRole('link', { name: 'Zhenlong on LinkedIn' })
      .locator('svg')
      .boundingBox())!;
    const viewport = await page.evaluate(() => document.documentElement.clientWidth);
    expect(viewport - mark.x - mark.width).toBeCloseTo(credits[0].left, 0);
    const type = (selector: string) =>
      page.locator(selector).evaluate((el) => {
        const style = getComputedStyle(el);
        return [
          style.fontSize,
          style.lineHeight,
          style.letterSpacing,
          style.fontWeight,
          style.fontFamily,
        ];
      });
    expect(await type('#closing-title')).toEqual(await type('.deck-title h1'));
    for (const credit of credits) {
      expect(credit.bottom < box.y || credit.right < box.x || credit.left > box.x + box.width).toBe(
        true,
      );
    }
  }
  const speakers = meeting.getByRole('group', { name: 'Choose a speaker' });
  await expect(speakers.getByRole('button')).toHaveCount(4);
  await expect(meeting).toContainText('a lamp that shows');
  const seats = () =>
    meeting
      .locator('.call-feed [data-agent]')
      .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-agent')));
  const before = await seats();
  await speakers.getByRole('button', { name: 'Security' }).click();
  const expected = before.map((id) =>
    id === 'security' ? 'engineering' : id === 'engineering' ? 'security' : id,
  );
  expect(await seats()).toEqual(expected);
  await expect(speakers.getByRole('button', { name: 'Security' })).toHaveCount(0);
  await expect(meeting).toContainText('The lamp can’t merge code');
  await meeting.getByRole('button', { name: 'Play Team call' }).click();
  await expect(meeting).toContainText('cozy in here', { timeout: 8000 });
  await meeting.getByRole('button', { name: 'Pause Team call' }).click();
  await expect(meeting.getByRole('button', { name: 'Play Team call' })).toBeVisible();
});

test('changing motion preference respects a paused call and the selected speaker', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/#team-call');
  const call = page.getByRole('group', { name: 'Team call' });
  await call.getByRole('button', { name: 'Pause Team call' }).click();
  await call.getByRole('button', { name: 'QA', exact: true }).click();
  const progress = () =>
    call.locator('.playhead').evaluate((el) => getComputedStyle(el).getPropertyValue('--played'));
  const qa = await progress();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(call.getByRole('button', { name: 'Play Team call' })).toBeVisible();
  await expect(call).toContainText('cozy in here');
  expect(await progress()).toBe(qa);
  await call.getByRole('button', { name: 'Design', exact: true }).click();
  const design = await progress();
  expect(design).not.toBe(qa);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(call.getByRole('button', { name: 'Play Team call' })).toBeVisible();
  await expect(call).toContainText('Warm coral');
  expect(await progress()).toBe(design);
});
