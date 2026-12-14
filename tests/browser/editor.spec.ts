import { expect, test as base, type Page } from '@playwright/test';
import { mkdtemp, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { preview } from 'vite';
import { editorConfig } from '../../src/content/editor/editor.config';
import copy from '../../src/content/landing.json' with { type: 'json' };

type Editor = { url: string; directory: string; file: string };

const test = base.extend<{ editor: Editor }>({
  editor: async ({ baseURL }, runTest) => {
    const directory = await mkdtemp(join(tmpdir(), 'luma-editor-'));
    const file = join(directory, 'landing.json');
    let server: Awaited<ReturnType<typeof preview>> | undefined;
    try {
      await writeFile(file, JSON.stringify(copy));
      server = await preview({
        ...editorConfig(file, 0),
        root: directory,
        configFile: false,
        envDir: false,
        build: { outDir: resolve('out/storybook') },
      });
      const address = server.httpServer.address();
      if (
        !address ||
        typeof address === 'string' ||
        address.address !== '127.0.0.1' ||
        address.port === 6010
      )
        throw new Error('Expected an isolated editor on an ephemeral loopback port.');
      const url =
        'http://127.0.0.1:' +
        address.port +
        '/iframe.html?id=content--editor&viewMode=story&localEditor=1';
      expect(new URL(url).origin).not.toBe(baseURL);
      await runTest({ url, directory, file });
    } finally {
      await server?.close();
      await rm(directory, { recursive: true, force: true });
    }
  },
});

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const headline = (page: Page) => page.getByRole('textbox', { name: 'Headline, first line' });
const savedCopy = async ({ file }: Editor) => JSON.parse(await readFile(file, 'utf8'));

test('preview and revert use the draft without navigating away or writing to disk', async ({
  page,
  editor,
}) => {
  await page.goto(editor.url);
  await expect(button(page, 'Save locally')).toBeVisible();
  await headline(page).fill('x'.repeat(27));
  await expect(button(page, 'Save locally')).toBeDisabled();
  await expect(button(page, 'Preview site')).toBeDisabled();
  await button(page, 'Revert').click();
  await expect(headline(page)).toHaveValue(copy.hero.first);

  const draft = 'A gallery in progress';
  await headline(page).fill(draft);
  await button(page, 'Preview site').click();
  await expect(page.locator('.showcase h1')).toContainText(draft);
  await expect(page.getByRole('link', { name: 'Design system' })).toHaveAttribute(
    'target',
    '_blank',
  );
  await expect(page).toHaveURL(editor.url);
  await button(page, 'Edit copy').click();
  await expect(headline(page)).toHaveValue(draft);
  expect(await savedCopy(editor)).toEqual(copy);
  await button(page, 'Revert').click();
  await expect(headline(page)).toHaveValue(copy.hero.first);
});

test('two editors keep the newer save and preserve the stale draft until reload is confirmed', async ({
  page,
  context,
  editor,
}) => {
  const other = await context.newPage();
  for (const tab of [page, other]) {
    await tab.goto(editor.url);
    await expect(button(tab, 'Save locally')).toBeVisible();
  }
  await headline(page).fill('Saved title');
  await headline(other).fill('My older draft');
  await button(page, 'Save locally').click();
  await expect(page.getByRole('status')).toContainText('Saved to src/content/landing.json');
  const conflict = other.waitForResponse(
    (response) =>
      response.url().endsWith('/__luma/landing') && response.request().method() === 'PUT',
  );
  await button(other, 'Save locally').click();
  expect((await conflict).status()).toBe(409);
  await expect(other.getByRole('alert')).toContainText('changed elsewhere');
  await expect(button(other, 'Save locally')).toBeDisabled();
  await expect(headline(other)).toHaveValue('My older draft');
  expect((await savedCopy(editor)).hero.first).toBe('Saved title');
  other.once('dialog', (dialog) => dialog.dismiss());
  await button(other, 'Reload file').click();
  await expect(headline(other)).toHaveValue('My older draft');
  other.once('dialog', (dialog) => dialog.accept());
  await button(other, 'Reload file').click();
  await expect(headline(other)).toHaveValue('Saved title');
  await expect(other.getByRole('alert')).toHaveCount(0);
  expect(await readdir(editor.directory)).toEqual(['landing.json']);
});

test('recovery backs up corrupt local content byte for byte only after confirmation', async ({
  page,
  editor,
}) => {
  const broken = Buffer.from('{"hero":');
  await writeFile(editor.file, broken);
  await page.goto(editor.url);
  await expect(page.getByRole('alert')).toContainText('invalid');
  const restore = button(page, 'Restore local file');
  page.once('dialog', (dialog) => dialog.dismiss());
  await restore.click();
  expect(await readFile(editor.file)).toEqual(broken);
  expect(await readdir(editor.directory)).toEqual(['landing.json']);
  page.once('dialog', (dialog) => dialog.accept());
  await restore.click();
  await expect(page.getByRole('status')).toContainText('Recovered');
  const backups = (await readdir(editor.directory)).filter((name) => name.endsWith('.bak'));
  expect(backups).toHaveLength(1);
  expect(await readFile(join(editor.directory, backups[0]))).toEqual(broken);
  expect(await savedCopy(editor)).toEqual(copy);
});

test('a missing file can be restored from a validated import on a narrow screen', async ({
  page,
  editor,
}) => {
  await rename(editor.file, editor.file + '.before');
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto(editor.url);
  await expect(page.getByRole('alert')).toContainText('missing');
  const load = (value: unknown) =>
    page.getByLabel('Import JSON').setInputFiles({
      name: 'landing.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(value)),
    });
  await load({ hero: {} });
  await expect(page.getByRole('status')).toContainText('Import failed');
  const imported = { ...copy, hero: { ...copy.hero, first: 'Imported draft' } };
  await load(imported);
  await expect(headline(page)).toHaveValue(imported.hero.first);
  expect(await readdir(editor.directory)).toEqual(['landing.json.before']);
  page.once('dialog', (dialog) => dialog.accept());
  await button(page, 'Restore local file').click();
  await expect(page.getByRole('status')).toContainText('Saved to src/content/landing.json');
  expect(await savedCopy(editor)).toEqual(imported);
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('the preview warns when the opening copy exceeds its space without changing the draft', async ({
  page,
  editor,
}) => {
  await page.goto(editor.url);
  await expect(button(page, 'Save locally')).toBeVisible();
  const wide = 'WWWWW WWWWW WWWWW WWWWW W';
  await headline(page).fill(wide);
  await page.getByRole('textbox', { name: 'Headline, second line' }).fill(wide);
  await button(page, 'Preview site').click();
  await page.locator('.pin-spacer').waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.setViewportSize({ width: 390, height: 640 });
  await expect(page.locator('.showcase')).toHaveAttribute('data-layout', 'page');
  await expect(page.locator('.editor-overflow')).toHaveCount(0);
  await page.setViewportSize({ width: 1440, height: 700 });
  await expect(page.locator('.editor-overflow')).toContainText('exceeds the space');
  await page.setViewportSize({ width: 2560, height: 1440 });
  await expect(page.locator('.editor-overflow')).toHaveCount(0);
  await button(page, 'Edit copy').click();
  await expect(headline(page)).toHaveValue(wide);
  expect(await savedCopy(editor)).toEqual(copy);
});
