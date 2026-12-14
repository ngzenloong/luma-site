import { useLayoutEffect, useRef, useState } from 'react';
import type { AgentId } from '../../demo/gallery';
import type { Gallery } from '../../demo/plan';
import { mountSurface, motionDriver, paint, type Surface } from './light-surface';
import { watchPixels } from './light-geometry';
import { LightPrint } from './LightPrint';
import './light-surface.css';

type Props = {
  plan: Gallery;
  agent: AgentId;
  live: boolean;
  gesture?: number;
  onEngine?: (name: string) => void;
};

export function LightSurface({ plan, agent, live, gesture, onEngine }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const current = useRef({ plan, onEngine });
  const [fallback, setFallback] = useState(false);
  const [status, setStatus] = useState<'pending' | 'ready' | 'error'>('pending');
  if (!live && status !== 'pending') setStatus('pending');
  const error = live && status === 'error';
  const { motion, engine, edit } = plan;
  const restart = useRef<() => void>(() => {});
  useLayoutEffect(() => {
    current.current = { plan, onEngine };
  });
  useLayoutEffect(() => {
    const node = host.current!;
    const events = new AbortController();
    const options = { signal: events.signal, passive: true };
    const media = matchMedia('(prefers-reduced-motion:reduce)');
    let frame = 0,
      previous = 0,
      started = -Infinity,
      pointer = false;
    let surface: Surface | undefined;
    let driver: ReturnType<typeof motionDriver>;
    const target = { x: 0, y: 0 };
    if (!live) return;

    function tick(now: number) {
      frame = 0;
      if (!surface || events.signal.aborted) return;
      const time = now - started;
      const auto = !pointer && time < 1060 && !media.matches;
      if (auto) {
        target.x = Math.sin((Math.min(1, time / 740) * Math.PI) / 2) * 0.86;
        target.y = -0.17;
      } else if (!pointer) target.x = target.y = 0;
      driver.input(target.x, target.y);
      driver.tick(previous ? Math.min(60, now - previous) : 16, current.current.plan);
      previous = now;
      if (auto || driver.moving) frame = requestAnimationFrame(tick);
      else previous = 0;
    }
    function wake() {
      if (!frame && surface) frame = requestAnimationFrame(tick);
    }
    function move(event: PointerEvent) {
      if (media.matches) return;
      const rect = node.getBoundingClientRect();
      pointer = true;
      started = -Infinity;
      target.x = Math.max(-1, Math.min(1, (2 * (event.clientX - rect.left)) / rect.width - 1));
      target.y = Math.max(-1, Math.min(1, (2 * (event.clientY - rect.top)) / rect.height - 1));
      if (current.current.plan.motion === 'Pulse') {
        target.x = 1 - Math.min(0.93, Math.hypot(target.x, target.y) * 0.68);
        target.y = 0;
      }
      wake();
    }
    function leave() {
      pointer = false;
      wake();
    }
    function releaseSurface() {
      surface?.dispose();
      surface = undefined;
      delete node.dataset.renderer;
    }
    function mount(size: number) {
      releaseSurface();
      try {
        surface = mountSurface(node, agent, fallback ? 'Canvas 2D' : engine, size, () =>
          setFallback(true),
        );
        current.current.onEngine?.(surface.engine);
        node.dataset.renderer = surface.engine;
        const activePlan = current.current.plan;
        driver = motionDriver(surface);
        paint(surface, activePlan, 0, 0);
        setStatus('ready');
        wake();
      } catch {
        if (engine === 'WebGL' && !fallback) setFallback(true);
        else setStatus('error');
      }
    }
    for (const type of ['pointermove', 'pointerdown'] as const)
      node.addEventListener(type, move, options);
    for (const type of ['pointerleave', 'pointercancel', 'pointerup'] as const)
      node.addEventListener(type, leave, options);
    media.addEventListener('change', leave, options);
    restart.current = () => {
      if (!pointer && !media.matches) {
        started = performance.now();
        wake();
      }
    };
    const unwatch = watchPixels(node, mount);
    return () => {
      cancelAnimationFrame(frame);
      events.abort();
      unwatch();
      releaseSurface();
      node.replaceChildren();
      restart.current = () => {};
    };
  }, [agent, engine, live, fallback]);
  useLayoutEffect(() => {
    if (gesture !== undefined && live) restart.current();
  }, [agent, gesture, live, edit, engine, motion]);
  return (
    <div
      className="light-surface"
      data-agent={agent}
      data-ready={live && status === 'ready'}
      data-error={error || undefined}
    >
      {(!live || error) && <LightPrint agent={agent} />}
      <div ref={host} />
      {error && <small>Static preview</small>}
    </div>
  );
}
