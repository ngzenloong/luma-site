import { expect, test, type Locator } from '@playwright/test';

const sections = [
  'Brand',
  'Experiences',
  'Agent workflow',
  'Governance',
  'Foundations',
  'Components',
  'Patterns',
];

const preview = (id: string) => '/storybook/iframe.html?viewMode=story&id=' + id;

test('every published story renders and its internal links resolve', async ({ page, request }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 390, height: 844 });
  const { entries } = await (await request.get('/storybook/index.json')).json();
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('response', (response) => {
    if (response.status() >= 400 && response.request().resourceType() === 'script')
      errors.push(response.url());
  });
  for (const id of Object.keys(entries)) {
    if (entries[id].type !== 'story') continue;
    await page.goto(preview(id), { waitUntil: 'domcontentloaded' });
    const root = page.locator('#storybook-root');
    await expect(root.locator(':scope > *').first(), id).toBeAttached();
    await page.evaluate(() => document.fonts.ready);
    expect(errors, id).toEqual([]);
    expect(
      await page.evaluate(() => document.body.scrollWidth - innerWidth),
      id,
    ).toBeLessThanOrEqual(1);
    const destinations = await root.locator('a[href]').evaluateAll((links) =>
      links.flatMap((link) => {
        const url = new URL((link as HTMLAnchorElement).href);
        const target =
          url.searchParams.get('path')?.replace(/^\/story\//, '') ?? url.searchParams.get('id');
        return url.origin === location.origin && target ? [target] : [];
      }),
    );
    for (const target of destinations) expect(entries[target], id + ' → ' + target).toBeDefined();
  }
});

test('the overview opens first and links to each top-level section', async ({ page }) => {
  // Storybook virtualizes rows below the viewport.
  await page.setViewportSize({ width: 1440, height: 1650 });
  await page.goto('/storybook/');
  await expect(page).toHaveURL(/path=\/story\/overview--overview/);
  for (const name of sections) {
    await expect(page.getByRole('row', { name, exact: true })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  }
  const frame = page.frameLocator('#storybook-preview-iframe');
  const directory = frame.getByRole('navigation', { name: 'Design system' });
  await expect(directory.getByRole('heading')).toHaveText(sections);
  await directory.getByRole('link', { name: 'Link', exact: true }).click();
  await expect(page).toHaveURL(/components-link--external$/);
  await page.getByRole('link', { name: 'luma design system' }).click();
  await expect(directory).toBeVisible();
});

for (const updated of [true, false]) {
  test(
    updated
      ? 'an old Storybook tab recovers the requested story after deployment'
      : 'a missing module in the same build stays visible without a reload loop',
    async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 1650 });
      let loads = 0;
      await page.route('**/storybook/iframe.html*', async (route) => {
        if (!route.request().isNavigationRequest()) return route.continue();
        loads++;
        if (!updated || loads > 1) return route.continue();
        const response = await route.fetch();
        // Give the open tab a different module URL without building Storybook twice.
        const body = (await response.text()).replace(/(src="[^"]+\.js)"/g, '$1?previous"');
        await route.fulfill({ response, body });
      });
      await page.route('**/storybook/assets/Field.stories-*.js', (route) =>
        loads === 1 ? route.fulfill({ status: 404 }) : route.continue(),
      );
      const preview = page.frameLocator('#storybook-preview-iframe');
      await page.goto('/storybook/?path=/story/overview--overview');
      await expect(preview.getByRole('navigation', { name: 'Design system' })).toBeVisible();
      await page.getByRole('row', { name: 'Text field', exact: true }).click();
      await page.getByRole('row', { name: 'Single line', exact: true }).click();
      await expect(page).toHaveURL(/components-text-field--labeled/);
      if (updated) {
        await expect(preview.getByRole('textbox', { name: 'Button label' })).toBeVisible();
        expect(loads).toBe(2);
      } else {
        await expect(
          preview.getByText(/Failed to fetch dynamically imported module/).first(),
        ).toBeVisible();
        expect(loads).toBe(1);
      }
    },
  );
}

test('button feedback records input without putting the demo counter in the code sample', async ({
  page,
}) => {
  await page.goto('/storybook/?path=/story/components-button--primary');
  const story = page.frameLocator('#storybook-preview-iframe');
  const button = story.getByRole('button', { name: 'Approve changes' });
  await button.click();
  await expect(story.getByRole('status')).toContainText('mouse · 1');
  await button.press('Enter');
  await expect(story.getByRole('status')).toContainText('keyboard · 2');
  await page.getByRole('tab', { name: 'Code', exact: true }).click();
  const code = page.getByRole('tabpanel');
  await expect(code).toContainText('label="Approve changes"');
  await expect(code).toContainText('onPress=');
  await expect(code).not.toContainText('<output');
  await page.getByRole('tab', { name: /^Actions/ }).click();
  await expect(page.getByRole('tabpanel')).toContainText('onPress');
});

