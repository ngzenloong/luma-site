import { useContext, useEffect, useRef, useState } from 'react';
import { PressButton } from '../ui/button/Button';
import { toolKeys, type ToolKey } from '../demo/chapters';
import { useWarmup } from './tour/useWarmup';
import { TypeEntry } from './type-entry/TypeEntry';
import { desktopTour } from './tour/reading';
import type { LandingCopy } from '../content/schema';
import { CopyEmphasis } from './CopyEmphasis';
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
}: {
  tool: ToolKey;
  active: boolean;
  select: () => void;
  enabled: boolean;
  covered: boolean;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const aperture = useRef<HTMLDivElement>(null);
  const warm = useWarmup(frame, false, enabled);
  return (
    <div
      className="tool-frame"
      ref={frame}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse' && matchMedia(desktopTour).matches) select();
      }}
    >
      <div className="tool-aperture" ref={aperture} data-fade>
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
      <div id={'tool-' + tool} className="tool-window" inert={!active} data-fade>
        <TourSuspended.Provider value={!active}>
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
    // Observe the parts themselves so the shelf's leading space can't start the animations.
    const parts = root.querySelectorAll<HTMLElement>('[data-fade]');
    const entry = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        target.setAttribute('data-reveal', isIntersecting ? 'visible' : 'outside');
      }
    });
    for (const part of parts) {
      part.dataset.reveal = 'pending';
      entry.observe(part);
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
      entry.disconnect();
      for (const part of parts) delete part.dataset.reveal;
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
        <TypeEntry>Developer tools</TypeEntry>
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
            <h3 data-fade>
              <PressButton
                data-ui="tool-title-trigger"
                aria-pressed={current}
                aria-controls={'tool-' + key}
                onPress={() => select(key)}
              >
                <span>
                  <CopyEmphasis>{title}</CopyEmphasis>
                </span>
              </PressButton>
            </h3>
            <div className="tool-note">
              <p data-fade>{description}</p>
            </div>
            <ToolFrame
              enabled={enabled}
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
