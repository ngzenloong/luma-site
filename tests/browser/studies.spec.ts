import { test, expect } from '@playwright/test';
import { forms } from '../../src/rendering/light-forms/light-forms';
import { limits } from '../../src/content/limits';
import copy from '../../src/content/landing.json' with { type: 'json' };
const story = (id: string) => '/storybook/iframe.html?viewMode=story&id=' + id;
test('Brand connects the identity, photographs and rationale', async ({ page }) => {
  await page.goto(story('foundations-brand--identity'));
  await expect(page.locator('main h1')).toHaveText('What shape could intelligence take?');
  await expect(page.locator('.folio-sky canvas')).toHaveAttribute('data-ready', 'true');
  await expect(page.locator('.brand-forms figure')).toHaveCount(forms.length);
  const gesture = page.locator('.brand-gesture .light-surface');
  await gesture.scrollIntoViewIfNeeded();
  await expect(gesture).toHaveAttribute('data-ready', 'true');
  await expect(page.locator('.brand-signature .brand-type')).toHaveAttribute('data-blink', 'true');
  await page.goto(story('foundations-brand--studies'));
  const reference = page
    .locator('.folio-prose')
    .getByRole('link', { name: 'Church of the Light', exact: true });
  await expect(reference.locator('svg')).toHaveCount(0);
  await expect(reference).toHaveCSS('text-decoration-line', 'underline');
  await expect(reference).toHaveText('Church of the Light');
  const img = page.locator('.folio-photo img');
  await expect(img).toHaveAttribute('src', /ando.jpg/);
  await page.getByRole('button', { name: 'James Turrell' }).click();
  await expect(img).toHaveAttribute('src', /sky2.jpg/);
  await page.getByRole('button', { name: 'Cool surround' }).click();
  await expect(img).toHaveAttribute('src', /sky4.jpg/);
  await expect(page.locator('.folio-photo a').first()).toHaveAttribute('href', /04.jpg/);
  await page.getByRole('button', { name: 'Thomas Wilfred' }).click();
  await expect(page.locator('.folio-photo')).toContainText('Lumia Suite');
  await page.getByRole('button', { name: 'Vera Molnár' }).click();
  await expect(img).toHaveAttribute('src', /molnar.jpg/);
  await expect(page.locator('.folio-section h2')).toHaveText('Vera Molnár');
  await expect(page.locator('.folio-prose em')).toHaveText('Interruptions');
  await page.goto(story('foundations-brand--experience-design'));
  await expect(page.locator('main h1')).toHaveText('One thing at a time');
});
test('the layout study compares the gallery, tools and call without moving the reader', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1250, height: 1100 });
  await page.goto(story('foundations-brand--experience-design'));
  const preview = page.frameLocator('iframe[title="Luma landing page"]');
  const plan = preview.getByRole('button', { name: copy.features.plan.heading });
  const guide = preview.getByRole('complementary', { name: 'Chapter descriptions' });
  await expect(guide.getByRole('button')).toHaveCount(2);
  await plan.click();
  await expect(plan).toHaveAttribute('aria-expanded', 'true');
  await expect(guide.getByRole('button')).toHaveCount(4);
  await expect(preview.getByRole('region', { name: 'Plan conversation' })).toBeVisible();
  const task = page.getByRole('group', { name: 'Reading task' });
  const before = await page.evaluate(() => scrollY);
  await task.getByRole('button', { name: 'Tools' }).click();
  await expect(preview.getByRole('region', { name: 'Developer tools' })).toBeInViewport();
  await expect(task.getByRole('button', { pressed: true })).toHaveText('Tools');
  await task.getByRole('button', { name: 'Team call' }).click();
  const call = preview.getByRole('group', { name: 'Team call' });
  await expect(call).toBeInViewport();
  expect(await page.evaluate(() => scrollY)).toBe(before);
  await expect(task.getByRole('button', { pressed: true })).toHaveText('Team call');
  await expect(page.getByRole('link', { name: 'Open full size' })).toHaveAttribute(
    'href',
    /#team-call$/,
  );
  await call.getByRole('button', { name: 'Design', exact: true }).click();
  await expect(call).toContainText('Warm coral');
  await task.getByRole('button', { name: 'Walkthrough' }).click();
  await expect(guide.getByRole('button', { name: copy.features.cloud.heading })).toHaveAttribute(
    'aria-expanded',
    'true',
  );
  await expect(guide.getByRole('button')).toHaveCount(4);
  expect(await page.evaluate(() => scrollY)).toBe(before);
});

