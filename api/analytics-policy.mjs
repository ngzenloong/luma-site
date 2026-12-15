import { isIP } from 'node:net';

function normalizeIp(address) {
  const ip = address.trim();
  const version = isIP(ip);
  if (version !== 6) return version === 4 ? ip : null;
  if (ip.includes('%')) return null;
  const normalized = new URL('http://[' + ip + ']').hostname.slice(1, -1);
  const mapped = /^::ffff:([0-9a-f]+):([0-9a-f]+)$/.exec(normalized);
  if (!mapped) return normalized;
  const high = parseInt(mapped[1], 16);
  const low = parseInt(mapped[2], 16);
  return [high >> 8, high & 255, low >> 8, low & 255].join('.');
}

export function analyticsAllowed(headers, env = process.env) {
  if (env.VERCEL !== '1') return false;
  // Vercel supplies these headers with the verified client address.
  const forwarded = headers['x-vercel-forwarded-for'] ?? headers['x-forwarded-for'];
  const client = typeof forwarded === 'string' ? normalizeIp(forwarded.split(',')[0]) : null;
  const excluded = (env.ANALYTICS_EXCLUDED_IPS || '')
    .split(/[\s,]+/)
    .filter(Boolean)
    .map(normalizeIp);
  return client !== null && !excluded.includes(null) && !excluded.includes(client);
}

export default function analyticsPolicy(request, response) {
  response.setHeader('Cache-Control', 'private, no-store');
  if (request.method !== 'GET') {
    response.statusCode = 405;
    response.setHeader('Allow', 'GET');
    response.end();
    return;
  }
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.end(JSON.stringify({ enabled: analyticsAllowed(request.headers) }));
}
