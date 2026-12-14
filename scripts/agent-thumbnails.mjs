import { chromium } from '@playwright/test';
import { readFile, writeFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';

const forms = new URL('../src/rendering/light-forms/', import.meta.url);
const source = await readFile(new URL('light-geometry.ts', forms), 'utf8');
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage();
  const moduleCode = stripTypeScriptTypes(source, { mode: 'strip' });
  const images = await page.evaluate(async (code) => {
    const { sourceFor } = await import(
      URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))
    );
    return Object.fromEntries(
      ['engineering', 'design', 'content', 'security', 'qa'].map((agent) => [
        agent,
        sourceFor(agent, 64, 38).toDataURL('image/webp', 0.92),
      ]),
    );
  }, moduleCode);
  await writeFile(new URL('agent-thumbnails.json', forms), JSON.stringify(images, null, 2) + '\n');
} finally {
  await browser.close();
}