test('the embedded phone example scrolls independently of the essay', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(story('foundations-brand--experience-design'));
  const preview = page.frameLocator('iframe[title="Luma landing page"]');
  const build = preview.getByRole('heading', { name: copy.features.cloud.heading });
  await expect(build).toBeInViewport();
  const controls = page.getByRole('group', { name: 'Reading task' });
  await controls.getByRole('button', { name: 'Tools' }).click();
  await expect(preview.getByRole('region', { name: 'Developer tools' })).toBeInViewport();
  await controls.getByRole('button', { name: 'Team call' }).click();
  await expect(preview.getByRole('group', { name: 'Team call' })).toBeInViewport();
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await controls.getByRole('button', { name: 'Walkthrough' }).click();
  await expect(build).toBeInViewport();
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

test('a standalone workbench example can follow the Plan action', async ({ page }) => {
  await page.goto(story('product-workbench--team-chat'));
  await page.getByRole('button', { name: 'Open plan' }).click();
  await expect(page.getByRole('region', { name: 'Plan conversation' })).toBeVisible();
});

test('Bloom keeps a defined petal edge at full display size', async ({ page }) => {
  await page.goto(story('foundations-brand--agent-signatures'));
  await page.getByRole('button', { name: 'Bloom', exact: true }).click();
  const print = page.getByRole('figure', { name: 'Living Light · Bloom' }).locator('canvas');
  const edge = await print.evaluate((canvas: HTMLCanvasElement) => {
    // Cross the left edge of the upper petal. Measure contrast relative to the
    // local colors so grain and display density can vary between browsers.
    const size = canvas.width;
    const row = canvas.getContext('2d')!.getImageData(size * 0.35, size / 4, size * 0.14, 1);
    const green = row.data.filter((_, index) => index % 4 === 1);
    const contrast = green[green.length - 1] - green[0];
    const at = (level: number) => green.findIndex((v) => v >= green[0] + contrast * level);
    return { contrast, width: ((at(0.9) - at(0.1)) * canvas.clientWidth) / size };
  });
  expect(edge.contrast).toBeGreaterThan(100);
  expect(edge.width).toBeLessThanOrEqual(3);
});

test('Skills explain the design and include their source and download', async ({
  page,
  request,
}) => {
  for (const name of ['spatial-composition', 'luma-light-forms']) {
    await page.goto(story('skills--' + name));
    await page.getByRole('button', { name: 'Read SKILL.md' }).click();
    await expect(page.locator('.folio-package pre')).toContainText('name: ' + name);
    await expect(page.locator('.folio-package pre')).toHaveAttribute('lang', 'en');
    await expect(page.locator('.folio-package pre')).not.toContainText(/\p{Script=Han}/u);
    const response = await request.get('/storybook/skills/' + name + '.zip');
    expect((await response.body()).subarray(0, 2).toString()).toBe('PK');
    if (name === 'spatial-composition') {
      const influences = page.getByRole('region', { name: 'Design influences' });
      await expect(influences).toContainText('Church of the Light');
      await influences.getByRole('button', { name: 'James Turrell' }).click();
      await expect(influences).toContainText('Dividing the Light');
      await influences.getByRole('button', { name: 'Cool surround' }).click();
      await expect(influences.locator('img')).toHaveAttribute('src', /sky4.jpg/);
      await expect(
        page.getByRole('heading', { name: 'Spatial composition', exact: true }),
      ).toBeVisible();
      await expect(page.getByRole('button', { name: /^(Compare|Before|After)$/ })).toHaveCount(0);
      await expect(
        page.getByRole('link', { name: 'Explore the Brand studies' }).locator('svg'),
      ).toBeVisible();
    } else {
      await expect(page.locator('.light-specimens figure')).toHaveCount(3);
      await page.addScriptTag({ url: '/storybook/skills/luma-light-forms/scripts/forms.js' });
      const recipes = await page.evaluate(() => {
        const api = (
          window as typeof window & {
            LumaForms: {
              forms: string[];
              paint: (canvas: HTMLCanvasElement, recipe: { form: number }) => void;
            };
          }
        ).LumaForms;
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 44;
        const prints = api.forms.map((_, form) => {
          api.paint(canvas, { form });
          return canvas.toDataURL();
        });
        return { names: api.forms, unique: new Set(prints).size };
      });
      expect(recipes.names.sort()).toEqual(forms.map((item) => item.name).sort());
      expect(recipes.unique).toBe(forms.length);
      await expect(page.locator('iframe, input[type=file]')).toHaveCount(0);
      const reference = page.getByRole('region', { name: 'Design influences' });
      await expect(reference.getByRole('link', { name: 'Lumia Suite, Opus 158' })).toHaveAttribute(
        'href',
        /getty\.edu/,
      );
      await expect(page.locator('.light-specimens .light-surface')).toHaveAttribute(
        'data-ready',
        'true',
      );
      await reference.getByRole('button', { name: 'Vera Molnár' }).click();
      await expect(reference.getByRole('link', { name: 'Interruptions' })).toHaveAttribute(
        'href',
        /dam\.org/,
      );
      await expect(reference.locator('img')).toHaveAttribute('src', /molnar\.jpg/);
      await expect(page.locator('.folio-package pre')).toContainText('Thomas Wilfred');
      await expect(page.locator('.folio-package pre')).toContainText('Vera Molnár');
    }
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('link', { name: 'Download ' + name + '.zip' }).click(),
    ]);
    expect(download.suggestedFilename()).toBe(name + '.zip');
  }
});
test('Link examples navigate and download without changing the control type', async ({ page }) => {
  const link = page.locator('#storybook-root').getByRole('link');
  await page.goto(story('components-link--external'));
  await expect(link).toHaveCSS('text-decoration-line', 'underline');
  await expect(link.locator('svg')).toHaveCount(0);
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(link).toHaveAttribute('rel', /noopener/);
  await page.goto(story('components-link--download'));
  await expect(link).toHaveCSS('text-decoration-line', 'none');
  await expect(link.locator('svg')).toHaveCount(0);
  const resting = await link.evaluate((node) => getComputedStyle(node).color);
  await link.hover();
  await expect(link).not.toHaveCSS('color', resting);
  await expect(link).toHaveCSS('text-decoration-line', 'none');
  await page.mouse.move(0, 0);
  await expect(link).toHaveCSS('color', resting);
  const [download] = await Promise.all([page.waitForEvent('download'), link.click()]);
  expect(download.suggestedFilename()).toBe('spatial-composition.zip');
  await page.goto(story('components-link--internal'));
  await expect(link).toHaveCSS('text-decoration-line', 'none');
  await expect(link.locator('svg')).toHaveAttribute('data-icon', 'arrow');
  await link.press('Enter');
  await expect(page).toHaveURL(/path=\/story\/foundations-brand--identity/);
});
test('Component governance connects each decision to its live control and verification', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto(story('governance--components'));
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const testLink = page.getByRole('link', { name: 'View the test' });
  const profile = page.getByRole('link', { name: 'Zhenlong on LinkedIn' });
  await page.evaluate(() => document.fonts.ready);
  const credit = page.getByRole('link', { name: 'Zhenlong', exact: true });
  // Keyboard focus can scroll the frame. Compare positions in the document.
  const centerY = (element: Element) => {
    const box = element.getBoundingClientRect();
    return box.top + window.scrollY + box.height / 2;
  };
  const initialCredit = await credit.evaluate(centerY);
  const url = await profile.getAttribute('href');
  expect(url).toBeTruthy();
  await button('Text').press('Enter');
  await expect(profile).toHaveText('Zhenlong on LinkedIn');
  const textCredit = await credit.evaluate(centerY);
  expect(textCredit).toBeCloseTo(initialCredit, 0);
  expect(Math.abs((await profile.evaluate(centerY)) - textCredit)).toBeLessThanOrEqual(1);
  await button('Icon').click();
  await expect(profile.locator('svg')).toHaveAttribute('data-icon', 'linkedin');
  await expect(profile).toHaveAttribute('href', url!);
  await button('Show code').click();
  const diff = page.locator('#case-diff');
  await expect(diff).toContainText('inline-radio');
  const profileTest = await testLink.getAttribute('href');
  expect(profileTest).toContain('design-system.spec.ts#L');
  await button('Mobile menu').click();
  await expect(diff).toContainText('size="menu"');
  await expect(testLink).not.toHaveAttribute('href', profileTest!);
  const menu = button('Menu');
  await expect(menu).toBeVisible();
  const bounds = await menu.boundingBox();
  const mark = menu.locator('svg');
  const phoneSize = await mark.evaluate((el) => getComputedStyle(el).width);
  await button('Tablet').click();
  await expect(mark).not.toHaveCSS('width', phoneSize);
  const tabletSize = await mark.evaluate((el) => getComputedStyle(el).width);
  await expect(page.getByRole('status')).toContainText(tabletSize);
  await expect(menu).toHaveCSS('width', bounds!.width + 'px');
  await expect(menu).toHaveCSS('height', bounds!.height + 'px');
  await menu.click();
  await button('Plan').click();
  await expect(page.getByRole('figure')).toContainText('Plan');
  await button('Agent avatar').click();
  await expect(diff).toContainText('size="rail"');
  await button('Start speaking').click();
  await expect(button('Stop speaking')).toBeVisible();
  await button('Agent list').click();
  await expect(page.getByRole('button', { name: /speaking/ })).toHaveCount(0);
  await button('Speaker').click();
  await expect(button('Start speaking')).toBeVisible();
  await button('Hide code').click();
  await expect(diff).toBeHidden();
  await button('Profile link').click();
  await expect(testLink).toHaveAttribute('href', profileTest!);
});

