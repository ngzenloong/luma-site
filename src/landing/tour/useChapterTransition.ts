import { useState, type RefObject } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { timeline as motion, arrivalFor, type Arrival, type ChapterVisit } from '../../demo/rhythm';
import { revealChapter, watchFades } from './chapterMotion';

if (typeof window !== 'undefined') gsap.registerPlugin(useGSAP);

export function useChapterTransition(
  pin: RefObject<HTMLDivElement | null>,
  page: ChapterVisit,
  layout: 'page' | 'tour' | undefined,
  retainedRoute?: string,
) {
  const enabled = layout === 'tour';
  const [settled, setSettled] = useState({
    page,
    arrival: 'build' as Arrival,
    visited: new Set<number>(),
  });
  useGSAP(
    () => {
      if (layout !== 'page') return;
      const host = pin.current!;
      return watchFades(
        host,
        host.querySelectorAll<HTMLElement>('.deck-slide:not([data-route="demo"]) .demo-window'),
        true,
        retainedRoute
          ? host.querySelector<HTMLElement>(`[data-route="${retainedRoute}"] .demo-window`)
          : undefined,
      );
    },
    { scope: pin, dependencies: [layout, pin, retainedRoute], revertOnUpdate: true },
  );

  const entering = enabled && page !== settled.page && page.index > 0;
  const arrival = entering ? arrivalFor(page, settled.visited) : settled.arrival;

  useGSAP(
    () => {
      if (settled.page === page || page.index <= 0) return;
      const media = matchMedia('(prefers-reduced-motion: reduce)');
      const node = pin.current!;
      const events = new AbortController();
      const finish = () => {
        events.abort();
        const visited = new Set(settled.visited);
        if (page.index >= 0) visited.add(page.index);
        setSettled({ page, arrival, visited });
      };
      if (!entering || media.matches) {
        finish();
        return;
      }
      const timeline = gsap.timeline({ defaults: { ease: motion.ease } });
      revealChapter(node, timeline);
      timeline.call(finish, [], motion.chapter.settle);
      const skip = () => timeline.progress(1);
      node
        .querySelector('[data-layer="active"] .demo-window')
        ?.addEventListener('pointerdown', skip, { capture: true, signal: events.signal });
      media.addEventListener('change', skip, { signal: events.signal });
      window.addEventListener('resize', skip, { signal: events.signal });
      window.addEventListener(
        'keydown',
        (event) => {
          if (event.key === 'Tab') skip();
        },
        { signal: events.signal },
      );
      return () => events.abort();
    },
    { scope: pin, dependencies: [page, enabled], revertOnUpdate: true },
  );

  return { arrival, entering };
}
