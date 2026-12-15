import assert from 'node:assert/strict';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { homeUrl } from './site.ts';
import { vercelTelemetryScript } from './vercel-telemetry.ts';

test('Vercel telemetry only checks visits to the public site outside an iframe', async () => {
  const env = { VERCEL_ENV: 'production' };
  const origin = new URL(homeUrl).origin;
  const collectors = vercelTelemetryScript(env);
  assert.equal(vercelTelemetryScript({ VERCEL_ENV: 'preview' }), '');
  assert.equal(vercelTelemetryScript({}), '');
  let requests = 0;
  const fetch = () => (requests += 1);
  await runInNewContext(collectors, {
    window: { top: {} },
    location: { origin },
    fetch,
    AbortSignal,
  });
  const window = {};
  window.top = window;
  await runInNewContext(collectors, {
    window,
    location: { origin: 'https://example.com' },
    fetch,
    AbortSignal,
  });
  assert.equal(requests, 0);
});

test('excluded or unavailable policies leave both Vercel collectors unloaded', async () => {
  const collectors = vercelTelemetryScript({ VERCEL_ENV: 'production' });
  for (const enabled of [false, undefined]) {
    const window = {};
    window.top = window;
    await runInNewContext(collectors, {
      window,
      location: { origin: new URL(homeUrl).origin },
      AbortSignal,
      fetch: async () => {
        if (enabled === undefined) throw Error('Policy unavailable');
        return { ok: true, json: async () => ({ enabled }) };
      },
    });
    assert.equal(window.va, undefined);
    assert.equal(window.si, undefined);
  }
});

test('allowed visits forward Vercel intake endpoints and send page URLs without query or fragment', async () => {
  const collectors = vercelTelemetryScript({
    VERCEL_ENV: 'production',
    VERCEL_OBSERVABILITY_CLIENT_CONFIG: JSON.stringify({
      analytics: {
        scriptSrc: 'monitor/analytics/script.js',
        viewEndpoint: 'intake/analytics/view',
        eventEndpoint: '/intake/analytics/event',
        sessionEndpoint: '/intake/analytics/session',
      },
      speedInsights: { endpoint: '/intake/speed-insights/vitals' },
    }),
  });
  const window = {};
  window.top = window;
  const scripts = [];
  await runInNewContext(collectors, {
    window,
    location: { origin: new URL(homeUrl).origin },
    AbortSignal,
    fetch: async (url, options) => {
      assert.equal(url, '/api/analytics-policy');
      assert.equal(options.cache, 'no-store');
      assert.equal(scripts.length, 0);
      return { ok: true, json: async () => ({ enabled: true }) };
    },
    document: {
      createElement: () => ({ dataset: {} }),
      head: { append: (script) => scripts.push(script) },
    },
  });
  assert.deepEqual(
    scripts.map(({ src, async }) => [src, async]),
    [
      [new URL('monitor/analytics/script.js', homeUrl).href, true],
      ['/_vercel/speed-insights/script.js', true],
    ],
  );
  assert.deepEqual(scripts[0].dataset, {
    viewEndpoint: new URL('intake/analytics/view', homeUrl).href,
    eventEndpoint: new URL('intake/analytics/event', homeUrl).href,
    sessionEndpoint: new URL('intake/analytics/session', homeUrl).href,
  });
  assert.deepEqual(scripts[1].dataset, {
    endpoint: new URL('intake/speed-insights/vitals', homeUrl).href,
  });
  for (const queue of [window.vaq, window.siq]) {
    const [[option, filter]] = queue;
    assert.equal(option, 'beforeSend');
    assert.equal(
      filter({ url: homeUrl + 'storybook/?path=/story/overview--overview#top' }).url,
      homeUrl + 'storybook/',
    );
  }
});
