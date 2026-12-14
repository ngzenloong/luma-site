import { useReducedMotion } from '../../ui/useReducedMotion';
import { useWarmup } from './useWarmup';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { PressButton } from '../../ui/button/Button';
import type { FeatureCopy, LandingCopy } from '../../content/schema';
import { chapters } from '../../demo/chapters';
import { timeline, rhythm, type Arrival, type ChapterVisit } from '../../demo/rhythm';
import { TypeEntry } from '../type-entry/TypeEntry';
import './feature-guide.css';

export function GuideDescription({ text }: { text: string }) {
  const letters = Array.from(text);
  return (
    <p className="guide-description">
      {letters.map((letter, i) =>
        letter.trim() ? (
          <span key={i} style={{ '--position': i / letters.length } as CSSProperties}>
            {letter}
          </span>
        ) : (
          letter
        ),
      )}
    </p>
  );
}

export function FeatureGuide({ copy, retained }: { copy: FeatureCopy; retained: boolean }) {
  const anchor = useRef<HTMLDivElement>(null);
  const ready = useWarmup(anchor);
  return (
    <div className="guide-copy" ref={anchor}>
      <h2>
        <TypeEntry emphasize active={retained ? false : undefined}>
          {copy.heading}
        </TypeEntry>
      </h2>
      {ready ? <GuideDescription text={copy.description} /> : <p>{copy.description}</p>}
    </div>
  );
}

type Props = {
  features: LandingCopy['features'];
  visit: ChapterVisit;
  arrival: Arrival;
  entering: boolean;
  folded: boolean;
  retainedIndex?: number;
  onPreview: (index: number) => ChapterVisit;
};

function useRevealedChapters(visit: ChapterVisit, arrival: Arrival, initial: number, all: boolean) {
  const [shown, setShown] = useState(initial);
  const target = all ? chapters.length - 1 : Math.max(0, visit.index);
  const reduced = useReducedMotion();
  if (shown > target || (reduced && shown !== target)) setShown(target);
  const interval = timeline.guideStepMs;
  const skipped = Math.max(0, target - Math.max(0, visit.from) - 1);
  const wait =
    !all && shown + 1 === target
      ? Math.max(interval, rhythm[arrival].heading - skipped * interval)
      : interval;
  useEffect(() => {
    if (shown === target) return;
    const timer = window.setTimeout(() => setShown(shown + 1), wait);
    return () => window.clearTimeout(timer);
  }, [shown, target, wait]);
  return shown;
}

export function ChapterGuide({
  features,
  visit,
  arrival,
  entering,
  folded,
  retainedIndex,
  onPreview,
}: Props) {
  const [selection, setSelection] = useState<{
    visit: ChapterVisit;
    collapsed: boolean;
  }>();
  if (visit.index <= 0 && selection) setSelection(undefined);
  const browsing = visit.index > 0 && !!selection;
  const shown = useRevealedChapters(visit, arrival, retainedIndex ?? 0, browsing);
  const manual = selection?.visit === visit;
  const collapsed = folded || (manual && selection.collapsed);
  const collected = shown === chapters.length - 1;
  const ready = browsing || (shown === visit.index && !entering);

  function toggle(index: number, expanded: boolean) {
    setSelection({ visit: expanded ? visit : onPreview(index), collapsed: expanded });
  }

  return (
    <aside
      className="chapter-guide"
      aria-label="Chapter descriptions"
      inert={visit.index <= 0}
      data-complete={(collected && ready) || undefined}
    >
      {chapters.map(({ key, link }, i) => {
        if (!i) return null;
        const copy = features[key];
        const visible = i <= shown;
        const current = i === visit.index;
        const expanded = visible && current && !collapsed;
        const id = 'guide-' + link;
        return (
          <div
            key={key}
            className="guide-copy"
            data-visible={visible}
            data-past={!browsing && i < shown}
            data-current={current}
            data-expanded={expanded}
            inert={!visible}
          >
            <h2>
              {visible && (
                <PressButton
                  aria-expanded={expanded}
                  aria-controls={id}
                  aria-label={copy.heading}
                  onPress={() => toggle(i, expanded)}
                >
                  <TypeEntry active={i > (retainedIndex ?? 0)} emphasize>
                    {copy.heading}
                  </TypeEntry>
                  <svg className="guide-toggle" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M3 12H21" />
                    <path d="M12 3V21" />
                  </svg>
                </PressButton>
              )}
            </h2>
            <div className="guide-detail" id={id} aria-hidden={!expanded} inert={!expanded}>
              {visible ? <GuideDescription text={copy.description} /> : <p>{copy.description}</p>}
            </div>
          </div>
        );
      })}
    </aside>
  );
}
