import { timeline } from '../demo/rhythm';
import { pixels } from '../ui/foundations/css-values';

import { useLayoutEffect, useRef, type ReactElement } from 'react';
import './scroll-area.css';

type Axis = 'x' | 'y';

function scrollRail(view: HTMLElement, rail: HTMLElement, axis: Axis) {
  const style = getComputedStyle(rail);
  const thumbMin = pixels(style.getPropertyValue('--scroll-thumb-min'));
  const fade = pixels(style.getPropertyValue('--scroll-fade'));
  const vertical = axis === 'y';
  const thumb = rail.firstElementChild as HTMLElement;
  const position = () => (vertical ? view.scrollTop : view.scrollLeft);
  const pointer = (event: PointerEvent) => (vertical ? event.clientY : event.clientX);
  let ratio = 0;
  let origin = 0;
  let start = 0;
  let dragging = false;

  function update() {
    const size = vertical ? view.clientHeight : view.clientWidth;
    const total = vertical ? view.scrollHeight : view.scrollWidth;
    const range = total - size;
    const offset = position();
    const track = vertical ? rail.clientHeight : rail.clientWidth;
    const length = Math.min(track, Math.max(thumbMin, (track * size) / Math.max(1, total)));
    return () => {
      ratio = range > 1 ? (track - length) / range : 0;
      rail.toggleAttribute('data-overflow', ratio > 0);
      thumb.style[vertical ? 'height' : 'width'] = length + 'px';
      thumb.style.transform =
        'translate' + axis.toUpperCase() + '(' + Math.round(offset * ratio) + 'px)';
      if (vertical) {
        view.style.setProperty('--fade-start', Math.max(0, Math.min(fade, offset)) + 'px');
        view.style.setProperty('--fade-end', Math.max(0, Math.min(fade, range - offset)) + 'px');
      }
    };
  }

  function down(event: PointerEvent) {
    if (!ratio || event.button !== 0) return;
    event.preventDefault();
    dragging = true;
    rail.setPointerCapture(event.pointerId);
    rail.setAttribute('data-dragging', '');
    origin = pointer(event);
    start = position();
  }
  function move(event: PointerEvent) {
    if (!dragging || !ratio) return;
    const next = start + (pointer(event) - origin) / ratio;
    if (vertical) view.scrollTop = next;
    else view.scrollLeft = next;
  }
  function end() {
    dragging = false;
    rail.removeAttribute('data-dragging');
  }
  rail.addEventListener('pointerdown', down);
  rail.addEventListener('pointermove', move);
  rail.addEventListener('lostpointercapture', end);
  return {
    update,
    destroy() {
      rail.removeEventListener('pointerdown', down);
      rail.removeEventListener('pointermove', move);
      rail.removeEventListener('lostpointercapture', end);
    },
  };
}

const measures = new Set<() => () => void>();
let scheduled = 0;
function scheduleRails() {
  if (scheduled) return;
  scheduled = requestAnimationFrame(() => {
    scheduled = 0;
    const writes = Array.from(measures, (read) => read());
    measures.clear();
    for (const apply of writes) apply();
  });
}

export function ScrollArea({
  children,
  region,
}: {
  children: ReactElement;
  region?: 'crew' | 'code' | 'mini';
}) {
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const area = root.current!;
    const view = area.firstElementChild as HTMLElement;
    const rails = Array.from(area.querySelectorAll<HTMLElement>(':scope > [data-rail]'), (rail) =>
      scrollRail(view, rail, rail.dataset.rail as Axis),
    );
    let timer = 0;
    function schedule() {
      for (const rail of rails) measures.add(rail.update);
      scheduleRails();
    }
    function scroll() {
      area.setAttribute('data-scrolling', '');
      window.clearTimeout(timer);
      timer = window.setTimeout(() => area.removeAttribute('data-scrolling'), timeline.railIdleMs);
      schedule();
    }
    const sizes = new ResizeObserver(schedule);
    function observe() {
      sizes.disconnect();
      sizes.observe(view);
      for (const node of view.children) sizes.observe(node);
      schedule();
    }
    const changes = new MutationObserver(observe);
    changes.observe(view, { childList: true });
    view.addEventListener('scroll', scroll, { passive: true });
    observe();
    return () => {
      for (const rail of rails) measures.delete(rail.update);
      window.clearTimeout(timer);
      sizes.disconnect();
      changes.disconnect();
      view.removeEventListener('scroll', scroll);
      for (const rail of rails) rail.destroy();
    };
  }, []);
  return (
    <div ref={root} className="scroll-area" data-region={region}>
      {children}
      <div data-rail="y" aria-hidden="true">
        <i />
      </div>
      {region === 'code' && (
        <div data-rail="x" aria-hidden="true">
          <i />
        </div>
      )}
    </div>
  );
}