test('Link stories bind real props to controls, preview, code and press events', async ({
  page,
}) => {
  const story = page.frameLocator('#storybook-preview-iframe');
  const panel = page.getByRole('tabpanel');
  for (const kind of ['external', 'internal', 'download'] as const) {
    await page.goto('/storybook/?path=/story/components-link--' + kind);
    const link = story.getByRole('link');
    await expect(link).toHaveCount(1);
    await page.getByRole('tab', { name: /^Controls/ }).click();
    const direction = panel.getByText('up', { exact: true });
    if (kind === 'internal') {
      await expect(link.locator('svg')).toHaveAttribute('data-icon', 'arrow');
      await direction.click();
      await expect(link.locator('svg')).toHaveAttribute('data-icon', 'up');
    } else {
      await expect(direction).toHaveCount(0);
      await expect(link.locator('svg')).toHaveCount(0);
    }
    const label = 'Sample ' + kind;
    const href = {
      external: 'https://www.pomona.edu/',
      internal: '#top',
      download: './skills/luma-light-forms.zip',
    }[kind];
    await panel.locator('[name=label]').fill(label);
    await expect(link).toHaveText(label);
    const destination = panel.locator('[name=href]');
    await destination.fill(href);
    await destination.press('Tab');
    await expect(link).toHaveAttribute('href', href);
    await page.getByRole('tab', { name: 'Code', exact: true }).click();
    await expect(panel).toContainText('kind="' + kind + '"');
    if (kind === 'internal') await expect(panel).toContainText('direction="up"');
    await expect(panel).toContainText(label);
    await expect(panel).toContainText(href);
  }
  await page.getByRole('tab', { name: 'Actions', exact: true }).click();
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    story.getByRole('link').click(),
  ]);
  expect(file.suggestedFilename()).toBe('luma-light-forms.zip');
  await expect(panel).toContainText('onPress');
});

test('external link variants round-trip in one story without stale props or lost labels', async ({
  page,
}) => {
  const panel = page.getByRole('tabpanel');
  const controls = page.getByRole('tab', { name: /^Controls/ });
  const link = page.frameLocator('#storybook-preview-iframe').getByRole('link');
  await page.goto('/storybook/?path=/story/components-link--external');
  await controls.click();
  const choose = (value: string) => panel.getByText(value, { exact: true }).click();
  const label = 'Design profile';
  await panel.locator('[name=label]').fill(label);
  const href = await link.getAttribute('href');
  expect(href).toBeTruthy();
  for (const variant of ['icon', 'text', 'primary', 'secondary', 'icon', 'text'] as const) {
    await choose(variant);
    const button = variant === 'primary' || variant === 'secondary';
    const icon = variant === 'icon';
    await expect(panel.getByText('lg', { exact: true })).toHaveCount(button ? 1 : 0);
    await expect(panel.getByText('end', { exact: true })).toHaveCount(icon ? 1 : 0);
    if (button) {
      await choose('lg');
      await expect(link).toHaveAttribute('data-variant', variant);
      await expect(link).toHaveAttribute('data-size', 'lg');
    }
    if (icon) {
      await choose('end');
      await expect(link.locator('svg')).toHaveAttribute('data-icon', 'linkedin');
      await expect(link).toHaveAttribute('data-align', 'end');
    } else {
      await expect(link.locator('svg')).toHaveCount(0);
      await expect(link).toHaveText(label);
    }
    if (variant === 'text') await expect(link).toHaveCSS('text-decoration-line', 'underline');
    await expect(link).toHaveAccessibleName(label);
    await expect(link).toHaveAttribute('href', href!);
    await expect(link).toHaveAttribute('target', '_blank');
    await page.getByRole('tab', { name: 'Code', exact: true }).click();
    await expect(panel).toContainText('variant="' + variant + '"');
    for (const [prop, value] of Object.entries({
      icon: icon ? 'linkedin' : null,
      align: icon ? 'end' : null,
      size: button ? 'lg' : null,
    })) {
      if (value) await expect(panel).toContainText(prop + '="' + value + '"');
      else await expect(panel).not.toContainText(prop + '=');
    }
    await controls.click();
  }
});

test('Bot only offers active for participants and speakers, including after a size change', async ({
  page,
}) => {
  await page.goto('/storybook/?path=/story/product-bot--participant');
  const preview = page.frameLocator('#storybook-preview-iframe').locator('.bot-slot');
  const panel = page.getByRole('tabpanel');
  const controls = page.getByRole('tab', { name: /^Controls/ });
  await expect(preview).toHaveAttribute('data-active', 'true');
  for (const size of ['rail', 'speaker', 'message', 'participant']) {
    await controls.click();
    await panel.locator('#control-size').selectOption({ label: size });
    await expect(preview).toHaveAttribute('data-size', size);
    const supportsActive = size === 'participant' || size === 'speaker';
    await expect(panel.getByText('active', { exact: true })).toHaveCount(supportsActive ? 1 : 0);
    await page.getByRole('tab', { name: 'Code', exact: true }).click();
    await expect(panel).toContainText('size="' + size + '"');
    if (supportsActive) await expect(panel).toContainText('active={false}');
    else await expect(panel).not.toContainText('active=');
  }
});