test('Governance connects a spacing proposal to the enforced token rule', async ({ page }) => {
  await page.goto(story('governance--review'));
  await expect(page.getByRole('link', { name: 'Try the link and see the test' })).toHaveAttribute(
    'href',
    /governance--components$/,
  );
  await page.getByRole('button', { name: 'Lint', exact: true }).click();
  await expect(page.getByText(/Oxlint catches/)).toBeVisible();
  await page.getByRole('button', { name: 'Spacing', exact: true }).click();
  await page.getByRole('link', { name: 'Test the spacing rule' }).click();
  const demo = page.frameLocator('#storybook-preview-iframe');
  const verdict = demo.getByRole('status');
  const gap = demo.locator('figcaption');
  const measureGap = () => demo.locator('.spacing-figure span').evaluate((el) => el.clientWidth);
  await expect(verdict).toContainText('Blocked');
  const original = await gap.innerText();
  const initialGap = await measureGap();
  expect(initialGap).toBeGreaterThan(0);
  await demo.getByRole('slider').press('End');
  await expect(gap).not.toHaveText(original);
  expect(await measureGap()).toBeGreaterThan(initialGap);
  const enlarged = await gap.innerText();
  await demo.getByRole('button', { name: 'Fixed value' }).click();
  await expect(gap).not.toHaveText(enlarged);
  await expect(verdict).toContainText('Blocked');
  const independent = await gap.innerText();
  await demo.getByRole('button', { name: 'Spacing token' }).click();
  await expect(verdict).toContainText('Passes');
  await expect(gap).toHaveText(independent);
  expect(await measureGap()).toBe(initialGap);
  await demo.getByRole('slider').press('Home');
  await expect(gap).toHaveText(original);
});

