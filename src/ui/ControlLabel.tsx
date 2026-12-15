import { useLayoutEffect, useRef } from 'react';
import './control-label.css';

const labels = new Set<HTMLSpanElement>();
let observer: ResizeObserver | undefined;
let canvas: CanvasRenderingContext2D | null | undefined;

function measureLabels(runs: Iterable<HTMLSpanElement>) {
  canvas ??= document.createElement('canvas').getContext('2d');
  if (!canvas) return;
  const context = canvas;
  const measurements = Array.from(runs, (run) => {
    const box = run.getBoundingClientRect();
    const style = getComputedStyle(run);
    const lineSize = parseFloat(style.height);
    const label = run.textContent?.trim();
    if (!label || !box.height || lineSize > parseFloat(style.lineHeight) + 1) return { run };

    context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const { actualBoundingBoxAscent, actualBoundingBoxDescent } = context.measureText(label);
    const anchor = run.lastElementChild!.getBoundingClientRect();
    const baseline = ((anchor.top - box.top) * lineSize) / box.height;
    return {
      run,
      height: actualBoundingBoxAscent + actualBoundingBoxDescent,
      shift: actualBoundingBoxAscent - baseline,
    };
  });
  for (const { run, height, shift } of measurements) {
    const label = run.parentElement!;
    if (height && shift !== undefined) {
      label.style.setProperty('--control-ink-height', height + 'px');
      label.style.setProperty('--control-ink-shift', shift + 'px');
    } else {
      label.style.removeProperty('--control-ink-height');
      label.style.removeProperty('--control-ink-shift');
    }
  }
}

// A cached face can finish without a loadingdone event in WebKit.
function refreshFonts() {
  const active = observer;
  void document.fonts.ready.then(() => {
    if (active === observer) measureLabels(labels);
  });
}

export function ControlLabel({ label }: { label: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const run = ref.current!;
    if (!observer) {
      observer = new ResizeObserver((entries) =>
        measureLabels(entries.map(({ target }) => target as HTMLSpanElement)),
      );
      document.fonts.addEventListener('loading', refreshFonts);
      if (document.fonts.status === 'loading') refreshFonts();
    }
    const resize = observer;
    labels.add(run);
    resize.observe(run);
    return () => {
      resize.unobserve(run);
      labels.delete(run);
      if (!labels.size) {
        resize.disconnect();
        observer = undefined;
        document.fonts.removeEventListener('loading', refreshFonts);
      }
    };
  }, [label]);
  return (
    <span data-control-label="">
      <span className="control-label-run" ref={ref}>
        {label}
        <span className="control-label-baseline" aria-hidden="true" />
      </span>
    </span>
  );
}
