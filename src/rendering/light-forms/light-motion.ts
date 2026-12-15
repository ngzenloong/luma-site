import { sourceFor, watchPixels } from './light-geometry';
import type { AgentId } from '../../demo/gallery';

type Point = { x: number; y: number };
type Pose = Point & { focus: number };
type View = {
  host: HTMLElement;
  draw: (pose: Pose) => void;
  pose: Pose;
  aim: Pose;
  eased: Pose;
  queued: Point | null;
  until: number;
  active: boolean;
  // Only the spotlight is driven by playback. Other icons keep their usual pointer tracking.
  speaking?: boolean;
};
const views = new Set<View>();
const resting = { x: 0, y: 0, focus: 0 };
const tracking = {
  pointerHoldMs: 1580,
  pointerPriorityMs: 400,
  handoffHoldMs: 1140,
  approachMs: 83,
  releaseMs: 152,
};
let frame = 0;
let prior = 0;
let idle: number | undefined;
let pointer: Point | undefined;
let moved = false;
let previousPointer = 0;
const now = () => performance.now();

function aim(view: View, target: Point, peer: boolean) {
  const rect = view.host.getBoundingClientRect();
  const dx = target.x - rect.left - rect.width / 2;
  const dy = target.y - rect.top - rect.height / 2;
  const distance = Math.hypot(dx, dy);
  const radius = Math.max(8, rect.width / 2);
  const proximity = Math.max(0, 1 - distance / 510);
  const gain = (peer ? 0.58 : proximity ** 1.5) / Math.hypot(distance, radius * 0.62);
  const focus = peer ? 0 : Math.max(0, 1 - distance / (radius * 2.6)) ** 2;
  view.aim = { x: dx * gain, y: dy * gain, focus };
}

function difference(a: Pose, b: Pose) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(a.focus - b.focus);
}

function approach(pose: Pose, target: Pose, amount: number) {
  pose.x += (target.x - pose.x) * amount;
  pose.y += (target.y - pose.y) * amount;
  pose.focus += (target.focus - pose.focus) * amount;
}

function animate(time: number) {
  frame = 0;
  let moving = false;
  let nextIdle = Infinity;
  // Account for slow frames while tracking, without integrating time spent idle.
  const dt = prior ? Math.min(tracking.approachMs, Math.max(0, time - prior)) : 16;
  prior = time;
  for (const view of views) {
    if (!view.active || view.speaking === false) continue;
    if (moved && pointer && view.until > time) {
      view.queued = null;
      view.until = 0;
    }
    if (view.queued) {
      aim(view, view.queued, true);
      view.queued = null;
    } else if (time >= view.until) {
      if (pointer && time - previousPointer < tracking.pointerHoldMs) {
        if (moved || view.until > 0) aim(view, pointer, false);
        nextIdle = Math.min(nextIdle, previousPointer + tracking.pointerHoldMs);
      } else if (view.speaking) {
        // Combine a slow turn with a quicker, smaller nod.
        const t = time / 1000;
        view.aim = {
          x: 0.32 * Math.sin(1.8 * t) + 0.11 * Math.sin(3.6 * t),
          y: 0.16 * Math.cos(2.6 * t) + 0.14 * Math.sin(7 * t),
          focus: 0.24 + 0.14 * Math.sin(5.4 * t),
        };
        moving = true;
      } else view.aim = resting;
      view.until = 0;
    }
    if (view.until > time) nextIdle = Math.min(nextIdle, view.until);
    const gap = difference(view.aim, view.pose);
    if (gap + difference(view.aim, view.eased) < 0.003) {
      if (gap > 0) {
        Object.assign(view.pose, view.aim);
        Object.assign(view.eased, view.aim);
        view.draw(view.pose);
      }
      continue;
    }
    const response = view.aim !== resting ? tracking.approachMs : tracking.releaseMs;
    const amount = 1 - Math.exp(-dt / response);
    approach(view.eased, view.aim, amount);
    approach(view.pose, view.eased, amount);
    view.draw(view.pose);
    moving = true;
  }
  moved = false;
  if (moving) start();
  else {
    prior = 0;
    if (nextIdle < Infinity) idle = window.setTimeout(start, Math.max(0, nextIdle - time) + 35);
  }
}

