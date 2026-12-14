import '../ui/foundations/globals.css';
import { hydrateRoot } from 'react-dom/client';
import type { LandingCopy } from '../content/schema';

if (document.readyState === 'loading') {
  await new Promise((ready) =>
    document.addEventListener('DOMContentLoaded', ready, { once: true }),
  );
}

const host = document.getElementById('app')!;
const copy: LandingCopy = JSON.parse(document.getElementById('page-data')!.textContent!);
await import('react-aria-components/I18nProvider');
const { Landing } = await import('../landing/Landing');
hydrateRoot(host, <Landing copy={copy} />);
