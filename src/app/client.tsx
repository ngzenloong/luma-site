import '../ui/foundations/globals.css';
import { useEffect } from 'react';
import { hydrateRoot } from 'react-dom/client';
import type { LandingCopy } from '../content/schema';
import { reloadIfUpdated } from './recover-import';

if (import.meta.env.PROD) {
  window.addEventListener('vite:preloadError', () => reloadIfUpdated(window));
}

// Let the browser resolve deep links even if the async entry is still in flight.
if (document.readyState === 'loading') {
  await new Promise((ready) =>
    document.addEventListener('DOMContentLoaded', ready, { once: true }),
  );
}

const host = document.getElementById('app')!;
const copy: LandingCopy = JSON.parse(document.getElementById('page-data')!.textContent!);
const { Landing } = await import('../landing/Landing');

function App() {
  useEffect(() => {
    // Let the first client effects apply browser preferences before handling input.
    queueMicrotask(() => document.dispatchEvent(new Event('luma:hydrated')));
  }, []);
  return <Landing copy={copy} />;
}

hydrateRoot(host, <App />);
