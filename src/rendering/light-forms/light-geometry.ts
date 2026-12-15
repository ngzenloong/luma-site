import type { AgentId } from '../../demo/gallery';

type Stop = [number, string];
type Ink = string | { kind: 'linear' | 'radial'; points: number[]; stops: Stop[] };
type Mark = { path: string; ink: Ink; alpha: number; stroke: number };
const { cos, sin, PI } = Math;
const compactDiameter = 96;
const ice = '#a7cde9',
  blue = '#4595d5',
  deep = '#16448c',
  paper = '#fff1d9',
  rust = '#bb260e',
  gold = '#ff7e3b',
  lilac = '#bda2f7';
const linear = (x: number, y: number, u: number, v: number, ...stops: Stop[]): Ink => ({
  kind: 'linear',
  points: [x, y, u, v],
  stops,
});
const radial = (x: number, y: number, r: number, ...stops: Stop[]): Ink => ({
  kind: 'radial',
  points: [x, y, r],
  stops,
});
const circle = (r: number, x = 0, y = 0) =>
  'M' +
  (x - r) +
  ' ' +
  y +
  'a' +
  r +
  ' ' +
  r +
  ' 0 1 0 ' +
  2 * r +
  ' 0a' +
  r +
  ' ' +
  r +
  ' 0 1 0 ' +
  -2 * r +
  ' 0Z';
function rotate(x: number, y: number, t: number) {
  return (x * cos(t) - y * sin(t)).toFixed(3) + ' ' + (x * sin(t) + y * cos(t)).toFixed(3);
}
function star(n: number, r: number, inner: number) {
  return (
    Array.from(
      { length: n * 2 },
      (_, i) => (i ? 'L' : 'M') + rotate(0, i % 2 ? inner : r, (PI * i) / n),
    ).join('') + 'Z'
  );
}

