import { ScrollSmoother } from 'gsap/ScrollSmoother';
import { chapterByHash, chapters } from '../../demo/chapters';

export const desktopTour =
  '(min-width: 1080px) and (min-height: 600px) and (hover: hover) and (pointer: fine)';

// scrollIntoView can scroll a containing story as well as the page inside it.
export function scrollToSection(section: HTMLElement, behavior: ScrollBehavior = 'instant') {
  const clearance = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  const inset = Math.max(0, clearance - parseFloat(getComputedStyle(section).paddingTop));
  const top = documentTop(section) - inset;
  const smoother = ScrollSmoother.get();
  if (smoother) smoother.scrollTo(top, behavior === 'smooth');
  else window.scrollTo({ top, behavior });
}

export function readChapter(root: HTMLElement, index: number, interactive: boolean) {
  const chapter = chapters[index];
  const section = chapter
    ? root.querySelector<HTMLElement>('[data-route="' + chapter.link + '"]')
    : root;
  if (!section) return;
  const hash = '#' + (chapter?.link ?? 'top');
  if (interactive) {
    if (location.hash !== hash) history.pushState(null, '', hash);
    const target = chapter ? section : document.querySelector<HTMLElement>('.site-header .brand');
    target?.focus({ preventScroll: true });
  }
  const instant = !interactive || matchMedia('(prefers-reduced-motion: reduce)').matches;
  scrollToSection(section, instant ? 'instant' : 'smooth');
}

export function sectionByHash(hash: string) {
  // As with the chapters, resolve the call in this document only. A native fragment
  // matching an element in a scaled iframe would also scroll its parent.
  if (hash === 'team-call') return document.querySelector<HTMLElement>('.closing-call');
  return hash === 'more' ? document.getElementById(hash) : null;
}

export function restoreHash(select: (index: number) => void, cancel: () => void) {
  const hash = location.hash.slice(1);
  const section = sectionByHash(hash);
  const requested = chapterByHash(hash);
  if (section) {
    cancel();
    scrollToSection(section);
  } else if (requested >= 0 || hash === 'top' || !hash) {
    cancel();
    select(requested);
  }
}

export type ReadingAnchor = 'bottom' | { node: HTMLElement; top: number };

function documentTop(node: HTMLElement) {
  const content = node.closest('#smooth-content')!;
  return node.getBoundingClientRect().top - content.getBoundingClientRect().top;
}

export function anchorPosition(anchor: ReadingAnchor) {
  if (anchor === 'bottom') return document.documentElement.scrollHeight - innerHeight;
  return documentTop(anchor.node) - Math.min(anchor.top, innerHeight / 3);
}

export function trackLowerSections(
  root: HTMLElement,
  anchor: { current: ReadingAnchor | undefined },
) {
  const sections = Array.from(
    root.closest('#smooth-content')!.querySelectorAll<HTMLElement>('#more, .closing'),
  );
  let width = innerWidth;
  let height = innerHeight;
  let frame = 0;
  function remember() {
    // A native chapter fragment can put the tools near the viewport while
    // static copy is being replaced. It is not a request to jump to the tools.
    if (!root.dataset.layout && chapterByHash(location.hash.slice(1)) >= 0) return;
    if (width !== innerWidth || height !== innerHeight || frame) return;
    const y = scrollY;
    if (y > 0 && document.documentElement.scrollHeight - innerHeight - y <= 1) {
      anchor.current = 'bottom';
      return;
    }
    const node = sections.findLast((section) => documentTop(section) - y < innerHeight * 0.35);
    anchor.current = node ? { node, top: documentTop(node) - y } : undefined;
  }
  function resize() {
    width = innerWidth;
    height = innerHeight;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        frame = 0;
        remember();
      });
    });
  }
  // Native fragment navigation and the first wheel input can precede hydration.
  if (scrollY > 0) remember();
  window.addEventListener('scroll', remember, { passive: true });
  window.addEventListener('resize', resize);
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener('scroll', remember);
    window.removeEventListener('resize', resize);
  };
}

export function followReading(
  root: HTMLElement,
  initial: number,
  select: (index: number) => void,
  lower: { current: ReadingAnchor | undefined },
) {
  const sections = Array.from(root.querySelectorAll<HTMLElement>('.deck-slide'));
  const guides = sections.map((section) => section.querySelector<HTMLElement>('.guide-copy'));
  const light = guides.map(() => -1);
  let width = innerWidth;
  let current = initial;
  let offset = 0;
  let frame = 0;
  function measure() {
    frame = 0;
    const readingLine = Math.min(innerHeight * 0.4, 340);
    const positions = sections.map((node) => node.getBoundingClientRect().top);
    current = scrollY < 2 ? -1 : positions.findLastIndex((y) => y <= readingLine);
    offset = current < 0 ? -scrollY : positions[current];
    for (const [index, guide] of guides.entries()) {
      if (!guide) continue;
      const progress = (innerHeight * 0.91 - positions[index]) / (innerHeight * 0.38);
      const value = Math.round(Math.min(1, Math.max(0, progress)) * 1000) / 1000;
      if (light[index] === value) continue;
      light[index] = value;
      guide.style.setProperty('--guide-light', String(value));
    }
    select(current);
  }
  function scroll() {
    if (!frame && width === innerWidth) frame = requestAnimationFrame(measure);
  }
  function resize() {
    if (matchMedia(desktopTour).matches) return;
    if (width === innerWidth && lower.current !== 'bottom') {
      scroll();
      return;
    }
    width = innerWidth;
    cancelAnimationFrame(frame);
    const anchor = lower.current;
    frame = requestAnimationFrame(() => {
      if (anchor) {
        window.scrollTo({ top: anchorPosition(anchor), behavior: 'instant' });
      } else if (current >= 0 && root.getBoundingClientRect().bottom > 0) {
        const section = sections[current];
        const top = section.getBoundingClientRect().top;
        const adjusted = Math.max(
          -section.offsetHeight + Math.min(innerHeight * 0.5, 250),
          Math.min(offset, innerHeight * 0.33),
        );
        window.scrollBy({ top: top - adjusted, behavior: 'instant' });
      }
      measure();
    });
  }
  function followHash() {
    restoreHash(
      (index) => readChapter(root, index, false),
      () => {
        cancelAnimationFrame(frame);
        frame = 0;
      },
    );
  }
  if (initial < 0 && location.hash) followHash();
  else if (lower.current)
    window.scrollTo({ top: anchorPosition(lower.current), behavior: 'instant' });
  else if (initial > 0) readChapter(root, initial, false);
  else if (initial === 0) window.scrollTo({ top: 0, behavior: 'instant' });
  if (scrollY > 0 || initial >= 0) measure();
  else scroll();
  window.addEventListener('scroll', scroll, { passive: true });
  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('hashchange', followHash);
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener('scroll', scroll);
    window.removeEventListener('resize', resize);
    window.removeEventListener('hashchange', followHash);
  };
}
