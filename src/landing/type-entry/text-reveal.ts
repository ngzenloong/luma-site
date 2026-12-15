import { milliseconds } from '../../ui/foundations/css-values.ts';
import { timeline } from '../../demo/rhythm.ts';

// A slow script may arrive after the static page has already shown this copy.
export function visibleFallback(node: HTMLElement) {
  const animation = node
    .getAnimations()
    .find((motion) => motion instanceof CSSAnimation && motion.animationName === 'wait-for-entry');
  if (!animation || !(animation.effect?.getComputedTiming().progress ?? 0)) return;
  const box = node.getBoundingClientRect();
  if (box.bottom > 0 && box.top < innerHeight) return animation;
}

function substitute(letter: string, seed: number) {
  if (!/^[a-z]$/i.test(letter)) return letter;
  const alphabet = /[iljtfr]/i.test(letter)
    ? 'iljtfr'
    : /[wm]/i.test(letter)
      ? 'wm'
      : 'abceghknopqsuvxyz';
  const pick = alphabet[seed % alphabet.length];
  return letter === letter.toUpperCase() ? pick.toUpperCase() : pick;
}

const characters = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

export function measure(source: HTMLElement) {
  const box = source.getBoundingClientRect();
  const height = parseFloat(getComputedStyle(source).lineHeight) || box.height;
  const range = document.createRange();
  const glyphs = [];
  let firstTop: number | undefined;
  const walker = document.createTreeWalker(source, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const text = walker.currentNode as Text;
    const weight = getComputedStyle(text.parentElement!).fontWeight;
    for (const { segment, index } of characters.segment(text.data)) {
      range.setStart(text, index);
      range.setEnd(text, index + segment.length);
      const rect = range.getBoundingClientRect();
      if (!rect.width) continue;
      firstTop ??= rect.top;
      glyphs.push({
        segment,
        weight,
        x: rect.left - box.left,
        y: Math.round((rect.top - firstTop) / height) * height,
        width: rect.width,
      });
    }
  }
  return { glyphs, height, width: box.width, boxHeight: box.height };
}

// A background page may not get another animation frame. Leave the real
// text visible before the browser suspends painting.
export function watchTextInterruptions(stop: () => void) {
  const events = new AbortController();
  const { signal } = events;
  window.addEventListener('blur', stop, { signal });
  document.addEventListener('visibilitychange', stop, { signal });
  window.addEventListener('resize', stop, { signal });
  window.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Tab') stop();
    },
    { signal, capture: true },
  );
  return events;
}

export function revealText(source: HTMLElement, trail: HTMLElement, delay: number) {
  let layout = measure(source);
  if (!layout.glyphs.length) return;
  const group = source.closest<HTMLElement>('[data-follow-caret]');
  const events = watchTextInterruptions(stop);
  const style = getComputedStyle(source);
  const order = Number(style.getPropertyValue('--entry-order'));
  const stagger = order ? order * milliseconds(style.getPropertyValue('--entry-step')) : 0;
  let begin = performance.now() + delay + stagger;
  const slots = Array.from({ length: 3 }, () => document.createElement('i'));
  let request = 0;
  let previous = -1;
  let previousSeed = -1;

  function stop() {
    if (events.signal.aborted) return;
    events.abort();
    cancelAnimationFrame(request);
    trail.replaceChildren();
    trail.removeAttribute('data-moving');
    trail.removeAttribute('style');
    source.style.removeProperty('clip-path');
    group?.style.removeProperty('--action-offset');
  }

  function render() {
    // A frame timestamp can predate the observer callback that started this reveal.
    const now = performance.now();
    const time = Math.max(0, (now - begin) / timeline.copy.titleMs);
    const { glyphs, height, width } = layout;
    if (time >= 1 || !glyphs.length) {
      stop();
      return;
    }
    const t = Math.min(1, time / 0.9);
    const progress = 1 - (1 - t) ** 1.45;
    const cursor = progress * (glyphs.length + slots.length);
    const count = Math.floor(cursor);
    const seed = Math.floor(now / timeline.copy.tickMs);
    const locked = Math.max(0, count - slots.length);
    const index = Math.min(count, glyphs.length - 1);
    const tip = glyphs[index];
    const edge = tip.x + tip.width * Math.min(1, cursor - index);
    const gap = Math.min(1, (glyphs.length + slots.length - cursor) / slots.length);
    trail.style.setProperty('--cursor-x', edge + 'px');
    trail.style.setProperty('--cursor-y', tip.y + 'px');
    trail.style.setProperty('--cursor-alpha', String(now < begin ? 0 : gap));
    if (group) {
      const offset =
        index === glyphs.length - 1 && cursor >= glyphs.length ? 0 : Math.min(0, edge - width);
      group.style.setProperty('--action-offset', offset + 'px');
    }

    if (count !== previous || seed !== previousSeed) {
      const next = glyphs[locked];
      if (!next) source.style.removeProperty('clip-path');
      else if (!locked) source.style.clipPath = 'inset(0 100% 0 0)';
      else {
        const top = next.y;
        const bottom = top + height;
        const upperEdge = top ? 'calc(' + top + 'px + var(--glyph-line-offset))' : '0px';
        const lowerEdge =
          bottom >= layout.boxHeight - 1
            ? 'calc(100% + var(--glyph-bleed))'
            : 'calc(' + bottom + 'px + var(--glyph-line-offset))';
        source.style.clipPath = `polygon(var(--glyph-overhang) var(--glyph-overhang), 110% var(--glyph-overhang), 110% ${upperEdge}, ${next.x}px ${upperEdge}, ${next.x}px ${lowerEdge}, var(--glyph-overhang) ${lowerEdge})`;
      }
      slots.forEach((slot, i) => {
        const glyph = glyphs[locked + i];
        slot.hidden = !glyph || locked + i >= count || !glyph.segment.trim();
        if (slot.hidden) return;
        slot.dataset.letter = substitute(glyph.segment, seed + (locked + i) * 11);
        slot.style.fontWeight = glyph.weight;
        slot.style.left = glyph.x + 'px';
        slot.style.top = glyph.y + 'px';
        slot.style.width = glyph.width + 'px';
      });
      previous = count;
      previousSeed = seed;
    }
    request = requestAnimationFrame(render);
  }

  let pressedAt: number | undefined;
  function resume() {
    if (pressedAt === undefined) return;
    begin += performance.now() - pressedAt;
    pressedAt = undefined;
    request = requestAnimationFrame(render);
  }
  const eventsInCapture = { signal: events.signal, capture: true, passive: true };
  window.addEventListener(
    'focusin',
    ({ target }) => {
      if (pressedAt !== undefined) return;
      if (target instanceof Element && target.closest('.deck-copy, .site-header')) return;
      stop();
    },
    eventsInCapture,
  );
  if (group) {
    group.addEventListener(
      'pointerdown',
      ({ target }) => {
        if (!(target instanceof Element) || !target.closest('button')) return;
        pressedAt = performance.now();
        cancelAnimationFrame(request);
      },
      eventsInCapture,
    );
    window.addEventListener('pointerup', resume, eventsInCapture);
    window.addEventListener('pointercancel', resume, eventsInCapture);
  }
  trail.replaceChildren(...slots);
  trail.setAttribute('data-moving', '');
  render();
  if (document.fonts.status === 'loading') {
    void document.fonts.ready.then(() => {
      if (!events.signal.aborted) {
        layout = measure(source);
        previous = -1;
      }
    });
  }
  return stop;
}