function start() {
  if (idle !== undefined) {
    window.clearTimeout(idle);
    idle = undefined;
  }
  if (!frame && !document.hidden) frame = requestAnimationFrame(animate);
}
function onPageVisibility() {
  if (document.hidden) {
    cancelAnimationFrame(frame);
    window.clearTimeout(idle);
    frame = prior = 0;
    idle = undefined;
  } else reset();
}
function follow(event: PointerEvent) {
  if (event.pointerType === 'touch' && event.type === 'pointermove') return;
  pointer = { x: event.clientX, y: event.clientY };
  previousPointer = now();
  moved = true;
  start();
}
function reset() {
  pointer = undefined;
  for (const view of views) view.until = 0;
  start();
}

function relief(agent: AgentId, x: number, y: number) {
  const r = Math.sqrt(x * x + y * y);

  switch (agent) {
    case 'design':
      return Math.sqrt(Math.max(0, 1 - 1.45 * r * r));
    case 'engineering':
      return Math.abs(x) * 0.8 + 0.2 * Math.cos(y * 9);
    case 'content':
      return (1 - r) * 0.55 + 0.45 * Math.cos(Math.atan2(y, x) * 12) * r;
    case 'security':
      return 0.68 * Math.sqrt(Math.max(0, 1 - r * r)) - 0.26 * x;
    case 'qa':
      return Math.cos(6 * Math.atan2(y, x)) * r * 0.48 + 0.38 * (1 - r);
  }
}

const iconFields = new Map<
  string,
  { original: HTMLCanvasElement; texels: Uint8ClampedArray; field: Float32Array }
>();
function iconField(agent: AgentId, size: number, diameter: number) {
  const key = [agent, size, Math.round(diameter)].join('/');
  const existing = iconFields.get(key);
  if (existing) return existing;
  const original = sourceFor(agent, size, diameter);
  const plane = original.getContext('2d')!;
  const texels = plane.getImageData(0, 0, size, size).data;
  const field = new Float32Array(size * size * 3);
  const half = size * 0.5;
  for (let i = 0; i < size * size; i++) {
    const x = ((i % size) + 0.5) / half - 1;
    const y = (Math.floor(i / size) + 0.5) / half - 1;
    field[i * 3] = x;
    field[i * 3 + 1] = y;
    field[i * 3 + 2] = relief(agent, x, y);
  }
  const entry = { original, texels, field };
  if (iconFields.size >= 24) iconFields.delete(iconFields.keys().next().value!);
  iconFields.set(key, entry);
  return entry;
}

function prepare(
  canvas: HTMLCanvasElement,
  agent: AgentId,
  fieldData: ReturnType<typeof iconField>,
) {
  const size = canvas.width;
  const half = size * 0.5;
  const ctx = canvas.getContext('2d')!;
  const { original, texels, field } = fieldData;
  const surface = ctx.createImageData(size, size);
  const result = surface.data;
  for (let i = 3; i < result.length; i += 4) result[i] = 255;
  return ({ x, y, focus }: Pose) => {
    const tilt = agent === 'engineering' ? 0.58 : 1;
    const yaw = x * tilt * 0.235,
      pitch = y * tilt * 0.21;
    const cx = Math.cos(yaw),
      sx = Math.sin(yaw),
      cy = Math.cos(pitch),
      sy = Math.sin(pitch);
    const strength = Math.hypot(x, y);
    if (strength + focus < 0.002) {
      ctx.drawImage(original, 0, 0);
      return;
    }
    const focalLength = half * (1 - focus * 0.055);
    const shiftX = 0.075 * x;
    const shiftY = 0.075 * y;
    const exposure = 1 + 0.16 * focus;
    for (let i = 0, j = 0; i < field.length; i += 3, j += 4) {
      const u = field[i],
        v = field[i + 1],
        z = field[i + 2];
      const depth = z * cx + u * sx;
      const perspective = focalLength / (1 + (depth * cy + v * sy - z) * 0.22);
      const px = half - 0.5 + (u * cx - z * sx - shiftX) * perspective;
      const py = half - 0.5 + (v * cy - depth * sy - shiftY) * perspective;
      const spread = (0.021 + 0.022 * Math.abs(z)) * half;
      for (let c = 0; c < 3; c++) {
        const d = spread * (c - 1);
        const a = Math.max(0, Math.min(size - 1.001, px + d * (x + u * strength * 0.43)));
        const b = Math.max(0, Math.min(size - 1.001, py + d * (y + v * strength * 0.43)));
        const dx = a - (a | 0),
          dy = b - (b | 0);
        const k = ((b | 0) * size + (a | 0)) * 4 + c,
          l = k + size * 4;
        const top = texels[k] + dx * (texels[k + 4] - texels[k]);
        const bottom = texels[l] + dx * (texels[l + 4] - texels[l]);
        result[j + c] = (top + dy * (bottom - top)) * (exposure + 0.18 * (u * x + v * y));
      }
    }
    ctx.putImageData(surface, 0, 0);
  };
}