export function lightGeometry(agent: AgentId, diameter: number) {
  const marks: Mark[] = [];
  const mark = (path: string, ink: Ink, alpha = 1, stroke = 0) =>
    marks.push({ path, ink, alpha, stroke });
  const compact = diameter < compactDiameter;
  const spot = (r: number, ...stops: Stop[]) => mark(circle(r), radial(0, 0, r, ...stops));
  switch (agent) {
    case 'engineering': {
      const layers = compact ? Math.min(18, Math.max(6, Math.round(diameter * 0.27))) : 36;
      const band = linear(
        0,
        -326,
        0,
        326,
        [0, '#541707'],
        [0.17, rust],
        [0.34, gold],
        [0.52, paper],
        [0.68, ice],
        [0.83, blue],
        [1, '#113263'],
      );
      const white = linear(
        0,
        -320,
        0,
        320,
        [0, '#756863'],
        [0.4, '#eee6d9'],
        [0.63, '#d8e7ef'],
        [1, '#7891aa'],
      );
      const rowHeight = 648 / layers;
      for (let i = 0; i < layers; i++) {
        const y = (i + 0.5) * rowHeight - 324;
        const edge = 405 - Math.abs(y) * 0.625,
          cut = Math.abs(y) < 161 ? 178 - Math.abs(y) * 0.62 : 0;
        const shift = compact ? 22 : 39 - 9 * cos(y * 0.006);
        const h = rowHeight * (compact ? 0.63 : 0.59);
        for (const [a, b] of cut
          ? [
              [-edge, -cut],
              [cut, edge],
            ]
          : [[-edge, edge]]) {
          const stripe = (l: number, r: number, ink: Ink, alpha: number) =>
            mark('M' + l + ' ' + (y - h / 2) + 'H' + r + 'v' + h + 'H' + l + 'Z', ink, alpha);
          stripe(a + shift, b + shift, white, 0.92);
          stripe(a - shift, b - shift, band, 0.96);
          stripe(
            a + shift,
            b - shift,
            white,
            0.13 + 0.27 * (0.5 + 0.5 * sin(y * 0.013 + (a > 0 ? 1 : -1))),
          );
        }
      }
      break;
    }
    case 'design': {
      spot(498, [0, deep], [0.66, '#0e3263'], [0.79, '#224e7e'], [1, '#04162f00']);
      mark(
        circle(399),
        radial(
          7,
          -4,
          403,
          [0, '#0d3978'],
          [0.22, '#266ab0'],
          [0.46, '#519fdc'],
          [0.6, '#a0d3f8'],
          [0.69, '#edf2ea'],
          [0.735, paper],
          [0.815, '#ffad71'],
          [0.896, '#dc4822'],
          [0.97, '#9c1f0b'],
          [1, '#4f1008'],
        ),
      );
      mark(
        circle(398),
        radial(-115, -139, 483, [0, '#ffffff44'], [0.85, '#ffffff00'], [1, '#04111f19']),
      );
      break;
    }
    case 'content': {
      const n = compact ? Math.min(24, Math.max(10, Math.round(diameter * 0.4))) : 24;
      const gap = 0.56,
        step = (PI * 2 - 2 * gap) / (n - 1);
      spot(
        340,
        [0, gold],
        [0.32, '#a44924'],
        [0.49, '#7b6597'],
        [0.69, '#1b3054'],
        [1, '#09112200'],
      );
      const rays = radial(
        0,
        17,
        450,
        [0, paper],
        [0.17, gold],
        [0.34, lilac],
        [0.58, '#d2dafa'],
        [1, '#9dbbdb78'],
      );
      for (let i = 0; i < n; i++) {
        const a = gap + i * step - 0.03;
        const len = 427 + 19 * cos(4 * a) + 11 * sin(3 * a);
        const w = step * (compact ? 86 : 81);
        mark(
          'M0 15L' + rotate(-w, 159, a) + 'L' + rotate(0, len, a) + 'L' + rotate(w, 159, a) + 'Z',
          rays,
        );
      }
      spot(190, [0, '#fffce3'], [0.32, '#ffbc78d0'], [1, '#ffcaff00']);
      mark(star(8, compact ? 72 : 91, 13), paper, 0.89);
      mark('M0 21L-260 431L260 431Z', '#070708');
      break;
    }
    case 'security': {
      const n = compact ? Math.max(4, Math.floor(diameter * 0.2)) : 21;
      for (const sign of [-1, 1]) {
        const band = linear(
          0,
          0,
          0,
          sign * 375,
          [0, '#fffbed'],
          [0.26, sign === 1 ? ice : '#ffcb93'],
          [0.75, sign === 1 ? blue : gold],
          [1, sign === 1 ? deep : rust],
        );
        for (let i = -n; i <= n; i++) {
          const u = i / n,
            x = 345 * u,
            y = sign * (380 - 110 * u * u);
          mark(
            'M' +
              25 * u +
              ' 0C' +
              -70 * u +
              ' ' +
              sign * 150 +
              ' ' +
              x * 0.93 +
              ' ' +
              y * 0.82 +
              ' ' +
              x +
              ' ' +
              y,
            band,
            1,
            compact ? 176 / n : 10,
          );
        }
      }
      spot(235, [0, '#fff'], [0.14, paper], [0.38, '#fff1d98c'], [1, '#ff7e3b00']);
      break;
    }
    case 'qa': {
      spot(483, [0, '#124b83'], [0.47, '#162542'], [1, '#040d1600']);
      const petals = radial(
        0,
        0,
        440,
        [0, paper],
        [0.15, gold],
        [0.31, rust],
        [0.48, lilac],
        [0.7, ice],
        [0.9, '#f4f2eb'],
        [1, ice],
      );
      for (let i = 0; i < 6; i++) {
        const theta = (PI * i) / 3 - 0.021;
        const xy = (x: number, y: number) => rotate(x, y, theta);
        mark(
          'M0 0C' +
            xy(-20, 115) +
            ' ' +
            xy(-202, 406) +
            ' ' +
            xy(0, 430) +
            'C' +
            xy(202, 406) +
            ' ' +
            xy(20, 115) +
            ' 0 0Z',
          petals,
        );
      }
      spot(245, [0, paper], [0.34, '#ff7e3bb3'], [0.72, '#ffe3c960'], [1, '#fbc8ff00']);
      mark(star(8, 116, 14), paper, 0.92);
      break;
    }
  }
  return marks;
}

const softness: Record<AgentId, number> = {
  engineering: 0.55,
  design: 1.8,
  content: 1.5,
  security: 1.25,
  qa: 1.7,
};

// The 1000-unit drawing scales with the surface. Cap its blur in CSS pixels
// so the glow can spread without widening the silhouette's edge.
const maxEdgeBlur = 0.55;
export function edgeBlur(agent: AgentId, diameter: number) {
  if (diameter < compactDiameter) return 0;
  return Math.min(softness[agent], (maxEdgeBlur * 1000) / diameter);
}