test('the catalog puts Overview first and groups examples by purpose', async ({ request }) => {
  const response = await request.get('/storybook/index.json');
  expect(response.ok()).toBe(true);
  const { entries }: { entries: Record<string, { title: string }> } = await response.json();
  const catalog = new Set(Object.values(entries).map(({ title }) => title.split('/')[0]));
  expect([...catalog]).toEqual(['Overview', ...sections]);
  for (const id of ['identity', 'agent-signatures', 'studies', 'experience-design', 'rhythm']) {
    expect(entries['foundations-brand--' + id].title).toBe('Brand');
  }
  expect(entries['foundations--overview'].title).toBe('Foundations');
  expect(entries['foundations-motion--easing-curves'].title).toBe('Foundations/Motion');
  for (const kind of ['external', 'internal', 'download'])
    expect(entries['components-link--' + kind].title).toBe('Components/Link');
  expect(entries['components-button--service'].title).toBe('Components/Button');
  expect(entries['components-field--message'].title).toBe('Patterns/Input flows');
  expect(entries['product-workbench--team-chat'].title).toBe('Experiences/Workbench');
  expect(entries['site--tour'].title).toBe('Experiences/Landing page');
  expect(entries['content--editor'].title).toBe('Agent workflow/Copy editor');
});

test('output tabs support keyboard navigation and label the visible document', async ({ page }) => {
  await page.goto('/#build');
  const tabs = page.getByRole('tablist', { name: 'Output views' });
  const preview = tabs.getByRole('tab', { name: 'Preview' });
  await preview.click();
  for (const [key, name] of [
    ['ArrowRight', 'Code'],
    ['End', 'PR'],
    ['Home', 'Preview'],
    ['ArrowLeft', 'PR'],
  ]) {
    await page.keyboard.press(key);
    const tab = tabs.getByRole('tab', { selected: true });
    await expect(tab).toHaveAccessibleName(name);
    await expect(tab).toBeFocused();
    const panel = page.getByRole('tabpanel', { name });
    await expect(panel).toBeVisible();
    await expect(tab).toHaveAttribute('aria-controls', (await panel.getAttribute('id'))!);
    await expect(panel).toHaveAttribute('aria-labelledby', (await tab.getAttribute('id'))!);
  }
  await page.goto('/storybook/iframe.html?viewMode=story&id=components-view-switcher--navigation');
  const nav = page.getByRole('navigation', { name: 'Workspace chapters' });
  await nav.getByRole('button', { name: 'Review' }).click();
  await expect(nav.locator('[aria-current=step]')).toHaveText('Review');
});

test('switching views keeps one selection per group by pointer and keyboard', async ({ page }) => {
  for (const [id, groupName, name] of [
    ['compact-tabs', 'Compare versions', 'After'],
    ['compact-navigation', 'Workspace pane', 'Output'],
    ['segmented', 'Mobile views', 'Dashboard'],
    ['filter', 'Example viewport', 'Phone'],
  ]) {
    await page.goto(preview('components-view-switcher--' + id));
    const group = page.getByRole('group', { name: groupName });
    const choice = group.getByRole('button', { name });
    await choice.click();
    await expect(group.getByRole('button', { pressed: true })).toHaveText(name);
    // Pointer activation does not move keyboard focus on every platform.
    await group.getByRole('button').first().press('Space');
    await expect(group.getByRole('button', { pressed: true })).toBeFocused();
    await expect(choice).toHaveAttribute('aria-pressed', 'false');
  }
});

test('plan answers share appearance and keep selection on pointer and keyboard input', async ({
  page,
}) => {
  await page.goto(preview('product-workbench--decisions'));
  const live = page.getByRole('button', { name: 'Halo', exact: true });
  await expect(live).toHaveAttribute('aria-pressed', 'true');
  await page.evaluate(() => document.fonts.ready);
  const expected = await appearance(live);
  await page.goto(preview('components-choice--with-preview'));
  const single = page.getByRole('button', { name: 'Halo' });
  await expect.poll(() => appearance(single)).toEqual(expected);
  await single.click();
  await expect(single).toHaveAttribute('aria-pressed', 'false');
  await page.goto(preview('components-field--plan-answers'));
  const art = page.getByRole('group', { name: 'Artwork' });
  const selected = art.getByRole('button', { pressed: true });
  await expect(selected).toHaveText('Halo');
  await page.evaluate(() => document.fonts.ready);
  await expect.poll(() => appearance(selected)).toEqual(expected);
  await art.getByRole('button', { name: 'Prism' }).click();
  await expect(selected).toHaveText('Prism');
  await expect(page.getByRole('figure')).toContainText('Prism');
  await expect(page.locator('main pre')).toContainText('Open with Prism');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Space');
  await expect(selected).toHaveText('Flare');
  await expect(
    page.getByRole('group', { name: 'Motion' }).getByRole('button', { pressed: true }),
  ).toHaveText('Follow');
  await page.getByRole('button', { name: 'Refract' }).click();
  await expect(page.locator('main pre')).toContainText('Refract');
  await expect(page.getByRole('figure')).toContainText('Drag sideways');
});