test('Governance previews only valid headlines and resets without saving', async ({ page }) => {
  await page.goto(story('governance--copy'));
  const line = page.getByRole('textbox', { name: /First line/ });
  const preview = page.getByRole('button', { name: 'Preview headline' });
  const heading = page.getByRole('heading', { level: 2 });
  const initial = await heading.innerText();
  await expect(preview).toBeDisabled();
  const valid = 'A'.repeat(limits.heroLine);
  await line.fill(valid);
  await preview.click();
  await expect(heading).toContainText(valid);
  await line.fill(valid + 'B');
  await expect(preview).toBeDisabled();
  await expect(heading).toContainText(valid);
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(heading).toHaveText(initial);
});

test('Governance shows real chat activity without overwriting the next draft', async ({ page }) => {
  await page.goto(story('governance--chat'));
  const input = page.getByRole('textbox', { name: 'Message the team' });
  const sample = page.getByRole('button', { name: 'Load a sample' });
  await sample.click();
  await expect(input).not.toHaveValue('');
  await input.press('Enter');
  await input.fill('Keep this draft');
  const reply = page.getByRole('log').getByRole('status');
  await expect(reply).toHaveAttribute('aria-live', 'polite');
  await expect(page.getByText('Sent 1 · Replies 1 · Draft in progress')).toBeVisible();
  await expect(reply).toContainText('sound');
  await expect(input).toHaveValue('Keep this draft');
  await expect(sample).toBeDisabled();
});

