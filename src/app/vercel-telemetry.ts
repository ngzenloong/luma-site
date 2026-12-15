import { homeUrl } from './site.ts';

type VercelClientConfig = {
  analytics?: { scriptSrc?: string };
  speedInsights?: { scriptSrc?: string };
};

export function vercelTelemetryScript(env = process.env) {
  if (env.VERCEL_ENV !== 'production') return '';

  const config: VercelClientConfig = JSON.parse(env.VERCEL_OBSERVABILITY_CLIENT_CONFIG ?? '{}');
  const origin = new URL(homeUrl).origin;
  const collectors = [
    ['va', config.analytics?.scriptSrc || '/_vercel/insights/script.js'],
    ['si', config.speedInsights?.scriptSrc || '/_vercel/speed-insights/script.js'],
  ].map(([key, src]) => [key, new URL(src, homeUrl).pathname]);

  // The HTML entry points share Vercel's queues. Embedded previews and aliases
  // do not start collectors, and the scripts never block hydration.
  return `
    if (window.top === window && location.origin === ${JSON.stringify(origin)}) {
      for (const [key, src] of ${JSON.stringify(collectors)}) {
        const enqueue = window[key] ||= (...args) => (window[key + 'q'] ||= []).push(args);
        enqueue('beforeSend', (event) => ({ ...event, url: event.url.split(/[?#]/, 1)[0] }));
        const script = document.createElement('script');
        script.src = src;
        script.async = true;
        script.fetchPriority = 'low';
        document.head.append(script);
      }
    }
  `;
}