test('the site and workspace comparison uses the live controls at each scale', async ({
  page,
  context,
}) => {
  const live = await context.newPage();
  await live.goto('/#review');
  await page.goto(preview('brand-surfaces--across-surfaces'));
  const pair = page.getByRole('region', { name: 'Compare actions' });
  const link = pair.getByRole('link', { name: 'Design system', exact: true });
  const approve = pair.getByRole('button', { name: 'Approve changes' });
  const site = live
    .getByRole('navigation', { name: 'Project', exact: true })
    .getByRole('link', { name: 'Design system' });
  const review = live
    .locator('[data-route=review]')
    .getByRole('button', { name: 'Approve changes' });
  for (const action of [approve, review]) await expect(action).toBeEnabled({ timeout: 10000 });
  await expect(link).toHaveAttribute('target', '_blank');
  for (const [scale, width] of [
    ['Desktop', 1440],
    ['Tablet', 820],
    ['Phone', 390],
  ] as const) {
    await live.setViewportSize({ width, height: 900 });
    await pair.getByRole('button', { name: scale, exact: true }).click();
    await expect(live.locator('.showcase')).toHaveAttribute(
      'data-layout',
      width === 1440 ? 'tour' : 'page',
    );
    for (const [sample, production, caption] of [
      [link, site, 'Landing page'],
      [approve, review, 'Workspace'],
    ] as const) {
      const actual = await appearance(production);
      await expect.poll(() => appearance(sample)).toEqual(actual);
      await expect(pair.getByRole('figure').filter({ hasText: caption })).toContainText(
        actual.height + 'px high',
      );
    }
  }
  await approve.click();
  await expect(pair.getByRole('button', { name: 'Approved', exact: true })).toBeDisabled();
  await pair.getByRole('button', { name: 'Run checks' }).click();
  await expect(approve).toBeDisabled();
  await expect(approve).toBeEnabled({ timeout: 10000 });
  await pair.getByRole('button', { name: 'Inspect shared tokens' }).click();
  await expect(pair.getByText('--radius', { exact: true })).toBeVisible();
});

test('phone examples keep labels clear of their notes and follow the selected speaker', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto(preview('brand-surfaces--across-surfaces'));
  await page.evaluate(() => document.fonts.ready);
  for (const item of await page.locator('.surface-actions figure').all()) {
    const box = await item.locator('p').boundingBox();
    for (const element of await item.locator('figcaption,button').all()) {
      const heading = (await element.boundingBox())!;
      expect(heading.y + heading.height).toBeLessThanOrEqual(box!.y);
    }
  }
  await page.getByRole('button', { name: /Inspect QA/ }).click();
  await expect(page.getByText('Team call · Bloom')).toBeVisible();
  await expect(page.getByText(/cozy in here/)).toBeVisible();
});

test('switching control scales keeps the draft while the available space sets the layout', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1350, height: 900 });
  await page.goto(preview('foundations-responsive-scale--desktop'));
  const draft = page.getByRole('textbox', { name: 'Message the team' });
  await draft.fill('Try a new opening');
  const picker = page.getByRole('group', { name: 'Workspace scale' });
  for (const size of ['Phone', 'Tablet', 'Desktop']) {
    await picker.getByRole('button', { name: size }).click();
    await expect(draft).toHaveValue('Try a new opening');
    await expect(page.locator('.crew')).toHaveCSS(
      'flex-direction',
      size === 'Phone' ? 'row' : 'column',
    );
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByText(/agent list sits above/)).toBeVisible();
  await expect(draft).toHaveValue('Try a new opening');
});

test('the same workspace draft follows a visitor between product and marketing actions', async ({
  page,
}) => {
  await page.goto(preview('brand-surfaces--across-surfaces'));
  const actions = page.getByRole('button', { name: 'Try luma' });
  const dialog = page.getByRole('dialog');
  const draft = dialog.getByRole('textbox', { name: 'Message the team' });
  await actions.first().click();
  await draft.fill('Keep this draft');
  await page.keyboard.press('Escape');
  await expect(actions.first()).toBeFocused();
  await actions.last().click();
  await expect(draft).toHaveValue('Keep this draft');
});

test('the labeled field exposes the editor validation state and can recover', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(preview('components-text-field--labeled'));
  const input = page.getByRole('textbox', { name: 'Button label' });
  await input.fill('Try luma');
  await expect(input).toHaveValue('Try luma');
  const width = (await input.boundingBox())!.width;
  await page.goto(preview('components-text-field--multiline'));
  const description = page.getByRole('textbox', { name: 'Description' });
  await expect(description).toBeVisible();
  expect((await description.boundingBox())!.width).toEqual(width);
  await page.goto('/storybook/?path=/story/components-text-field--invalid');
  const story = page.frameLocator('#storybook-preview-iframe');
  const invalid = story.getByRole('textbox');
  await expect(invalid).toHaveAttribute('aria-invalid', 'true');
  await expect(story.getByText('Enter a button label.')).toBeVisible();
  await invalid.fill('Try luma');
  await expect(invalid).not.toHaveAttribute('aria-invalid', 'true');
  await invalid.clear();
  await expect(invalid).toHaveAttribute('aria-invalid', 'true');
  await page.getByRole('button', { name: 'Open addon panel' }).click();
  await page.getByRole('tab', { name: /^Controls/ }).click();
  await page.locator('[name=error]').fill('');
  await expect(invalid).not.toHaveAttribute('aria-invalid', 'true');
});

