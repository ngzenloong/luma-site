import { homeUrl } from './site.ts';

type VercelClientConfig = {
  analytics?: {
    scriptSrc?: string;
    viewEndpoint?: string;
    eventEndpoint?: string;
    sessionEndpoint?: string;
  };
  speedInsights?: { scriptSrc?: string; endpoint?: string };
};

const origin = new URL(homeUrl).origin;

function sameOriginUrl(value?: string) {
  if (!value) return;
  const url = new URL(value, homeUrl);
  return url.origin === origin ? url.href : undefined;
}

export function vercelTelemetryScript(env = process.env) {
  if (env.VERCEL_ENV !== 'production') return '';

  const { analytics, speedInsights }: VercelClientConfig = JSON.parse(
    env.VERCEL_OBSERVABILITY_CLIENT_CONFIG || '{}',
  );
  const collectors = [
    {
      key: 'va',
      src: sameOriginUrl(analytics?.scriptSrc) ?? '/_vercel/insights/script.js',
      dataset: {
        viewEndpoint: sameOriginUrl(analytics?.viewEndpoint),
        eventEndpoint: sameOriginUrl(analytics?.eventEndpoint),
        sessionEndpoint: sameOriginUrl(analytics?.sessionEndpoint),
      },
    },
    {
      key: 'si',
      src: sameOriginUrl(speedInsights?.scriptSrc) ?? '/_vercel/speed-insights/script.js',
      dataset: { endpoint: sameOriginUrl(speedInsights?.endpoint) },
    },
  ];

  // Resolve the policy before either collector can send a visit.
  return `
    (async () => {
      if (window.top !== window || location.origin !== ${JSON.stringify(origin)}) return;
      try {
        const response = await fetch('/api/analytics-policy', {
          cache: 'no-store',
          credentials: 'omit',
          signal: AbortSignal.timeout(5000),
        });
        if (!response.ok || (await response.json())?.enabled !== true) return;
      } catch {
        return;
      }

      for (const { key, src, dataset } of ${JSON.stringify(collectors).replaceAll('<', '\\u003c')}) {
        const enqueue = window[key] ||= (...args) => (window[key + 'q'] ||= []).push(args);
        enqueue('beforeSend', (event) => ({ ...event, url: event.url.split(/[?#]/, 1)[0] }));
        const script = document.createElement('script');
        Object.assign(script.dataset, dataset);
        script.src = src;
        script.async = true;
        script.fetchPriority = 'low';
        document.head.append(script);
      }
    })();
  `;
}
