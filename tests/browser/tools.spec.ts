import { expect, test } from '@playwright/test';

test('the shelf waits for the windows to reach the viewport and reveals them left to right', async ({
  page,
}) => {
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
  await page.waitForFunction(() => {
    const [left, middle, right] = Array.from(
      document.querySelectorAll('#more .tool-window'),
      (el) => Number(getComputedStyle(el).opacity),
    );
    return left > middle && middle > right;
  });
  await expect(windows.last()).toHaveCSS('opacity', '1');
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
  await expect(design).toHaveAttribute('href', '/storybook/');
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
    const edge = (await footer.boundingBox())!;
    expect(box.y + box.height).toBeCloseTo(edge.y + edge.height, 0);
    const credits = await footer
      .locator('.footer-credits > *')
      .evaluateAll((items) => items.map((el) => el.getBoundingClientRect().toJSON()));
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