async function expectFlushTabs(views: Locator) {
  await expect(views).toBeVisible();
  const positions = await views.evaluate((root) => {
    const bar = root.getBoundingClientRect();
    const buttons = Array.from(root.querySelectorAll<HTMLElement>('[role=tab]'));
    const boxes = buttons.map((button) => button.getBoundingClientRect());
    return {
      left: boxes[0].left - bar.left,
      endPadding: getComputedStyle(root).paddingInlineEnd,
      unused: bar.right - boxes.at(-1)!.right,
      extraWidth: buttons.map((button, index) => {
        const text = document.createRange();
        text.selectNodeContents(button);
        const style = getComputedStyle(button);
        const content =
          text.getBoundingClientRect().width +
          parseFloat(style.paddingInlineStart) +
          parseFloat(style.paddingInlineEnd) +
          parseFloat(style.borderInlineEndWidth);
        return boxes[index].width - Math.max(content, parseFloat(style.minWidth) || 0);
      }),
      gaps: boxes.slice(1).map((box, i) => box.left - boxes[i].right),
      clipped: buttons.some((button) => button.scrollWidth > button.clientWidth),
      lastBorder: getComputedStyle(buttons.at(-1)!).borderInlineEndWidth,
    };
  });
  expect(positions.left).toBeCloseTo(0, 1);
  expect(positions.endPadding).toBe('0px');
  expect(positions.unused).toBeGreaterThan(0);
  for (const extra of positions.extraWidth) expect(Math.abs(extra)).toBeLessThan(1);
  // Gecko reports fractional coordinates for adjacent edges.
  for (const gap of positions.gaps) expect(Math.abs(gap)).toBeLessThan(0.01);
  expect(positions.clipped).toBe(false);
  expect(positions.lastBorder).toBe('0px');
}

test('workspace tabs start flush and fit their labels in the workbench and Storybook', async ({
  page,
}) => {
  for (const [width, height] of [
    [1440, 900],
    [1280, 640],
    [820, 1080],
    [390, 844],
    [320, 640],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto('/#build');
    const views = page.locator('[data-route=build]').getByRole('tablist', { name: 'Output views' });
    await expectFlushTabs(views);
    await page.goto(preview('components-view-switcher--selection'));
    const example = page.getByRole('tablist', { name: 'Output views' });
    await expectFlushTabs(example);
    await example.getByRole('tab', { name: 'Code' }).click();
    await page.keyboard.press('ArrowLeft');
    const first = example.getByRole('tab', { name: 'Preview' });
    await expect(first).toBeFocused();
    await expect(first).toHaveCSS('outline-style', 'solid');
    expect(
      await first.evaluate((node) => {
        const style = getComputedStyle(node);
        return parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);
      }),
    ).toBeLessThanOrEqual(0);
  }
});

async function appearance(control: Locator) {
  return control.evaluate((element) => {
    const style = getComputedStyle(element);
    const { height } = element.getBoundingClientRect();
    const before = getComputedStyle(element, '::before');
    const icon = element.querySelector('svg');
    const label = element.querySelector('[data-control-label]');
    return {
      height,
      display: style.display,
      alignItems: style.alignItems,
      font: [
        style.fontFamily,
        style.fontSize,
        style.fontWeight,
        style.letterSpacing,
        style.lineHeight,
      ],
      color: style.color,
      background: style.backgroundColor,
      radius: style.borderRadius,
      gap: style.columnGap,
      whiteSpace: style.whiteSpace,
      mark: [before.content, before.width, before.height, before.backgroundColor],
      icon: icon ? [getComputedStyle(icon).width, getComputedStyle(icon).height] : null,
      label: label
        ? [
            label.textContent,
            style.paddingBlockStart,
            style.paddingBlockEnd,
            label.getBoundingClientRect().height,
          ]
        : null,
    };
  });
}

async function labelInk(control: Locator) {
  return control.locator('[data-control-label]').evaluate((label) => {
    const run = label.querySelector('.control-label-run')!;
    const style = getComputedStyle(run);
    const context = document.createElement('canvas').getContext('2d')!;
    context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const { actualBoundingBoxAscent: ascent, actualBoundingBoxDescent: descent } =
      context.measureText(run.textContent!);
    const baseline = run.lastElementChild!.getBoundingClientRect().top;
    const center = baseline + (descent - ascent) / 2;
    const mark = label.parentElement!.querySelector('svg, .status-spinner') ?? label.parentElement!;
    const box = mark.getBoundingClientRect();
    return {
      height: label.getBoundingClientRect().height,
      inkHeight: ascent + descent,
      descent,
      centerError: Math.abs(center - (box.top + box.height / 2)),
      controlHeight: label.parentElement!.getBoundingClientRect().height,
    };
  });
}

test('the hero button and docs link share an outline box and optically centered text', async ({
  page,
}) => {
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const download = page.getByRole('button', { name: 'Download for Mac (preview)' });
  const docs = page.getByRole('link', { name: 'Read docs' });
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    for (const control of [download, docs]) {
      await control.hover();
      await expect(control).toHaveCSS('box-shadow', 'none');
      const ink = await labelInk(control);
      expect(ink.centerError).toBeLessThan(0.1);
    }
  }
  const [overview] = await Promise.all([page.waitForEvent('popup'), docs.click()]);
  await expect(overview).toHaveURL(/\/storybook\/\?path=\/story\/overview--overview$/);
  await expect(
    overview.frameLocator('#storybook-preview-iframe').locator('#storybook-root'),
  ).not.toBeEmpty();
  await overview.close();
});