export function drawPrint(el: HTMLCanvasElement, agent: AgentId, diameter: number) {
  const size = el.width;
  const compact = diameter < compactDiameter;
  const inkLayer = document.createElement('canvas');
  inkLayer.width = inkLayer.height = size;
  const ctx = inkLayer.getContext('2d', { willReadFrequently: compact })!;
  ctx.setTransform(size / 1000, 0, 0, size / 1000, size / 2, size / 2);
  const colors = new Map<Ink, CanvasGradient>();
  for (const { ink, path, alpha, stroke } of lightGeometry(agent, diameter)) {
    let paint: string | CanvasGradient;
    if (typeof ink === 'string') paint = ink;
    else {
      let gradient = colors.get(ink);
      if (!gradient) {
        const [x, y, a, b] = ink.points;
        gradient =
          ink.kind === 'linear'
            ? ctx.createLinearGradient(x, y, a, b)
            : ctx.createRadialGradient(x, y, 0, x, y, a);
        for (const [t, color] of ink.stops) gradient.addColorStop(t, color);
        colors.set(ink, gradient);
      }
      paint = gradient;
    }
    const curve = new Path2D(path);
    ctx.globalAlpha = alpha;
    if (stroke) {
      ctx.strokeStyle = paint;
      ctx.lineWidth = stroke;
      ctx.stroke(curve);
    } else {
      ctx.fillStyle = paint;
      ctx.fill(curve);
    }
  }
  const out = el.getContext('2d', { willReadFrequently: compact })!;
  out.fillStyle = '#070708';
  out.fillRect(0, 0, size, size);
  out.save();
  const blur = (edgeBlur(agent, diameter) * size) / 1000;
  if (blur) out.filter = 'blur(' + blur + 'px)';
  out.drawImage(inkLayer, 0, 0);
  out.globalCompositeOperation = 'screen';
  out.filter = 'blur(' + Math.max(0.85, size * 0.028) + 'px)';
  out.globalAlpha = (agent === 'content' ? 0.24 : 0.15) * (compact ? 0.5 : 1);
  out.drawImage(inkLayer, 0, 0);
  out.restore();
  if (diameter > 100) grain(out, size);
}
function grain(ctx: CanvasRenderingContext2D, size: number) {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 191;
  const c = tile.getContext('2d')!,
    noise = c.createImageData(191, 191);
  let seed = 241;
  for (let i = 0; i < noise.data.length; i += 4) {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    noise.data[i] = noise.data[i + 1] = noise.data[i + 2] = seed & 255;
    noise.data[i + 3] = 255;
  }
  c.putImageData(noise, 0, 0);
  ctx.save();
  ctx.globalAlpha = 0.07;
  ctx.globalCompositeOperation = 'overlay';
  ctx.fillStyle = ctx.createPattern(tile, 'repeat')!;
  ctx.fillRect(0, 0, size, size);
  ctx.restore();
}

export function sourceFor(agent: AgentId, size: number, diameter: number) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  drawPrint(canvas, agent, diameter);
  return canvas;
}
export function watchPixels(
  element: HTMLElement,
  draw: (size: number, diameter: number) => void,
  icon = false,
) {
  let prev = 0,
    prevDetail = 0;
  let timer = 0;
  let d = 0;
  const update = () => {
    if (!d) return;
    const pixels = Math.min(
      icon ? 256 : 3072,
      Math.ceil(d * Math.max(icon ? 2 : 1, devicePixelRatio)),
    );
    const detail = Math.min(Math.round(d), compactDiameter);
    if (pixels !== prev || detail !== prevDetail) {
      prev = pixels;
      prevDetail = detail;
      draw(pixels, d);
    }
  };
  const queue = () => {
    clearTimeout(timer);
    if (!prev || icon) update();
    else timer = window.setTimeout(update, 110);
  };
  const resize = new ResizeObserver(([entry]) => {
    d = entry.contentRect.width;
    queue();
  });
  resize.observe(element);
  let density: MediaQueryList;
  const changed = () => {
    density?.removeEventListener('change', changed);
    density = matchMedia('(resolution: ' + devicePixelRatio + 'dppx)');
    density.addEventListener('change', changed);
    queue();
  };
  changed();
  return () => {
    resize.disconnect();
    clearTimeout(timer);
    density.removeEventListener('change', changed);
  };
}
