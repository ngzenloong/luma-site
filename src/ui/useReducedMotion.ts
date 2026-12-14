import { useSyncExternalStore } from 'react';

const query = '(prefers-reduced-motion: reduce)';

function observe(change: () => void) {
  const media = matchMedia(query);
  media.addEventListener('change', change);
  return () => media.removeEventListener('change', change);
}

export function useReducedMotion() {
  return useSyncExternalStore(
    observe,
    () => matchMedia(query).matches,
    () => false,
  );
}
