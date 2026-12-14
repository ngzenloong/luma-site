import { milliseconds } from './foundations/css-values';
import { useReducedMotion } from './useReducedMotion';
import { useLayoutEffect, useState } from 'react';

export function useFadeValue<T>(next: T, immediate = false, duration?: number) {
  const [value, setValue] = useState(next);
  const reduced = useReducedMotion();
  const exiting = value !== next;
  if (exiting && (immediate || reduced)) setValue(next);
  useLayoutEffect(() => {
    if (!exiting) return;
    const delay =
      duration ??
      milliseconds(getComputedStyle(document.documentElement).getPropertyValue('--control-time'));
    const timer = window.setTimeout(() => setValue(next), delay);
    return () => window.clearTimeout(timer);
  }, [next, exiting, duration]);

  return { value, exiting };
}