test('New stories fit narrow and wide screens', async ({ page }) => {
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    for (const id of [
      'overview--overview',
      'foundations-brand--identity',
      'foundations-brand--agent-signatures',
      'foundations-brand--studies',
      'foundations-brand--experience-design',
      'skills--spatial-composition',
      'skills--luma-light-forms',
      'governance--review',
      'governance--components',
      'governance--ci',
      'governance-site-quality--site-quality',
      'governance--spacing',
      'governance--copy',
      'governance--chat',
    ]) {
      await page.goto(story(id));
      await expect(page.locator('main h1')).toBeVisible();
      await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all([...document.images].map((i) => i.decode()));
      });
      expect(
        await page.locator('main').evaluate((e) => e.scrollWidth - e.clientWidth),
        id,
      ).toBeLessThanOrEqual(1);
    }
  }
});

test('Brand owns the light studies and Foundations links only to design rules', async ({
  page,
  request,
}) => {
  await page.goto(story('foundations-brand--agent-signatures'));
  const roster = page.getByRole('group', { name: 'Light form' });
  await expect(roster.locator('[data-ui=choice] canvas')).toHaveCount(forms.length);
  await page.getByRole('button', { name: 'Paths' }).click();
  for (const { name } of forms) {
    await roster.getByRole('button', { name }).click();
    await expect(page.locator('.folio-pair h2')).toHaveText(name);
    await expect(page.locator('.drawing-source').first()).toContainText(name);
    await expect(page.locator('.drawing-source').last()).toContainText('lightGeometry');
    await expect(page.locator('.form-paths path').first()).toBeAttached();
  }
  await page.getByRole('button', { name: 'Motion', exact: true }).click();
  await expect(page.locator('.folio-pair .light-surface')).toHaveAttribute('data-ready', 'true');
  await page.goto(story('foundations--overview'));
  const links = page.getByRole('navigation', { name: 'Foundations' }).getByRole('link');
  await expect(links).toHaveCount(6);
  const { entries } = await (await request.get('/storybook/index.json')).json();
  for (const link of await links.all()) {
    const id = (await link.getAttribute('href'))!.split('/story/')[1];
    expect(entries[id].title).toMatch(/^Foundations(\/|$)/);
  }
});
