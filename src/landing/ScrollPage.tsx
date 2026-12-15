import { timeline } from '../demo/rhythm';

import { useEffect, useRef, type ReactNode } from 'react';
import gsap from 'gsap';
import { desktopTour, scrollToSection } from './tour/reading';
import { watchFades } from './tour/chapterMotion';

import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ScrollSmoother } from 'gsap/ScrollSmoother';

if (typeof window !== 'undefined') gsap.registerPlugin(ScrollTrigger, ScrollSmoother);
export function ScrollPage({ children }: { children: ReactNode }) {
  const wrapper = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (new URLSearchParams(location.search).get('grid') === '1')
      document.documentElement.setAttribute('data-grid', '');
    const host = wrapper.current!;
    const content = inner.current!;
    let followingAnchor = false;
    const media = matchMedia(desktopTour + ' and (prefers-reduced-motion: no-preference)');
    function createSmoother(initialMount: boolean) {
      const restoring = !initialMount || window.scrollY > 0;
      let focusFrame = 0;
      let pointerFocus = false;
      const pointer = () => {
        pointerFocus = true;
      };
      const keyboard = () => {
        pointerFocus = false;
      };
      window.addEventListener('pointerdown', pointer, true);
      window.addEventListener('keydown', keyboard, true);
      const smoother = ScrollSmoother.create({
        wrapper: host,
        content,
        smooth: restoring ? timeline.scroll.resizeSmoothing : timeline.scroll.smoothing,
        effects: false,
        smoothTouch: 0,
        onFocusIn(self, event) {
          cancelAnimationFrame(focusFrame);
          const target = event.target;
          if (
            pointerFocus ||
            followingAnchor ||
            !(target instanceof HTMLElement) ||
            !host.contains(target)
          )
            return false;

          const bounds = target.getBoundingClientRect();
          if (bounds.top >= 0 && bounds.bottom <= innerHeight) return false;

          const needsRefresh = () => content.offsetHeight > document.body.offsetHeight + 1;
          focusFrame = requestAnimationFrame(() => {
            if (document.activeElement !== target || !target.isConnected) return;
            const rect = target.getBoundingClientRect();
            if (!rect.height || (rect.top >= 0 && rect.bottom <= innerHeight)) return;
            if (needsRefresh()) ScrollTrigger.refresh();
            self.scrollTo(target, false, 'center center');
          });
          return false;
        },
      });
      host.style.overflow = 'clip';
      let resume = 0;
      const resize = () => {
        smoother.smooth(timeline.scroll.resizeSmoothing);
        window.clearTimeout(resume);
        resume = window.setTimeout(
          () => smoother.smooth(timeline.scroll.smoothing),
          timeline.scroll.resizePauseMs,
        );
      };
      if (restoring) resize();
      ScrollTrigger.addEventListener('refreshInit', resize);
      window.addEventListener('resize', resize);
      return () => {
        ScrollTrigger.removeEventListener('refreshInit', resize);
        window.removeEventListener('resize', resize);
        window.clearTimeout(resume);
        cancelAnimationFrame(focusFrame);
        window.removeEventListener('pointerdown', pointer, true);
        window.removeEventListener('keydown', keyboard, true);
        smoother.kill();
      };
    }
    let destroy: (() => void) | undefined;
    let setup = 0;
    const ready = requestAnimationFrame(() => {
      setup = window.setTimeout(() => {
        if (media.matches && !destroy) destroy = createSmoother(true);
      }, 0);
    });
    function changeLayout() {
      destroy?.();
      destroy = media.matches ? createSmoother(false) : undefined;
    }
    media.addEventListener('change', changeLayout);
    const stopFades = watchFades(
      content,
      content.querySelectorAll<HTMLElement>('[data-fade-group]'),
    );
    const skip = document.querySelector<HTMLAnchorElement>('.site-header .skip');
    const skipTour = (event: MouseEvent) => {
      if (
        !skip ||
        event.defaultPrevented ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const hash = skip.hash;
      const el = document.getElementById(hash.slice(1));
      if (!el) return;
      event.preventDefault();
      followingAnchor = true;
      el.focus({ preventScroll: true });
      followingAnchor = false;
      if (location.hash !== hash) history.pushState(null, '', hash);
      const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth';
      scrollToSection(el, behavior);
    };
    skip?.addEventListener('click', skipTour);
    return () => {
      cancelAnimationFrame(ready);
      clearTimeout(setup);
      stopFades();
      skip?.removeEventListener('click', skipTour);
      document.documentElement.removeAttribute('data-grid');
      media.removeEventListener('change', changeLayout);
      destroy?.();
    };
  }, []);
  return (
    <div ref={wrapper} id="smooth-wrapper">
      <div ref={inner} id="smooth-content">
        {children}
      </div>
    </div>
  );
}
