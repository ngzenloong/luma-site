import gsap from 'gsap';
import { timeline } from '../../demo/rhythm';

export const workspaceParts =
  '.window-context > *, .window-actions > button, .team-label, .crew button, .discussion-header, .chat-log > *, [data-ui="message"], .work-output > [data-ui=view-switcher], .output-body';
function fadeOrder(root: HTMLElement, selector: string) {
  const bounds = root.getBoundingClientRect();
  const targets: HTMLElement[] = [];
  const offsets: number[] = [];
  for (const node of root.querySelectorAll<HTMLElement>(selector)) {
    const box = node.getBoundingClientRect();
    if (!box.width || !box.height || box.bottom <= bounds.top || box.top >= bounds.bottom) continue;
    const across = Math.max(0, (box.left - bounds.left) / bounds.width);
    const down = Math.max(0, (box.top - bounds.top) / bounds.height);
    targets.push(node);
    offsets.push(down * 0.8 + across * 0.2);
  }
  const first = Math.min(...offsets);
  const span = Math.max(0.48, Math.max(...offsets) - first);
  return {
    targets,
    stagger: (seconds: number) => (index: number) => (seconds * (offsets[index] - first)) / span,
  };
}

export function revealChapter(host: HTMLElement, tl: gsap.core.Timeline) {
  const active = host.querySelector<HTMLElement>('[data-layer=active] .demo-window')!;
  const parts = fadeOrder(
    active,
    '[data-thread-title], .work-output > [data-ui=view-switcher] button[aria-pressed=true]',
  );
  if (parts.targets.length)
    tl.from(
      parts.targets,
      {
        opacity: 0,
        duration: timeline.chapter.reveal,
        stagger: parts.stagger(timeline.chapter.spread),
        clearProps: 'opacity',
      },
      timeline.chapter.delay,
    );
}

// Prepare the reveal only when the content exists. Leaving the viewport pauses
// playback independently and must never hide a window that was already read.
export function watchFades(
  root: HTMLElement,
  groups: Iterable<HTMLElement>,
  selector = '[data-fade]',
) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  if (motion.matches) return;
  const animations = new Map<HTMLElement, gsap.core.Timeline>();
  const events = new AbortController();
  const observer = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting || events.signal.aborted) continue;
      observer.unobserve(target);
      reveal(target as HTMLElement);
    }
  });

  function reveal(group: HTMLElement) {
    if (group.contains(document.activeElement)) return;
    const { targets, stagger } = fadeOrder(group, selector);
    if (!targets.length) return;
    const { enter, maxSpread, step } = timeline.group;
    const animation = gsap.timeline({
      onComplete: () => {
        animations.delete(group);
      },
    });
    animations.set(group, animation);
    animation.from(targets, {
      opacity: 0,
      duration: enter,
      ease: timeline.ease,
      clearProps: 'opacity',
      stagger: stagger(Math.min(maxSpread, (targets.length - 1) * step)),
    });
  }

  for (const group of groups) {
    const rect = group.getBoundingClientRect();
    if (rect.bottom > 0 && rect.top < innerHeight) reveal(group);
    else observer.observe(group);
  }
  function skip(event: Event) {
    for (const [group, animation] of animations) {
      if (event.target instanceof Node && group.contains(event.target)) {
        animation.revert();
        animations.delete(group);
      }
    }
  }
  function finish() {
    events.abort();
    observer.disconnect();
    for (const animation of animations.values()) animation.revert();
    animations.clear();
  }
  motion.addEventListener('change', finish, { signal: events.signal });
  root.addEventListener('focusin', skip, { capture: true, signal: events.signal });
  root.addEventListener('pointerdown', skip, { capture: true, signal: events.signal });
  return finish;
}
