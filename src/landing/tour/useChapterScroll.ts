import { bindRuler } from './TourRuler';
import { timeline } from '../../demo/rhythm';

import {
  startTransition,
  useCallback,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
} from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ScrollSmoother } from 'gsap/ScrollSmoother';
import { chapters, trackLength, tourScreens, completion, chapterByHash } from '../../demo/chapters';
import {
  anchorPosition,
  desktopTour,
  followReading,
  readChapter,
  sectionByHash,
  scrollToSection,
  trackLowerSections,
  type ReadingAnchor,
} from './reading';
import {
  pinProgress,
  descriptionProgress,
  chapterAt,
  chapterStop,
  workspaceProgress,
  unfoldDistance,
} from './stage';

if (typeof window !== 'undefined') gsap.registerPlugin(ScrollTrigger, ScrollSmoother);

function scrollPixel(value: number) {
  const scale = window.devicePixelRatio;
  return Math.round(value * scale) / scale;
}

function setScrollPosition(top: number) {
  const pixel = scrollPixel(top);
  const smoother = ScrollSmoother.get();
  if (
    scrollPixel(window.scrollY) === pixel &&
    (!smoother || scrollPixel(smoother.scrollTop()) === pixel)
  )
    return;
  if (smoother) smoother.scrollTo(pixel, false);
  else window.scrollTo({ top: pixel, behavior: 'instant' });
}

