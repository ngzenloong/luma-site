import assert from 'node:assert/strict';
import test from 'node:test';
import analyticsPolicy, { analyticsAllowed } from '../api/analytics-policy.mjs';

const env = { VERCEL: '1', ANALYTICS_EXCLUDED_IPS: '192.0.2.12, 2001:db8::a' };

test('excluded IPv4 and IPv6 addresses are matched across their equivalent forms', () => {
  for (const address of ['192.0.2.12', '::ffff:c000:20c', '2001:0db8:0:0:0:0:0:000a']) {
    assert.equal(analyticsAllowed({ 'x-vercel-forwarded-for': address }, env), false);
  }
  assert.equal(analyticsAllowed({ 'x-vercel-forwarded-for': '192.0.2.13' }, env), true);
});

test('the policy uses Vercel’s address and stops on an unknown address or invalid list', () => {
  const headers = {
    'x-vercel-forwarded-for': '192.0.2.12',
    'x-forwarded-for': '192.0.2.13',
  };
  assert.equal(analyticsAllowed(headers, env), false);
  assert.equal(analyticsAllowed({ 'x-forwarded-for': '192.0.2.13' }, env), true);
  assert.equal(analyticsAllowed({ 'x-forwarded-for': '192.0.2.13' }, {}), false);
  assert.equal(analyticsAllowed({}, env), false);
  assert.equal(analyticsAllowed(headers, { ...env, ANALYTICS_EXCLUDED_IPS: 'invalid' }), false);
});

test('the response exposes one boolean and can never be shared between visitors', () => {
  const headers = {};
  let body;
  analyticsPolicy(
    { method: 'GET', headers: {} },
    { setHeader: (name, value) => (headers[name] = value), end: (value) => (body = value) },
  );
  assert.equal(headers['Cache-Control'], 'private, no-store');
  assert.deepEqual(JSON.parse(body), { enabled: false });
});
