import gsap from 'gsap';
import { timeline } from '../../demo/rhythm';

const workspaceParts =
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

export function watchFades(
  root: HTMLElement,
  groups: Iterable<HTMLElement>,
  workspace = false,
  retained?: HTMLElement | null,
) {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const states = new Map<HTMLElement, boolean>();
  const animations = new Map<HTMLElement, gsap.core.Timeline>();

  function finish(group: HTMLElement) {
    const animation = animations.get(group);
    if (!animation) return;
    animation.revert();
    animations.delete(group);
  }

  function fade(group: HTMLElement, entering: boolean) {
    if (states.get(group) === entering) return;
    const seen = states.has(group);
    if (!seen && group === retained) {
      if (entering) states.set(group, true);
      return;
    }
    states.set(group, entering);
    if (!seen && !entering) return;
    if (motion.matches || group.contains(document.activeElement)) {
      finish(group);
      return;
    }
    const { targets, stagger } = fadeOrder(group, workspace ? workspaceParts : '[data-fade]');
    const interrupted = animations.get(group)?.isActive();
    const saved = interrupted ? targets.map((node) => Number(getComputedStyle(node).opacity)) : [];
    finish(group);
    if (!targets.length) return;
    const tl = gsap.timeline();
    animations.set(group, tl);
    if (entering) {
      tl.from(targets, {
        opacity: (index: number) => saved[index] ?? 0,
        duration: timeline.group.enter,
        ease: timeline.ease,
        clearProps: 'opacity',
        stagger: stagger(
          Math.min(timeline.group.maxSpread, (targets.length - 1) * timeline.group.step),
        ),
      });
    } else {
      if (interrupted) tl.set(targets, { opacity: (index: number) => saved[index] });
      tl.to(targets, {
        opacity: 0,
        duration: timeline.group.exit,
        ease: timeline.ease,
        stagger: stagger(timeline.group.exitSpread),
      });
    }
  }
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!workspace) {
          if (!entry.isIntersecting) continue;
          observer.unobserve(entry.target);
        }
        fade(entry.target as HTMLElement, entry.isIntersecting);
      }
    },
    { rootMargin: '-32px 0px -24px' },
  );
  for (const group of groups) {
    observer.observe(group);
  }
  function skip(event: Event) {
    for (const group of animations.keys()) {
      if (event.target instanceof Node && group.contains(event.target)) finish(group);
    }
  }
  function reset() {
    for (const group of animations.keys()) finish(group);
  }
  motion.addEventListener('change', reset);
  root.addEventListener('focusin', skip, true);
  root.addEventListener('pointerdown', skip, true);
  return () => {
    observer.disconnect();
    reset();
    motion.removeEventListener('change', reset);
    root.removeEventListener('focusin', skip, true);
    root.removeEventListener('pointerdown', skip, true);
  };
}