export function useChapterScroll() {
  const pin = useRef<HTMLDivElement>(null);
  const header = useRef<HTMLElement>(null);
  function positionOpening(amount: number) {
    const value = String(amount);
    pin.current?.style.setProperty('--fold', value);
    header.current?.style.setProperty('--fold', value);
  }
  const ruler = useRef<HTMLDivElement>(null);
  const approach = useRef<gsap.core.Timeline | null>(null);
  const scene = useRef<{ trigger: ScrollTrigger; sync: (trigger: ScrollTrigger) => void } | null>(
    null,
  );
  const manualChapter = useRef<number | null>(null);
  const focusNavigation = useRef(false);
  const current = useRef(-1);
  const destination = useRef<number | null>(null);
  const restoreFrame = useRef(0);
  const cancel = useCallback(() => {
    cancelAnimationFrame(restoreFrame.current);
    approach.current?.kill();
    approach.current = null;
    destination.current = null;
  }, []);
  const lower = useRef<ReadingAnchor | undefined>(undefined);
  useEffect(() => trackLowerSections(pin.current!, lower), []);
  const [presentation, setPresentation] = useState<{
    layout: 'tour' | 'page';
    retainedIndex?: number;
  }>();
  const { layout, retainedIndex } = presentation ?? {};
  const syncChapter = useEffectEvent((next: number) => show(next));
  const followHash = useEffectEvent((next: number) => navigate(next, false));
  useEffect(() => {
    const query = matchMedia(desktopTour);
    const initial = chapterByHash(location.hash.slice(1));
    if (initial > 0) {
      if (query.matches) positionOpening(1);
      syncChapter(initial);
    }
    const update = (resize = false) => {
      const retainedIndex = resize && current.current > 0 ? current.current : undefined;
      if (query.matches && current.current < 0) syncChapter(0);
      setPresentation({ layout: query.matches ? 'tour' : 'page', retainedIndex });
    };
    const frame = requestAnimationFrame(() => startTransition(() => update()));
    const change = () => update(true);
    query.addEventListener('change', change);
    return () => {
      cancelAnimationFrame(frame);
      query.removeEventListener('change', change);
    };
  }, []);
  const [page, setPage] = useState({ index: -1, from: -1 });
  const { index } = page;
  const [guideFolded, setGuideFolded] = useState(false);
  const opening = index <= 0;
  function preview(next: number) {
    const selected = next === index ? page : { index: next, from: index };
    current.current = next;
    manualChapter.current = next;
    setPage(selected);
    scrollToChapter(next, true);
    return selected;
  }
  function show(next: number, explicit = false) {
    if (current.current === next && !explicit) return;
    manualChapter.current = null;
    const host = pin.current;
    if (
      layout === 'tour' &&
      host?.contains(document.activeElement) &&
      document.activeElement?.closest('.workspace-grid')
    ) {
      focusNavigation.current = true;
    }
    setPage({ index: next, from: current.current });
    current.current = next;
  }
  useLayoutEffect(() => {
    if (!focusNavigation.current) return;
    focusNavigation.current = false;
    const target = index < 0 ? '.brand' : 'nav a[href="#' + chapters[index].link + '"]';
    document.querySelector<HTMLElement>('.site-header ' + target)?.focus({ preventScroll: true });
  }, [index]);
  function navigate(next: number, write = true) {
    if (next < -1 || next >= chapters.length) return;
    if (layout === 'page') {
      if (pin.current) readChapter(pin.current, next, write);
      return;
    }
    if (!scene.current) return;
    if (write) {
      const hash = next < 0 ? '#top' : '#' + chapters[next].link;
      if (location.hash !== hash) history.pushState(null, '', hash);
    }
    if (current.current > 0 && next > 0) show(next, true);
    scrollToChapter(next, write);
  }

  function scrollToChapter(next: number, animate: boolean) {
    const active = scene.current;
    if (!active) return;
    const { trigger } = active;
    const top = scrollPixel(
      trigger.start + (trigger.end - trigger.start) * chapterStop(next, trackLength),
    );
    cancel();
    destination.current = Math.max(0, next);
    const smoother = ScrollSmoother.get();
    if (!animate || !smoother || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setScrollPosition(top);
      ScrollTrigger.update();
      active.sync(trigger);
      return;
    }
    const position = { top: smoother.scrollTop() };
    const entering = current.current <= 0 && next > 0;
    const travel = gsap.timeline({
      defaults: { ease: timeline.ease },
      onUpdate: () => setScrollPosition(position.top),
      onComplete: () => {
        approach.current = null;
        active.sync(trigger);
      },
    });
    // Finish the opening morph at its usual pace before crossing the pinned track.
    if (entering) {
      const foldEnd =
        trigger.start + ((trigger.end - trigger.start) * unfoldDistance) / trackLength;
      travel.to(position, { top: foldEnd, duration: timeline.scroll.navigation });
    }
    approach.current = travel.to(position, {
      top,
      duration: next <= 0 ? timeline.scroll.navigation : timeline.chapter.settle,
    });
    active.sync(trigger);
  }
  function go(event: MouseEvent<HTMLAnchorElement>, next: number | 'more') {
    if (!layout || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    if (next === 'more') {
      const tools = sectionByHash(next);
      if (!tools) return;
      cancel();
      tools.focus({ preventScroll: true });
      if (location.hash !== '#more') history.pushState(null, '', '#more');
      scrollToSection(tools);
      return;
    }
    navigate(next);
  }

  // In the phone layout, inserting the chapters moves the tools by several screens.
  // Restore the reading anchor in the same paint as the layout change.
  useLayoutEffect(() => {
    if (!layout) return;
    const panel = pin.current!;
    const track = panel.parentElement!;
    const prior = current.current;
    const lowerOnEntry = lower.current;
    if (layout === 'page') {
      positionOpening(0);
      return followReading(panel, prior, syncChapter, lower);
    }

    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let last = -1;
    let completed: boolean | undefined;
    if (prior > 0) {
      destination.current = prior;
      positionOpening(1);
    }
    let motionPreference = reduced.matches;
    let syncFrame = 0;
    let resizeFrame = 0;
    let viewport = { width: innerWidth, height: innerHeight };
    let progressBeforeRefresh = 0;
    const syncRuler = bindRuler(ruler.current!);
    const guides = panel.querySelectorAll<HTMLElement>('.chapter-guide .guide-copy');
    const lit: number[] = chapters.map(() => -1);
    function sync({ progress: raw, start, end }: ScrollTrigger) {
      if (
        reduced.matches !== motionPreference ||
        syncFrame ||
        resizeFrame ||
        viewport.width !== innerWidth ||
        viewport.height !== innerHeight
      )
        return;
      const distance = end - start;
      if (!reduced.matches) panel.style.translate = '0 ' + distance * raw + 'px';
      else panel.style.removeProperty('translate');
      const progress =
        Math.abs(raw - completion) * distance * window.devicePixelRatio < 0.5
          ? completion
          : pinProgress(raw, distance, window.devicePixelRatio);
      const next = chapterAt(progress, trackLength, chapters.length);
      syncRuler(next, progress, distance);
      const requested = destination.current;
      const atEnd = progress >= completion && requested === null;
      if (completed !== atEnd) {
        completed = atEnd;
        setGuideFolded(atEnd);
      }
      progressBeforeRefresh = progress;
      const litChapter = requested ?? next;
      const level =
        manualChapter.current === litChapter ? 1 : descriptionProgress(litChapter, progress);
      if (litChapter > 0 && lit[litChapter] !== level) {
        lit[litChapter] = level;
        guides[litChapter - 1].style.setProperty('--guide-light', String(level));
      }
      if (
        requested !== null &&
        requested === current.current &&
        requested > 0 &&
        next !== requested
      )
        return;
      const ratio = reduced.matches
        ? next <= 0
          ? 0
          : 1
        : workspaceProgress(progress, trackLength);
      if (last !== ratio) {
        positionOpening(ratio);
        last = ratio;
      }
      if (requested !== null) {
        if (requested > 0 && ratio === 1) syncChapter(requested);
        if (requested !== next) return;
        if (!approach.current) destination.current = null;
      }
      syncChapter(next);
    }
    track.classList.add('pin-spacer');
    const createPin = () =>
      ScrollTrigger.create({
        trigger: track,
        start: 'top top',
        end: () => '+=' + Math.round(panel.clientHeight * tourScreens),
        onUpdate: sync,
        onRefresh: sync,
      });
    let scroll = createPin();
    scene.current = { trigger: scroll, sync };

    function restorePosition(position: number, beyond = 0) {
      setScrollPosition(scroll.start + position * (scroll.end - scroll.start) + beyond);
    }
    function restoreAnchor(anchor: ReadingAnchor) {
      // A shorter document can briefly clamp scrollY to the footer during
      // refresh. Keep the original reading anchor through the handoff.
      setScrollPosition(anchorPosition(anchor));
      lower.current = anchor;
    }
    const onResize = () => {
      if (!matchMedia(desktopTour).matches) return;
      approach.current?.kill();
      approach.current = null;
      cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(() => {
        const target = destination.current;
        const position = target === null ? progressBeforeRefresh : chapterStop(target, trackLength);
        const anchor = target === null ? lower.current : undefined;
        const beyond = position === 1 ? Math.max(0, window.scrollY - scroll.end) : 0;
        ScrollTrigger.refresh();
        if (anchor) restoreAnchor(anchor);
        else if (position > 0 || target !== null) restorePosition(position, beyond);
        viewport = { width: innerWidth, height: innerHeight };
        resizeFrame = 0;
        ScrollTrigger.update();
        sync(scroll);
      });
    };
    const onMotion = () => {
      approach.current?.kill();
      approach.current = null;
      cancelAnimationFrame(syncFrame);
      syncFrame = requestAnimationFrame(() => {
        const anchor = destination.current ?? current.current;
        const position =
          anchor >= 0 && progressBeforeRefresh < 1
            ? chapterStop(anchor, trackLength)
            : progressBeforeRefresh;
        scroll.kill();
        scroll = createPin();
        scene.current = { trigger: scroll, sync };
        ScrollTrigger.refresh();
        motionPreference = reduced.matches;
        syncFrame = 0;
        if (position < 1) {
          restorePosition(position);
          ScrollTrigger.update();
        }
        sync(scroll);
      });
    };
    reduced.addEventListener('change', onMotion);
    window.addEventListener('resize', onResize, { passive: true });
    function interrupt() {
      const moving = approach.current !== null;
      cancel();
      // A wheel or touch can stop the tween without producing another scroll event.
      if (moving) sync(scroll);
    }
    const cancelByKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(event.key))
        interrupt();
    };
    const restore = () => {
      const hash = location.hash.slice(1);
      const target = chapterByHash(hash);
      const section = sectionByHash(hash);
      if (section) {
        cancel();
        scrollToSection(section);
      } else if (target >= 0 || hash === 'top') followHash(target);
      else if (!hash) followHash(-1);
    };
    restoreFrame.current = requestAnimationFrame(() => {
      if (prior > 0 || lowerOnEntry || sectionByHash(location.hash.slice(1)))
        ScrollTrigger.refresh();
      restoreFrame.current = requestAnimationFrame(() => {
        if (prior > 0 || lowerOnEntry) {
          if (lowerOnEntry) restoreAnchor(lowerOnEntry);
          else restorePosition(chapterStop(prior, trackLength));
          ScrollTrigger.update();
          sync(scroll);
        } else if (location.hash) restore();
      });
    });
    window.addEventListener('wheel', interrupt, { passive: true });
    window.addEventListener('touchstart', interrupt, { passive: true });
    window.addEventListener('keydown', cancelByKey);
    window.addEventListener('hashchange', restore);
    return () => {
      cancel();
      cancelAnimationFrame(syncFrame);
      cancelAnimationFrame(resizeFrame);
      window.removeEventListener('resize', onResize);
      reduced.removeEventListener('change', onMotion);
      scroll.kill();
      track.classList.remove('pin-spacer');
      panel.style.removeProperty('translate');
      scene.current = null;
      manualChapter.current = null;
      window.removeEventListener('wheel', interrupt);
      window.removeEventListener('touchstart', interrupt);
      window.removeEventListener('keydown', cancelByKey);
      window.removeEventListener('hashchange', restore);
    };
  }, [layout, cancel]);

  return {
    header,
    layout,
    retainedIndex,
    pin,
    ruler,
    page,
    index,
    opening,
    preview,
    guideFolded,
    navigate,
    go,
  };
}
