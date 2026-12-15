import { useEffect, useRef, type RefObject } from 'react';
import { auroraSettings, betweenSkies, type Sky } from './aurora';
import { lightProgress } from './aurora-camera';
import { auroraRenderer } from './aurora-renderer';
import type { SceneKey } from '../../demo/chapters';
import './spatial-light.css';

const circle = Math.PI * 2;

type Props = {
  frame: RefObject<HTMLDivElement | null>;
  scene: SceneKey;
  duration?: number;
  interaction?: RefObject<HTMLElement | null>;
  tour?: RefObject<HTMLDivElement | null>;
  paused?: boolean;
};

export function SpatialLight({
  frame,
  scene,
  duration = 0,
  interaction,
  tour,
  paused = false,
}: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const intent = useRef({ scene, duration, paused });
  const wake = useRef<() => void>(() => undefined);

  useEffect(() => {
    intent.current = { scene, duration, paused };
    wake.current();
  }, [scene, duration, paused]);

  useEffect(() => {
    const canvas = ref.current!;
    const sky = canvas.parentElement!;
    const inline = sky.parentElement === frame.current;
    const host = tour?.current;
    const listenOn = interaction?.current ?? host ?? (inline ? frame.current! : sky);
    let bottomSpill = 0;
    let inlineSpill = 0;
    let renderedInlineSpill = 0;
    let renderedBottomSpill = 0;
    let cropDirty = true;

    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const recipes = new Map<SceneKey, Sky>();
    const firstScene = intent.current.scene;
    function recipe(name: SceneKey) {
      const saved = recipes.get(name);
      if (saved) return saved;
      const next = auroraSettings(name, Math.random, recipes.get(firstScene)?.strands);
      if (inline) {
        next.weights[0] *= 1.14;
        next.weights[1] *= 0.52;
        next.weights[2] *= 0.89;
      }
      recipes.set(name, next);
      return next;
    }

    let renderer: ReturnType<typeof auroraRenderer>;
    let selected = firstScene;
    let target = recipe(selected);
    const setEdge = (sky: Sky) => host?.style.setProperty('--tour-light', sky.colors[3]);
    setEdge(target);
    let current = target;
    let from = target;
    let elapsed = 0,
      travel = 0,
      phase = 0.52;
    let previous = 0,
      raf = 0;
    let width = 0,
      height = 0;
    let widthUsed = 0,
      heightUsed = 0;
    let visible = false,
      fresh = true;

    let lastCrop: readonly [number, number, number, number] = [0, 0, 0, 0];
    let hovering = false,
      touchUntil = 0,
      pointerX = 0,
      pointerY = 0;
    let strength = 0,
      x = 0,
      y = 0;

    function draw(now: number) {
      raf = 0;
      const aperture = frame.current;
      if (
        !renderer ||
        !visible ||
        !width ||
        !height ||
        document.hidden ||
        !aperture ||
        intent.current.paused
      )
        return;
      const reduced = motion.matches;
      const next = intent.current;
      const changed = next.scene !== selected;
      if (changed) {
        selected = next.scene;
        from = current;
        target = recipe(selected);
        setEdge(target);
        elapsed = 0;
        travel = fresh || reduced ? 0 : next.duration;
        canvas.dataset.scene = selected;
      }
      const resizing =
        widthUsed !== width ||
        heightUsed !== height ||
        renderedInlineSpill !== inlineSpill ||
        renderedBottomSpill !== bottomSpill;
      if (resizing) {
        renderer.resize(width, height, bottomSpill, inlineSpill);
        widthUsed = width;
        heightUsed = height;
        renderedInlineSpill = inlineSpill;
        renderedBottomSpill = bottomSpill;
      }
      const delta = previous ? Math.min(50, Math.max(0, now - previous)) : 0;
      const touch = Math.max(0, (touchUntil - now) / 710);
      const animated = elapsed < travel || hovering || touch > 0 || strength > 0.004;
      const shouldDraw =
        fresh ||
        changed ||
        resizing ||
        (!reduced && (!previous || now - previous >= (animated ? 16 : 32)));
      if (!shouldDraw && !host && !cropDirty) {
        if (!reduced) raf = requestAnimationFrame(draw);
        return;
      }
      if (shouldDraw) {
        previous = now;
        if (changed || elapsed < travel) {
          if (reduced) elapsed = travel;
          else if (!changed) elapsed = Math.min(travel, elapsed + delta);
          const progress = lightProgress(elapsed, travel);
          current = betweenSkies(from, target, progress);
        }
        if (!reduced) {
          const chase = 1 - Math.exp(-delta / 115);
          x += (pointerX - x) * chase;
          y += (pointerY - y) * chase;
          strength += (Math.max(Number(hovering), 1.1 * touch ** 1.45) - strength) * chase;
          phase += (delta * (interaction ? 0.86 : 1.24) * circle) / current.period;
        }
        renderer.draw({
          sky: current,
          phase,
          pointer: [x, y, reduced ? 0 : strength],
        });
      }
      cropDirty = false;
      const bounds = sky.getBoundingClientRect();
      const box = aperture.getBoundingClientRect();
      const crop = [
        box.left - bounds.left,
        box.top - bounds.top,
        box.right - bounds.left,
        box.bottom - bounds.top,
      ] as const;
      if (shouldDraw || crop.some((v, i) => lastCrop[i] !== v)) {
        renderer.present(...crop);
        lastCrop = crop;
      }
      if (fresh) {
        // Keep the fallback visible until the restored context has presented a frame.
        sky.dataset.renderer = 'webgl2';
        canvas.dataset.ready = 'true';
        canvas.dataset.scene = selected;
        fresh = false;
      }
      if (!reduced) raf = requestAnimationFrame(draw);
    }

    function resume() {
      if (renderer && visible && !document.hidden && !intent.current.paused) {
        if (!raf) raf = requestAnimationFrame(draw);
      } else {
        cancelAnimationFrame(raf);
        raf = 0;
        previous = 0;
      }
    }

    function initialize() {
      try {
        renderer = auroraRenderer(canvas);
      } catch {
        renderer = undefined;
      }
      widthUsed = 0;
      heightUsed = 0;
      fresh = true;
      if (!renderer) {
        sky.dataset.renderer = 'poster';
        canvas.dataset.ready = 'true';
      }
      resume();
    }

    const resize = new ResizeObserver(([entry]) => {
      const style = getComputedStyle(sky);
      bottomSpill = parseFloat(style.getPropertyValue('--overscan')) || 0;
      inlineSpill = parseFloat(style.getPropertyValue('--inline-spill')) || 0;
      width = Math.max(1, Math.round(entry.contentRect.width) - 2 * inlineSpill);
      height = Math.max(1, Math.round(entry.contentRect.height) - bottomSpill);
      cropDirty = true;
      resume();
    });
    const observer = new IntersectionObserver(
      (entries) => {
        visible = entries.at(-1)!.isIntersecting;
        if (visible && !renderer && !sky.dataset.renderer) initialize();
        else resume();
      },
      { rootMargin: '288px 0px' },
    );
    const release =
      inline || interaction
        ? new IntersectionObserver(
            (entries) => {
              // A jump can cross both margins in one frame, in either callback order.
              if (entries.at(-1)!.isIntersecting || !renderer || !widthUsed) return;
              renderer.suspend(...lastCrop);
              widthUsed = 0;
            },
            { rootMargin: '100% 0px' },
          )
        : undefined;
    const onMotion = () => {
      fresh = true;
      resume();
    };
    function leave() {
      hovering = false;
    }
    function position(event: PointerEvent) {
      if (motion.matches || !renderer || !width || !height) return false;
      const aperture = frame.current!.getBoundingClientRect();
      const { clientX, clientY } = event;
      const margin = 54;
      if (
        clientX < aperture.left - margin ||
        clientX > aperture.right + margin ||
        clientY < aperture.top - margin ||
        clientY > aperture.bottom + margin
      )
        return false;

      const bounds = sky.getBoundingClientRect();
      pointerX = (2 * (clientX - bounds.left - inlineSpill)) / width - 1;
      if (selected === 'history' && inline) pointerX *= -1;
      pointerY = 1 - (2 * (clientY - bounds.top)) / height;
      return true;
    }
    function move(event: PointerEvent) {
      if (event.pointerType === 'touch') return;
      hovering = position(event);
    }
    function tap(event: PointerEvent) {
      if (event.pointerType !== 'mouse' && position(event)) {
        hovering = false;
        touchUntil = performance.now() + 710;
        resume();
      }
    }
    function lost(event: Event) {
      event.preventDefault();
      renderer = undefined;
      sky.dataset.renderer = 'poster';
      canvas.dataset.ready = 'true';
      resume();
    }

    wake.current = resume;
    resize.observe(sky);
    const cropResize = new ResizeObserver(() => {
      cropDirty = true;
      resume();
    });
    cropResize.observe(frame.current!);
    observer.observe(inline ? frame.current! : sky);
    release?.observe(sky);
    document.addEventListener('visibilitychange', resume);

    motion.addEventListener('change', onMotion);
    listenOn.addEventListener('pointermove', move, { passive: true });
    listenOn.addEventListener('pointerleave', leave);
    listenOn.addEventListener('pointerdown', tap, { passive: true });
    canvas.addEventListener('webglcontextlost', lost);
    canvas.addEventListener('webglcontextrestored', initialize);
    return () => {
      cancelAnimationFrame(raf);
      renderer?.destroy();
      wake.current = () => undefined;
      delete sky.dataset.renderer;
      observer.disconnect();
      release?.disconnect();
      resize.disconnect();
      cropResize.disconnect();
      document.removeEventListener('visibilitychange', resume);

      motion.removeEventListener('change', onMotion);
      listenOn.removeEventListener('pointermove', move);
      listenOn.removeEventListener('pointerleave', leave);
      listenOn.removeEventListener('pointerdown', tap);
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', initialize);
    };
  }, [frame, interaction, tour]);

  return (
    <div className="spatial-light sky" data-sky={scene} aria-hidden="true">
      <canvas ref={ref} className="field" />
    </div>
  );
}
