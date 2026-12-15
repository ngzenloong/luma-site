import { useState } from 'react';
import { Icon } from '../../ui/Icon';
import { forms } from '../../rendering/light-forms/light-forms';
import { hints, type Gallery } from '../../demo/plan';
import { LightSurface } from '../../rendering/light-forms/LightSurface';
import { timeline } from '../../demo/rhythm';
import { useFadeValue } from '../../ui/useFadeValue';
import { BrandText } from '../../ui/Wordmark';
import { IconButton, PressButton } from '../../ui/button/Button';
import './light-studies.css';

type GalleryProps = {
  artwork: string;
  onChange: (name: string) => void;
  plan: Gallery;
  live: boolean;
  gesture?: number;
  select?: (name: string) => void;
};

export function LightStudies({ artwork, onChange, plan, live, gesture, select }: GalleryProps) {
  const studies = [...forms].sort(
    (a, b) => Number(b.name === plan.art) - Number(a.name === plan.art),
  );
  const current = useFadeValue(artwork || plan.art, false, timeline.artworkFadeMs);
  const index = Math.max(
    0,
    studies.findIndex((s) => s.name === current.value),
  );
  const [actual, setActual] = useState('');
  const work = studies[index];
  function advance(by: number) {
    const target = Math.max(
      0,
      studies.findIndex((s) => s.name === (artwork || plan.art)),
    );
    onChange(studies[(target + by + studies.length) % studies.length].name);
  }
  return (
    <article
      className="light-studies"
      aria-label="Living Light"
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          e.stopPropagation();
          advance(e.key === 'ArrowRight' ? 1 : -1);
        }
      }}
    >
      <div className="study-header">
        <BrandText variant="gallery" />
      </div>
      <div
        className="study-art"
        role="group"
        aria-label={work.description}
        data-changing={current.exiting}
      >
        <LightSurface
          key={work.name + plan.engine}
          agent={work.agent}
          live={live}
          plan={plan}
          gesture={gesture}
          onEngine={setActual}
        />
        {select && (
          <PressButton
            layout="inline"
            data-pick
            aria-label={'Select ' + work.name}
            onPress={() => select(work.name)}
          >
            Select {work.name}
          </PressButton>
        )}
      </div>
      <div className="study-caption">
        <h3 className="study-title">Living Light</h3>
        <p className="study-intro">{hints[plan.motion]}</p>
        <div className="study-controls">
          <span aria-live="polite">
            <small>
              {String(index + 1).padStart(2, '0')} / {String(studies.length).padStart(2, '0')}
            </small>
            {work.name}
          </span>
          <IconButton iconSize="lg" aria-label="Previous artwork" onPress={() => advance(-1)}>
            <Icon name="back" />
          </IconButton>
          <IconButton iconSize="lg" aria-label="Next artwork" onPress={() => advance(1)}>
            <Icon name="arrow" />
          </IconButton>
        </div>
        {actual && actual !== plan.engine && <output>Using {actual} on this device</output>}
      </div>
    </article>
  );
}