const pending = new Map<HTMLElement, () => void>();
let preparation = 0;

function schedulePrint() {
  if (preparation || !pending.size) return;
  preparation = requestAnimationFrame(() => {
    window.setTimeout(() => {
      preparation = 0;
      const first = pending.entries().next().value;
      if (!first) return;
      const [host, draw] = first;
      pending.delete(host);
      try {
        if (host.isConnected) draw();
      } finally {
        schedulePrint();
      }
    }, 0);
  });
}

export function followLight(
  host: HTMLElement,
  canvas: HTMLCanvasElement,
  agent: AgentId,
  ready: () => void,
) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let render: ReturnType<typeof prepare> | undefined;

  const view: View = {
    host,
    active: false,
    pose: { ...resting },
    aim: resting,
    eased: { ...resting },
    queued: null,
    until: 0,
    draw(pose) {
      render?.(pose);
    },
  };
  let shown = false;
  let nextPrint: (() => void) | undefined;
  let firstPaint = 0;
  function enqueue() {
    if (!shown || !nextPrint) return;
    pending.set(host, nextPrint);
    schedulePrint();
  }
  function visibility() {
    view.active = shown && !reduced.matches;
    if (view.active) {
      moved = true;
      start();
    } else {
      view.eased = { ...resting };
      view.aim = resting;
      view.pose = { ...resting };
      view.draw(view.pose);
    }
  }
  const observer = new IntersectionObserver((entries) => {
    shown = entries.at(-1)!.isIntersecting;
    visibility();
    if (shown) enqueue();
    else pending.delete(host);
  });
  const unwatch = watchPixels(
    host,
    (size, diameter) => {
      nextPrint = () => {
        nextPrint = undefined;
        const field = iconField(agent, size, diameter);
        canvas.width = canvas.height = size;
        render = prepare(canvas, agent, field);
        view.draw(view.pose);
        if (!host.dataset.rendered && !firstPaint) {
          firstPaint = requestAnimationFrame(() => {
            if (!canvas.isConnected) return;
            host.dataset.rendered = 'true';
            ready();
          });
        }
      };
      enqueue();
    },
    true,
  );
  if (!views.size) {
    window.addEventListener('pointerdown', follow, { passive: true });
    window.addEventListener('pointermove', follow, { passive: true });
    window.addEventListener('blur', reset);
    document.addEventListener('pointerleave', reset);
    document.addEventListener('visibilitychange', onPageVisibility);
  }
  views.add(view);
  observer.observe(host);
  reduced.addEventListener('change', visibility);
  function dispose() {
    pending.delete(host);
    cancelAnimationFrame(firstPaint);
    unwatch();
    views.delete(view);
    delete host.dataset.rendered;
    observer.disconnect();
    reduced.removeEventListener('change', visibility);
    if (!views.size) {
      window.removeEventListener('pointermove', follow);
      window.removeEventListener('pointerdown', follow);
      window.removeEventListener('blur', reset);
      document.removeEventListener('pointerleave', reset);
      document.removeEventListener('visibilitychange', onPageVisibility);
      cancelAnimationFrame(frame);
      frame = prior = 0;
      window.clearTimeout(idle);
      pointer = undefined;
    }
  }
  return {
    dispose,
    speak(on: boolean | undefined) {
      view.speaking = on;
      if (on && view.active) start();
    },
  };
}

function lookAt(view: View, partner: HTMLElement) {
  const rect = partner.getBoundingClientRect();
  view.queued = { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
  view.until = now() + tracking.handoffHoldMs;
}

export function faceSpeaker(container: HTMLElement, agent: AgentId) {
  if (pointer && now() - previousPointer < tracking.pointerPriorityMs) return;
  const speaker = container.querySelector<HTMLElement>('[data-agent="' + agent + '"]');
  if (!speaker) return;
  for (const view of views) {
    if (view.active && view.host !== speaker && container.contains(view.host))
      lookAt(view, speaker);
  }
  start();
}

export function exchange(container: HTMLElement, from: AgentId, to: AgentId) {
  if (from === to || (pointer && now() - previousPointer < tracking.pointerPriorityMs)) return;
  const here = Array.from(views).filter((view) => view.active && container.contains(view.host));
  const a = here.find((view) => view.host.dataset.agent === from);
  const b = here.find((view) => view.host.dataset.agent === to);
  if (!a || !b) return;
  lookAt(a, b.host);
  lookAt(b, a.host);
  start();
}
