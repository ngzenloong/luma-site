import { expect, test } from '@playwright/test';
import { gsap } from 'gsap';
import { power3Out, timeline } from '../../src/demo/rhythm';

const story = (id: string) =>
  '/storybook/iframe.html?id=' + id + '&viewMode=story&globals=a11y.manual:!true';

test('the grid explorer uses real viewport dimensions and follows the header into Plan', async ({
  page,
}) => {
  await page.goto(story('foundations--grid'));
  const specimen = page.frameLocator('iframe[title="Luma landing page"]');
  const viewport = page.getByRole('group', { name: 'Example viewport' });
  const position = page.getByRole('group', { name: 'Page position' });
  await expect(specimen.locator('html')).toHaveAttribute('data-grid', '');
  await expect(page.getByText('Columns 2–8', { exact: true })).toBeVisible();
  await expect(page.getByText('Column 2', { exact: true })).toBeVisible();

  await position.getByRole('button', { name: 'Plan' }).click();
  await expect(position.getByRole('button', { name: 'Plan' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.getByText('Guide + workspace', { exact: true })).toBeVisible();
  await expect(page.getByText('Column 3', { exact: true })).toBeVisible();
  await position.getByRole('button', { name: 'Opening' }).click();
  await expect(page.getByText('Columns 2–8', { exact: true })).toBeVisible();

  await viewport.getByRole('button', { name: 'Ultrawide' }).click();
  await expect(page.getByText('Columns 3–7', { exact: true })).toBeVisible();
  await expect(page.getByText('Column 3', { exact: true })).toBeVisible();
  await viewport.getByRole('button', { name: 'Tablet' }).click();
  await expect(page.getByText('Reading page', { exact: true })).toBeVisible();
  await viewport.getByRole('button', { name: 'Phone' }).click();
  await expect(specimen.getByRole('button', { name: 'Menu', exact: true })).toBeVisible();
  await expect(page.getByText('390 × 844 CSS px', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Show guides' }).click();
  await expect(specimen.locator('html')).not.toHaveAttribute('data-grid', '');

  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await expect(viewport.getByRole('button', { name: 'Phone' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.getByText('390 × 844 CSS px', { exact: true })).toBeVisible();
});

test('curve scrubbing reflects production easing values and supports reduced motion', async ({
  page,
}) => {
  await page.goto(story('foundations-motion--easing-curves'));
  const slider = page.getByRole('slider', { name: 'Scrub elapsed time' });
  await slider.fill('50');
  await expect(page.getByText('50% time · 94% progress')).toBeVisible();
  await expect(page.getByText(/Halfway through, it has covered 94%/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Play curve' })).toBeDisabled();

  await page.getByRole('button', { name: 'Linear', exact: true }).click();
  await slider.fill('50');
  await expect(page.getByText('50% time · 50% progress')).toBeVisible();
  await expect(page.getByRole('img', { name: 'Linear easing curve' })).toBeVisible();

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.getByRole('button', { name: 'Play curve' }).click();
  await expect(page.getByRole('button', { name: 'Replay curve' })).toBeVisible();
});

test('the CSS power3 curve tracks the GSAP and scroll easing throughout the motion', async ({
  page,
}) => {
  await page.goto('/');
  const times = [0, 0.025, 0.05, 0.125, 0.25, 0.36, 0.5, 0.675, 0.75, 0.88, 0.97, 1];
  const css = await page.evaluate((times) => {
    const easing = getComputedStyle(document.documentElement)
      .getPropertyValue('--ease-power3-out')
      .trim();
    const animation = document.createElement('span').animate([{ opacity: 0 }, { opacity: 1 }], {
      easing,
      duration: 1000,
      fill: 'both',
    });
    animation.pause();
    const progress = times.map((time) => {
      animation.currentTime = time * 1000;
      return animation.effect!.getComputedTiming().progress!;
    });
    animation.cancel();
    return progress;
  }, times);
  const ease = gsap.parseEase(timeline.ease);
  for (const [i, time] of times.entries()) {
    expect(ease(time)).toBeCloseTo(power3Out(time), 8);
    expect(Math.abs(css[i] - ease(time))).toBeLessThan(0.004);
  }
});

test('the Storybook shell and site metadata read the same palette', async ({ page }) => {
  const names = [
    '--ink',
    '--blue',
    '--paper',
    '--panel',
    '--ui-border',
    '--muted',
    '--frame-radius',
  ];
  const colors = () =>
    page.evaluate((tokens) => {
      const style = getComputedStyle(document.documentElement);
      return tokens.map((name) => style.getPropertyValue(name).trim());
    }, names);
  await page.goto('/');
  const production = await colors();
  await expect(page.locator('meta[name=theme-color]')).toHaveAttribute('content', production[2]);
  await page.goto('/storybook/?path=/story/foundations--overview');
  await expect(page.getByRole('link', { name: 'luma design system' })).toBeVisible();
  expect(await colors()).toEqual(production);
  await page.goto(story('foundations--typography'));
  await expect(page.getByRole('region', { name: 'Landing typography specimen' })).toBeVisible();
  expect(await colors()).toEqual(production);
});

test('typography and color examples render the actual hierarchy and status colors', async ({
  page,
}) => {
  await page.goto(story('foundations--typography'));
  const specimen = page.getByRole('region', { name: 'Landing typography specimen' });
  await expect(specimen.getByRole('heading').locator('strong')).toHaveCSS('font-weight', '500');
  await expect(specimen.locator('h2')).toHaveCSS('font-weight', '300');
  await expect(specimen.locator('p').first()).toHaveCSS('font-weight', '400');
  await expect(page.getByText('npm install -g @luma/cli')).toHaveCSS(
    'font-family',
    /TT Norms Pro Mono/,
  );
  await page.goto(story('foundations--color'));
  const review = page.getByRole('region', { name: 'Color in the workspace' });
  await expect(review.getByRole('status')).toHaveText('Idle and wake passed');
  await expect(review.locator('.palette-lines code').last()).toHaveCSS(
    'background-color',
    'rgb(12, 26, 22)',
  );
});

test('the entrance study visits Plan and the tools before replaying the actual opening', async ({
  page,
}) => {
  await page.goto(story('foundations-motion--opening-and-chapters'));
  const specimen = page.frameLocator('iframe[title="Luma landing page"]');
  const scene = specimen.locator('.showcase');
  await expect(scene).toHaveAttribute('data-intro', 'true');
  await expect(scene).toHaveAttribute('data-opening', 'done');
  await page.getByRole('button', { name: 'Continue to Plan' }).click();
  await expect(scene).toHaveAttribute('data-intro', 'false');
  await expect(specimen.locator('[data-route=plan]')).toBeVisible();
  await page.getByRole('button', { name: 'Skip to tools' }).click();
  await expect(specimen.getByRole('heading', { name: 'Developer tools' })).toBeInViewport();
  await page.getByRole('button', { name: 'Replay opening' }).click();
  await expect(scene).toHaveAttribute('data-intro', 'true');
});

test('motion examples keep the reel inside its specimen and show the check sequence', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto(story('foundations-motion--tokens'));
  const reel = page.getByRole('group', { name: 'Illustrative customer logos' });
  await expect(reel).toBeVisible();
  expect(
    await reel.evaluate((node) => {
      const box = node.getBoundingClientRect();
      const parent = node.parentElement!.getBoundingClientRect();
      return box.left >= parent.left && box.right <= parent.right && box.bottom <= parent.bottom;
    }),
  ).toBe(true);
  await page.getByRole('button', { name: 'Run checks' }).click();
  await expect(page.getByText('Testing idle draws')).toBeVisible();
  await expect(page.getByText('Idle and wake passed')).toBeVisible();
});
