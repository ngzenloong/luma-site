import { useSyncExternalStore } from 'react';

const media =
  typeof window === 'undefined' ? null : window.matchMedia('(prefers-reduced-motion: reduce)');

function observe(change: () => void) {
  media?.addEventListener('change', change);
  return () => media?.removeEventListener('change', change);
}

export function useReducedMotion() {
  return useSyncExternalStore(
    observe,
    () => media?.matches ?? false,
    () => false,
  );
}