test('Try luma uses the shared service button in the header and mobile menu', async ({
  page,
  context,
}) => {
  const specimen = await context.newPage();
  await page.goto('/#review');
  await page.evaluate(() => document.fonts.ready);

  const reply = page.locator('.delivery button[aria-haspopup=dialog]');
  await expect(reply).toHaveAttribute('data-ui', 'btn');
  await expect(reply).toHaveAttribute('data-variant', 'ghost');

  await specimen.goto(preview('components-button--service'));
  const sample = specimen.getByRole('button', { name: 'Try luma' });
  const header = page.locator('.site-header').getByRole('button', { name: 'Try luma' });
  for (const button of [header, sample]) {
    await expect(button).toHaveAttribute('data-ui', 'btn');
    await expect(button).toHaveAttribute('data-variant', 'service');
    await expect(button).toHaveAttribute('data-service-status', 'running');
    await expect(button).toHaveAccessibleDescription('Service running');
    await expect(button.locator('svg')).toHaveCount(0);
  }
  await specimen.evaluate(() => document.fonts.ready);
  await expect.poll(() => appearance(sample)).toEqual(await appearance(header));
  const runningMark = (await appearance(sample)).mark;
  expect(runningMark).toEqual(['""', '6px', '6px', 'rgb(136, 219, 172)']);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  const menu = page.getByRole('dialog', { name: 'Product chapters' });
  const mobileEntry = menu.getByRole('button', { name: 'Try luma' });
  await expect(mobileEntry).toBeVisible();
  await expect(mobileEntry).toHaveAttribute('data-variant', 'service');
  await expect(mobileEntry).toHaveAccessibleDescription('Service running');
  expect((await appearance(mobileEntry)).mark).toEqual(runningMark);
});

