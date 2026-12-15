import { measure } from './text-reveal';
import { power3Out, timeline } from '../../demo/rhythm';

type Glyph = ReturnType<typeof measure>['glyphs'][number];
type Line = { glyphs: Glyph[]; width: number; y: number };
type Layout = { lines: Line[]; height: number; size: number; family: string };
const active = new WeakMap<HTMLElement, Layout>();

export function titleLayout(source: HTMLElement): Layout {
  const current = active.get(source);
  if (current) return current;
  const { glyphs, height } = measure(source);
  const style = getComputedStyle(source);
  const top =
    source.getBoundingClientRect().top - source.closest('.deck-title')!.getBoundingClientRect().top;
  const lines: Line[] = [];
  for (const glyph of glyphs) {
    const y = top + glyph.y;
    if (lines.at(-1)?.y !== y) lines.push({ y, glyphs: [], width: 0 });
    const line = lines.at(-1)!;
    line.glyphs.push(glyph);
    line.width = glyph.x + glyph.width;
  }
  return { lines, height, size: parseFloat(style.fontSize), family: style.fontFamily };
}

const alphabets = ['iljtfr', 'abceghknopqsuvxyz', 'ABCEFGHJKNOPQRSTUVXYZ'];
function scrambleGlyph(width: number, seed: number) {
  const letters = alphabets[width < 0.39 ? 0 : width < 0.61 ? 1 : 2];
  return letters[seed % letters.length];
}
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

function edge(line: Line | undefined, ratio: number) {
  if (!line) return 0;
  const point = ratio * line.glyphs.length;
  const i = Math.floor(point);
  const glyph = line.glyphs[i];
  return glyph ? glyph.x + glyph.width * (point - i) : line.width;
}

export function morphTitle(source: HTMLElement, trail: HTMLElement, from: Layout) {
  const to = titleLayout(source);
  if (!from.lines.length || !to.lines.length) return;
  const group = source.closest<HTMLElement>('.deck-title')!;
  const offset = source.getBoundingClientRect().top - group.getBoundingClientRect().top;
  const action = group.querySelector<HTMLElement>('[data-title-action]');
  const available =
    group.clientWidth - (action?.offsetWidth ?? 0) - parseFloat(getComputedStyle(group).columnGap);
  const rows = Array.from({ length: Math.max(from.lines.length, to.lines.length) }, (_, i) => {
    const a = from.lines[i],
      b = to.lines[i];
    const slots = Array.from(
      { length: Math.max(a?.glyphs.length ?? 0, b?.glyphs.length ?? 0) },
      () => document.createElement('i'),
    );
    return { a, b, slots };
  });
  const events = new AbortController();
  let request = 0;
  let start = performance.now();
  function stop() {
    cancelAnimationFrame(request);
    events.abort();
    active.delete(source);
    trail.replaceChildren();
    trail.removeAttribute('data-moving');
    trail.removeAttribute('style');
    source.removeAttribute('data-morphing');
    group.style.removeProperty('--action-offset');
    group.style.removeProperty('--action-alpha');
  }
  function render() {
    const now = performance.now();
    const time = Math.min(1, (now - start) / timeline.copy.morphMs);
    if (time >= 1) {
      stop();
      return;
    }
    const t = power3Out(Math.max(0, Math.min(1, (time - 0.11) / 0.87)));
    const seed = Math.floor((now - start) / timeline.copy.morphTickMs);
    const height = mix(from.height, to.height, t);
    const size = mix(from.size, to.size, t);
    const family = time < 0.23 ? from.family : to.family;
    const lines: Line[] = [];
    trail.style.fontSize = size + 'px';
    trail.style.lineHeight = height + 'px';
    trail.style.fontFamily = family;
    for (const { a, b, slots } of rows) {
      const count = Math.round(mix(a?.glyphs.length ?? 0, b?.glyphs.length ?? 0, t));
      const y = mix(a?.y ?? b.y, b?.y ?? a.y, t);
      const width = mix(a?.width ?? 0, b?.width ?? 0, t);
      const glyphs: Glyph[] = [];
      for (let i = 0; i < slots.length; i++) {
        const slot = slots[i];
        slot.hidden = i >= count;
        if (slot.hidden) continue;
        const ratio = i / count;
        const left = mix(edge(a, ratio), edge(b, ratio), t);
        const right = mix(edge(a, (i + 1) / count), edge(b, (i + 1) / count), t);
        const old = a?.glyphs[i],
          goal = b?.glyphs[i];
        const keep = old && time < 0.09 * (1 - ratio);
        const resolved = goal && time > 0.36 + 0.51 * ratio;
        const sample = time < 0.22 ? old : goal;
        const advance = (right - left) / size;
        const random = scrambleGlyph(advance, seed * 23 + i * 37 + ((i * i + seed * i) % 29));
        const segment = keep
          ? old.segment
          : resolved
            ? goal.segment
            : sample?.segment === ' '
              ? ' '
              : random;
        const weight = sample?.weight ?? '300';
        glyphs.push({ x: left, y, width: right - left, segment, weight });
        slot.dataset.letter = segment;
        slot.style.fontWeight = weight;
        slot.style.width = Math.max(0, right - left) + 'px';
        const scale =
          keep || resolved
            ? 1
            : Math.min(1, advance / (advance < 0.39 ? 0.34 : advance < 0.61 ? 0.56 : 0.73));
        slot.style.transform =
          'translate(' + left + 'px,' + (y - offset) + 'px) scaleX(' + scale + ')';
      }
      if (count) lines.push({ y, width, glyphs });
    }
    const end = lines[0].width;
    group.style.setProperty('--action-offset', Math.min(available, end) - to.lines[0].width + 'px');
    group.style.setProperty(
      '--action-alpha',
      String(Math.max(0, Math.min(1, (available - end + 6) / 24))),
    );
    active.set(source, { lines, height, size, family });
    request = requestAnimationFrame(render);
  }
  trail.replaceChildren(...rows.flatMap((row) => row.slots));
  source.setAttribute('data-morphing', '');
  trail.setAttribute('data-moving', '');
  trail.style.setProperty('--cursor-alpha', '0');
  const { signal } = events;
  window.addEventListener('resize', stop, { signal });
  window.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Tab') stop();
    },
    { signal },
  );
  action?.addEventListener(
    'pointerdown',
    (event) => {
      if (!event.isPrimary) return;
      const paused = performance.now();
      cancelAnimationFrame(request);
      const resume = () => {
        window.removeEventListener('pointerup', resume);
        window.removeEventListener('pointercancel', resume);
        window.removeEventListener('blur', resume);
        start += performance.now() - paused;
        request = requestAnimationFrame(render);
      };
      window.addEventListener('pointerup', resume, { signal });
      window.addEventListener('pointercancel', resume, { signal });
      window.addEventListener('blur', resume, { signal });
    },
    { signal },
  );
  render();
  return { stop, freeze: stop };
}
