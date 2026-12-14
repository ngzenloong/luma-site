import { timeline } from '../../demo/rhythm';
import { useEffect, useState, type RefObject } from 'react';

type Phase = 'text' | 'light' | 'workspace' | 'done';

export function useOpening(
  root: RefObject<HTMLDivElement | null>,
  initial: boolean,
  layout?: 'tour' | 'page',
) {
  const [phase, setPhase] = useState<Phase>('text');
  useEffect(() => {
    if (phase === 'done') return;
    const el = root.current!;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const skip = () => setPhase('done');
    if (!initial || reduced.matches || scrollY > 1) {
      skip();
      return;
    }
    const abort = new AbortController();
    const { signal } = abort;
    const stage = el.querySelector('[data-route="demo"] .demo-window');
    stage?.addEventListener('focusin', skip, { signal });
    stage?.addEventListener('pointerdown', skip, { signal });
    window.addEventListener(
      'scroll',
      () => {
        if (scrollY > 1) skip();
      },
      { signal, passive: true },
    );
    reduced.addEventListener('change', skip, { signal });
    const fallback = window.setTimeout(skip, timeline.openingTimeoutMs);
    const cleanup = () => {
      abort.abort();
      clearTimeout(fallback);
    };
    if (!layout) return cleanup;
    const sky = el.querySelector(
      layout === 'tour' ? '.workspace-grid > .sky' : '[data-route="demo"] .sky',
    );
    if (!sky) return cleanup;
    if (phase === 'text') {
      const canvas = sky.querySelector('canvas')!;
      const startLight = () => {
        if (canvas.dataset.ready === 'true')
          setPhase((current) => (current === 'text' ? 'light' : current));
      };
      const observer = new MutationObserver(startLight);
      observer.observe(canvas, { attributes: true, attributeFilter: ['data-ready'] });
      startLight();
      return () => {
        cleanup();
        observer.disconnect();
      };
    }
    const light = phase === 'light';
    const target = light ? sky : stage?.querySelector('[data-ui="terminal-prompt"]');
    const name = light ? 'light-arrive' : 'pane-enter';
    const frame = requestAnimationFrame(async () => {
      const motion = target
        ?.getAnimations()
        .find((a) => a instanceof CSSAnimation && a.animationName === name);
      if (motion) await motion.finished.catch(() => {});
      if (!signal.aborted)
        setPhase((current) => (current === phase ? (light ? 'workspace' : 'done') : current));
    });
    return () => {
      cleanup();
      cancelAnimationFrame(frame);
    };
  }, [root, initial, layout, phase]);
  return initial ? phase : 'done';
}
