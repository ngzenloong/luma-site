import { useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { PressButton } from '../ui/button/Button';
import { useReducedMotion } from '../ui/useReducedMotion';
import { toolKeys, type ToolKey } from '../demo/chapters';
import { useWarmup } from './tour/useWarmup';
import { TypeEntry } from './type-entry/TypeEntry';
import { visibleFallback } from './type-entry/text-reveal';
import { desktopTour } from './tour/reading';
import type { LandingCopy } from '../content/schema';
import { ToolWindow } from '../workspace/tools/ToolWindow';
import { SpatialLight } from '../rendering/aurora/SpatialLight';
import { TourSuspended } from '../workspace/playback/useJourney';
import { Navigation } from '../workspace/Project';
import './shelf.css';

function ToolFrame({
  tool,
  active,
  select,
  enabled,
  covered,
  animate,
}: {
  tool: ToolKey;
  active: boolean;
  select: () => void;
  enabled: boolean;
  covered: boolean;
  animate: boolean;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const aperture = useRef<HTMLDivElement>(null);
  const warm = useWarmup(frame, false, enabled);
  const [started, setStarted] = useState(false);
  function finishEntry() {
    if (frame.current) delete frame.current.dataset.reveal;
    setStarted(true);
  }
  return (
    <div
      className="tool-frame"
      data-fade
      ref={frame}
      onFocusCapture={finishEntry}
      onPointerDownCapture={finishEntry}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse' && matchMedia(desktopTour).matches) select();
      }}
    >
      <div className="tool-aperture" ref={aperture}>
        {warm && (
          <SpatialLight frame={aperture} interaction={frame} scene={tool} paused={covered} />
        )}
      </div>
      {!active && (
        <PressButton
          data-ui="activate-tool"
          aria-controls={'tool-' + tool}
          aria-label={'Activate ' + tool}
          excludeFromTabOrder
          onPress={select}
        />
      )}
      <div
        id={'tool-' + tool}
        className="tool-window"
        inert={!active}
        onAnimationStart={(event) => {
          if (event.target === event.currentTarget) setStarted(true);
        }}
        onAnimationEnd={(event) => {
          if (event.target === event.currentTarget) finishEntry();
        }}
      >
        <TourSuspended.Provider value={!active || (animate && !started)}>
          {warm && <ToolWindow scene={tool} />}
        </TourSuspended.Provider>
      </div>
    </div>
  );
}

export function ToolShelf({
  tools,
  enabled = true,
}: Pick<LandingCopy, 'tools'> & { enabled?: boolean }) {
  const [active, select] = useState<ToolKey>('search');
  const { covered } = useContext(Navigation);
  const shelf = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const [animate, setAnimate] = useState(!reduced);
  if (reduced && animate) setAnimate(false);

  // A direct #more visit can already be reading the static titles at hydration.
  // Other routes must wait for the full chapter layout before observing entry.
  const observeEntry = enabled || (typeof location !== 'undefined' && location.hash === '#more');
  useLayoutEffect(() => {
    if (!observeEntry || !animate) return;
    const root = shelf.current!;
    const parts = root.querySelectorAll<HTMLElement>('[data-fade]');
    const entry = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        entry.unobserve(target);
        if (target.getAttribute('data-reveal') === 'pending')
          target.setAttribute('data-reveal', 'entering');
      }
    });
    for (const part of parts) {
      if (root.matches(':target') && visibleFallback(part)) continue;
      part.dataset.reveal = 'pending';
      entry.observe(part);
    }
    return () => {
      entry.disconnect();
      for (const part of parts) delete part.dataset.reveal;
    };
  }, [animate, observeEntry]);

  useEffect(() => {
    if (!enabled) return;
    const root = shelf.current!;
    const desktop = matchMedia(desktopTour);
    const frames = Array.from(root.querySelectorAll<HTMLElement>('.tool-frame'));
    let frame = 0;
    function center() {
      frame = 0;
      if (desktop.matches) return;
      const middle = innerHeight / 2;
      let closest = Infinity;
      let chosen: ToolKey | undefined;
      frames.forEach((node, i) => {
        const rect = node.getBoundingClientRect();
        const distance = Math.abs(rect.top + rect.height / 2 - middle);
        if (rect.bottom > 0 && rect.top < innerHeight && distance < closest) {
          chosen = toolKeys[i];
          closest = distance;
        }
      });
      if (chosen) select(chosen);
    }
    function schedule() {
      if (!frame && !desktop.matches) frame = requestAnimationFrame(center);
    }
    function bind() {
      window.removeEventListener('scroll', schedule);
      if (!desktop.matches) {
        window.addEventListener('scroll', schedule, { passive: true });
        schedule();
      }
    }
    bind();
    desktop.addEventListener('change', bind);
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      desktop.removeEventListener('change', bind);
    };
  }, [enabled]);

  return (
    <section
      ref={shelf}
      tabIndex={-1}
      id="more"
      className="miniatures"
      aria-label="Developer tools"
      data-tool={active}
    >
      <h2 className="tools-heading">
        <TypeEntry active={observeEntry ? undefined : false}>Developer tools</TypeEntry>
      </h2>
      {toolKeys.map((key) => {
        const current = key === active;
        const { title, description } = tools[key];
        return (
          <div
            key={key}
            className="mini-section"
            data-expanded={current}
            data-tool-id={key}
            onFocusCapture={() => select(key)}
          >
            <h3>
              <PressButton
                data-ui="tool-title-trigger"
                aria-label={title}
                aria-pressed={current}
                aria-controls={'tool-' + key}
                onPress={() => select(key)}
              >
                <TypeEntry emphasize active={observeEntry ? undefined : false}>
                  {title}
                </TypeEntry>
              </PressButton>
            </h3>
            <div className="tool-note">
              <p data-fade={animate || undefined}>{description}</p>
            </div>
            <ToolFrame
              enabled={enabled}
              animate={animate}
              covered={covered}
              tool={key}
              active={current}
              select={() => select(key)}
            />
          </div>
        );
      })}
    </section>
  );
}