test('the three published button stories match the actual Review actions', async ({
  page,
  context,
}) => {
  const specimen = await context.newPage();
  for (const [width, height] of [
    [1440, 900],
    [820, 1080],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await specimen.setViewportSize({ width, height });
    await page.goto('/#review');
    const actions = page.locator('[data-route=review] .test-run');
    await expect(actions.getByRole('button', { name: 'Approve changes' })).toBeEnabled({
      timeout: 10000,
    });
    await expect(
      page.locator('[data-route=review] [data-ui=view-switcher][data-variant=tabs] [role=tab] svg'),
    ).toHaveCount(0);
    await page.evaluate(() => document.fonts.ready);

    for (const [variant, label] of [
      ['primary', 'Approve changes'],
      ['secondary', 'Run checks'],
      ['ghost', 'Run history'],
    ]) {
      const live = actions.getByRole('button', { name: label });
      await specimen.goto(preview('components-button--' + variant));
      await specimen.evaluate(() => document.fonts.ready);
      const sample = specimen.getByRole('button', { name: label });
      await expect(sample).toHaveAttribute('data-variant', variant);
      await expect(live).toHaveAttribute('data-variant', variant);
      await expect(live.locator('svg')).toHaveCount(0);
      await expect(sample.locator('svg')).toHaveCount(0);
      const styles = await appearance(live);
      await expect
        .poll(() => appearance(sample), { message: variant + ' at ' + width })
        .toEqual(styles);
      const [, paddingStart, paddingEnd] = styles.label!;
      expect(paddingStart).toBe(paddingEnd);
      const ink = await labelInk(live);
      expect(ink.height).toBeCloseTo(ink.inkHeight, 1);
      expect(ink.centerError).toBeLessThan(0.1);
    }
  }
});

test('status labels use the drawn letters for height while the status row stays stable', async ({
  page,
}) => {
  const status = page.locator('[data-ui=status]');
  async function inspect(story: string, label: string) {
    await page.goto(preview(story));
    await expect(status).toHaveText(label);
    await page.evaluate(() => document.fonts.ready);
    await expect.poll(async () => (await labelInk(status)).centerError).toBeLessThan(0.1);
    const ink = await labelInk(status);
    expect(ink.height).toBeCloseTo(ink.inkHeight, 1);
    return ink;
  }
  const unavailable = await inspect('components-status--unavailable', 'Renderer unavailable');
  const passed = await inspect('components-status--passed', 'Idle and wake passed');
  expect(passed.descent).toBeGreaterThan(unavailable.descent);
  expect(passed.height).toBeGreaterThan(unavailable.height);
  expect(passed.controlHeight).toBe(unavailable.controlHeight);
});

test('the existing file search closes the same way in the site and its full Storybook example', async ({
  page,
  context,
}) => {
  const specimen = await context.newPage();
  await page.goto('/#more');
  await page.locator('[data-ui=spotlight-open]').click();
  const live = page.getByRole('button', { name: 'Close search' });
  await specimen.goto(preview('components-field--file-search'));
  await specimen.locator('[data-ui=spotlight-open]').click();
  const sample = specimen.getByRole('button', { name: 'Close search' });
  for (const button of [live, sample]) {
    await expect(button).toHaveAttribute('data-ui', 'icon-button');
    await expect(button).toHaveText('');
    await expect(button.locator('svg')).toHaveAttribute('aria-hidden', 'true');
  }
  const icon = (control: Locator) =>
    control.locator('svg').evaluate((node) => {
      const style = getComputedStyle(node);
      return [style.width, style.height, node.querySelector('path')?.getAttribute('d')];
    });
  expect(await icon(sample)).toEqual(await icon(live));
  await live.click();
  await sample.click();
  await expect(page.locator('[data-ui=spotlight-open]')).toBeFocused();
  await expect(specimen.locator('[data-ui=spotlight-open]')).toBeFocused();
});

test('the same circular indicator appears for running checks and respects reduced motion', async ({
  page,
  context,
}) => {
  const specimen = await context.newPage();
  await specimen.goto(preview('components-status--running'));
  const sample = specimen.locator('[data-ui=status]');
  const spinner = sample.locator('.status-spinner');
  await expect(spinner).toHaveCSS('border-radius', '50%');
  await expect(spinner).toHaveCSS('animation-name', 'none');

  await page.goto('/#review');
  const checks = page.locator('[data-layer=active] .test-run');
  await checks.getByRole('button', { name: 'Run checks' }).click();
  const live = checks.locator('[data-ui=status][data-tone=pending]');
  await expect(live).toBeVisible();
  expect(await appearance(live)).toEqual(await appearance(sample));
  await expect(live.locator('.status-spinner')).toHaveCSS('border-radius', '50%');

  await specimen.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(spinner).toHaveCSS('animation-name', 'check-spin');
});

test('clicking the Storybook composer focuses the actual team input', async ({ page }) => {
  await page.goto(preview('components-field--message'));
  const field = page.getByRole('textbox', { name: 'Message the team' });
  const composer = page.locator('[data-ui=message]');
  await expect(composer).toBeVisible();
  const resting = await composer.evaluate((element) => getComputedStyle(element).boxShadow);
  await field.click();
  await expect(field).toBeFocused();
  await expect(field).toHaveCSS('outline-style', 'none');
  await expect(composer).not.toHaveCSS('box-shadow', resting);
  await field.fill('Check the release');
  await expect(field).toHaveValue('Check the release');
});

test('pointer selection and keyboard focus stay distinct in the live agent workspace', async ({
  page,
}) => {
  await page.goto('/');
  const app = page.locator('[data-layer=active] .guest-workspace');
  const agent = app.getByRole('button', { name: /^Inspect Design/ });
  await agent.click();
  await expect(agent).toHaveAttribute('aria-pressed', 'true');
  await expect(agent).toHaveCSS('outline-style', 'none');

  const mode = app.getByRole('combobox', { name: 'Mode', exact: true });
  const modeControl = app.locator('.composer-option').first();
  await mode.click();
  await expect(mode).toBeFocused();
  await expect(modeControl).toHaveCSS('outline-style', 'none');
  await page.keyboard.press('Escape');

  const composer = app.getByRole('textbox', { name: 'Message the team' });
  await composer.click();
  await expect(composer).toBeFocused();
  await expect(composer).toHaveCSS('outline-style', 'none');
  await page.keyboard.press('Tab');
  await expect(mode).toBeFocused();
  await expect(modeControl).toHaveCSS('outline-style', 'solid');
});

test('opening type and reel metrics follow the same viewport in Foundations and on the page', async ({
  page,
  context,
}) => {
  const specimen = await context.newPage();
  for (const [width, height] of [
    [1440, 900],
    [820, 1080],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await specimen.setViewportSize({ width, height });
    await page.goto('/');
    await page.locator('.showcase[data-layout]').waitFor();
    await page.evaluate(() => document.fonts.ready);
    for (const [story, checks] of [
      ['foundations--overview', [['.site-header .brand-type', '.kit .brand-type']]],
      [
        'foundations--typography',
        [
          ['.deck-copy h1', '.type-hero h2'],
          ['.deck-copy .lead p', '.type-hero p'],
        ],
      ],
      [
        'foundations-motion--scramble-entry',
        [
          ['.deck-copy h1', '.kit-motion h2'],
          ['.deck-copy .lead p', '.kit-motion .lead p'],
        ],
      ],
      ['foundations-motion--tokens', [['.entry-row .reel-window', '.signal-reel .reel-window']]],
    ] as const) {
      await specimen.goto(preview(story));
      for (const [liveSelector, storySelector] of checks) {
        const sample = specimen.locator(storySelector);
        await sample.waitFor();
        await specimen.evaluate(() => document.fonts.ready);
        const live = page.locator(liveSelector);
        const expected = await appearance(live);
        const actual = await appearance(sample);
        expect(actual.font, story + ' at ' + width).toEqual(expected.font);
        expect(actual.color).toBe(expected.color);
        if (liveSelector.includes('reel-window')) {
          expect(await sample.evaluate((el) => el.getBoundingClientRect().width)).toEqual(
            await live.evaluate((el) => el.getBoundingClientRect().width),
          );
          expect(actual.height).toBe(expected.height);
        }
      }
    }
  }
});

test('Example edit metadata aligns with its message on the site and in Storybook', async ({
  page,
}) => {
  for (const [width, height] of [
    [1440, 900],
    [820, 1080],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    for (const [url, scope] of [
      ['/#refine', '[data-route=refine]'],
      [preview('product-workbench--selection'), '#storybook-root'],
    ]) {
      await page.goto(url);
      await page.evaluate(() => document.fonts.ready);
      const workspace = page.locator(scope);
      const bubble = workspace.locator('.entry[data-speaker=example]');
      await bubble.waitFor({ state: 'attached' });
      if (!(await bubble.isVisible()))
        await workspace.getByRole('button', { name: 'Chat', exact: true }).click();
      await expect(bubble.locator('.context-tag')).toHaveText(/ · motion\.ts$/);
      const starts = await bubble.evaluate((node) =>
        Array.from(node.querySelectorAll('.speaker strong, :scope > p, .context-tag'), (text) => {
          const range = document.createRange();
          range.selectNodeContents(text);
          return range.getBoundingClientRect().left;
        }),
      );
      expect(starts).toHaveLength(3);
      expect(Math.max(...starts) - Math.min(...starts)).toBeLessThan(0.1);
      const agent = workspace.locator('.entry[data-speaker=design] > p').first();
      const offset = await agent.evaluate((text) => {
        const author = text.parentElement!.querySelector('.speaker strong')!;
        return text.getBoundingClientRect().left - author.getBoundingClientRect().left;
      });
      expect(offset).toBeCloseTo(0, 1);
    }
  }
});

test('toolbar, playback and agent rail match production at the same host size', async ({
  page,
  context,
}) => {
  const specimen = await context.newPage();
  for (const [width, height] of [
    [1440, 900],
    [820, 1080],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await specimen.setViewportSize({ width, height });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    const liveWorkspace = page.locator('[data-route=demo] .guest-workspace');
    await expect(liveWorkspace.locator('.crew')).toBeVisible();
    await specimen.goto(preview('components-toolbar--workspace'));
    const example = specimen.locator('.kit-workspace');
    await expect(example.locator('.crew')).toBeVisible();
    const box = (await liveWorkspace.boundingBox())!;
    await example.evaluate((node, { width, height }) => {
      node.style.width = width + 'px';
      node.style.height = height + 'px';
    }, box);
    await specimen.evaluate(() => document.fonts.ready);
    for (const selector of [
      '.window-bar',
      '.window-bar .playback-control svg',
      '.crew .bot-slot',
    ]) {
      const actual = await appearance(example.locator(selector).first());
      const expected = await appearance(liveWorkspace.locator(selector).first());
      expect(actual, selector + ' at ' + width).toEqual(expected);
    }

    await page.goto('/#more');
    const liveTool = page.locator('[data-tool-id=search] .tool-window');
    await expect(liveTool.locator('.window-bar')).toBeVisible();
    await specimen.goto(preview('components-toolbar--tool'));
    const bar = specimen.locator('.kit-mini .window-bar');
    await expect(bar).toBeVisible();
    const toolWidth = (await liveTool.boundingBox())!.width;
    await specimen.locator('.kit-mini').evaluate((node, width) => {
      node.style.maxInlineSize = 'none';
      node.style.width = width + 'px';
    }, toolWidth);
    await specimen.evaluate(() => document.fonts.ready);
    await page.evaluate(() => document.fonts.ready);
    const liveBar = liveTool.locator('.window-bar');
    expect(await appearance(bar)).toEqual(await appearance(liveBar));
    await expect(bar).toHaveCSS(
      'padding-inline-start',
      await liveBar.evaluate((node) => getComputedStyle(node).paddingInlineStart),
    );
  }
});

test('composer surface type and nested toolbar glyphs use their own component variants', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const live = page.locator('[data-route=demo] [data-ui=message]');
  const input = (root: Locator) => root.getByRole('textbox', { name: 'Message the team' });
  await expect(live).toHaveAttribute('data-surface', 'workspace');
  await expect(input(live)).toHaveCSS('font-size', '14px');
  await page.locator('.site-header').getByRole('button', { name: 'Try luma' }).click();
  const dialog = page.getByRole('dialog', { name: 'Team chat demo' });
  const composer = dialog.locator('[data-ui=message]');
  await expect(composer).toHaveAttribute('data-surface', 'dialog');
  await expect(input(composer)).toHaveCSS('font-size', '16px');
  const icons = dialog.locator('.window-bar [data-ui=icon-button]');
  await expect(icons).toHaveCount(2);
  for (const button of await icons.all()) {
    const icon = button.locator('svg').first();
    await expect(icon).toHaveCSS('width', '14px');
    await button.evaluate((node) => node.setAttribute('data-icon-size', 'lg'));
    await expect(icon).toHaveCSS('width', '18px');
  }
});

test('the chapter popover reads its positioning from the shared spacing scale', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const trigger = page.getByRole('button', { name: 'Menu', exact: true });
  const popover = page.locator('[data-ui=chapter-popover]');
  await expect(trigger).toBeVisible();
  const target = await trigger.evaluate((element) =>
    getComputedStyle(element).getPropertyValue('--target-touch').trim(),
  );
  await expect(trigger).toHaveCSS('width', target);
  await expect(trigger).toHaveCSS('height', target);
  const gap = async () => {
    const [anchor, popup] = await Promise.all([trigger.boundingBox(), popover.boundingBox()]);
    return popup!.y - (anchor!.y + anchor!.height);
  };
  await trigger.click();
  await expect(popover).toBeVisible();
  const original = await gap();
  await page.keyboard.press('Escape');
  await expect(popover).toHaveCount(0);
  await page.addStyleTag({
    content: ':root { --chapter-menu-offset: var(--space-xl); --menu-mark: 26px; }',
  });
  await trigger.click();
  await expect(popover).toBeVisible();
  await expect(trigger.locator('svg')).toHaveCSS('width', '26px');
  await expect.poll(gap).toBeCloseTo(original + 14, 0);
});
