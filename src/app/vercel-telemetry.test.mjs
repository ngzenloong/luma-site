import assert from 'node:assert/strict';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { homeUrl } from './site.ts';
import { vercelTelemetryScript } from './vercel-telemetry.ts';

test('Vercel telemetry only counts visits to the public site outside an iframe', () => {
  const env = { VERCEL_ENV: 'production' };
  const origin = new URL(homeUrl).origin;
  const collectors = vercelTelemetryScript(env);
  assert.equal(vercelTelemetryScript({ VERCEL_ENV: 'preview' }), '');
  assert.equal(vercelTelemetryScript({}), '');
  assert.doesNotThrow(() =>
    runInNewContext(collectors, { window: { top: {} }, location: { origin } }),
  );
  const window = {};
  window.top = window;
  assert.doesNotThrow(() =>
    runInNewContext(collectors, { window, location: { origin: 'https://example.com' } }),
  );
});

test('public telemetry uses Vercel’s paths and sends page URLs without query or fragment', () => {
  const collectors = vercelTelemetryScript({
    VERCEL_ENV: 'production',
    VERCEL_OBSERVABILITY_CLIENT_CONFIG: JSON.stringify({
      analytics: { scriptSrc: 'monitor/analytics/script.js' },
    }),
  });
  const window = {};
  window.top = window;
  const scripts = [];
  runInNewContext(collectors, {
    window,
    location: { origin: new URL(homeUrl).origin },
    document: { createElement: () => ({}), head: { append: (script) => scripts.push(script) } },
  });
  assert.deepEqual(
    scripts.map(({ src, async }) => [src, async]),
    [
      ['/monitor/analytics/script.js', true],
      ['/_vercel/speed-insights/script.js', true],
    ],
  );
  for (const queue of [window.vaq, window.siq]) {
    const [[option, filter]] = queue;
    assert.equal(option, 'beforeSend');
    assert.equal(
      filter({ url: homeUrl + 'storybook/?path=/story/overview--overview#top' }).url,
      homeUrl + 'storybook/',
    );
  }
});
