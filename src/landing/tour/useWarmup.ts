import { useEffect, useState, type RefObject } from 'react';

export function useWarmup(host: RefObject<HTMLElement | null>, immediate = false, enabled = true) {
  const [ready, setReady] = useState(immediate);
  if (immediate && !ready) setReady(true);
  useEffect(() => {
    if (ready || !enabled) return;
    const el = host.current;
    if (!el) return;
    const reveal = () => setReady(true);
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.at(-1)?.isIntersecting) reveal();
      },
      { rootMargin: '320px 0px' },
    );
    const section = el.closest('.mini-section, .deck-slide') ?? el;
    observer.observe(el);
    section.addEventListener('focusin', reveal);
    return () => {
      observer.disconnect();
      section.removeEventListener('focusin', reveal);
    };
  }, [host, ready, enabled]);
  return ready;
}
