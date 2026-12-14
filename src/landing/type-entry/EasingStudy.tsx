import { Slider } from '../../ui/slider/Slider';
import { Icon } from '../../ui/Icon';
import { useEffect, useRef, useState } from 'react';
import { ViewSwitcher } from '../../ui/view-switcher/ViewSwitcher';
import { Button } from '../../ui/button/Button';
import { useReducedMotion } from '../../ui/useReducedMotion';
import { lightProgress } from '../../rendering/aurora/aurora-camera';
import { rhythm } from '../../demo/rhythm';
import { milliseconds } from '../../ui/foundations/css-values';
import { LightPrint } from '../../rendering/light-forms/LightPrint';
import './motion-study.css';

const curves = [
  {
    name: 'Power 3 out',
    token: '--ease-power3-out',
    time: '--control-time',
    usage: 'The control responds immediately, then slows.',
  },
  {
    name: 'Light entry',
    token: '--ease-light',
    time: '--light-entry',
    usage: 'The Aurora starts dim, brightens quickly, then eases into full light.',
  },
  {
    name: 'Camera travel',
    token: 'lightProgress()',
    time: null,
    usage: 'The camera starts and ends at rest. Its fastest movement comes halfway into Plan.',
  },
  {
    name: 'Ease out',
    token: '--timing-ease-out',
    time: '--surface-time',
    usage: 'The workspace dialog enters and settles.',
  },
  {
    name: 'Ease in',
    token: '--timing-ease-in',
    time: '--swap-time',
    usage: 'The workspace dialog accelerates as it leaves.',
  },
  {
    name: 'Ease in-out',
    token: '--timing-ease-in-out',
    time: '--thinking-time',
    usage: 'Each thinking dot grows and settles with a stagger.',
  },
  {
    name: 'Linear',
    token: '--timing-linear',
    time: '--spin-time',
    usage: 'The check spinner keeps a constant rotation speed.',
  },
] as const;
const resolution = 100;

const linear = Array.from({ length: resolution + 1 }, (_, value) => value / resolution);
const originX = 52;
const originY = 208;
const chartWidth = 380;
const chartHeight = 184;

function browserSamples(easing: string) {
  const animation = document.createElement('span').animate([{ opacity: 0 }, { opacity: 1 }], {
    duration: 1000,
    easing,
    fill: 'both',
  });
  animation.pause();
  const samples = linear.map((step) => {
    animation.currentTime = step * 1000;
    return animation.effect?.getComputedTiming().progress ?? step;
  });
  animation.cancel();
  return samples;
}

function sampleCurve(selected: number) {
  const curve = curves[selected];
  if (!curve.time)
    return {
      selected,
      samples: linear.map((value) => lightProgress(value, 1)),
      timing: rhythm.plan.travel + ' ms',
      easing: 't × t × (3 − 2 × t)',
    };
  const style = getComputedStyle(document.documentElement);
  const easing = style.getPropertyValue(curve.token).trim();
  return {
    selected,
    samples: browserSamples(easing),
    timing: milliseconds(style.getPropertyValue(curve.time)) + ' ms',
    easing,
  };
}

export function EasingStudy() {
  const [replayMs] = useState(() =>
    milliseconds(getComputedStyle(document.documentElement).getPropertyValue('--curve-demo-time')),
  );
  const [model, setModel] = useState(() => sampleCurve(0));
  const { selected, samples } = model;
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(true);
  const currentTime = useRef(0);
  const reduced = useReducedMotion();
  const curve = curves[selected];

  if (reduced && playing) setPlaying(false);
  useEffect(() => {
    if (!playing || reduced) return;
    const start = performance.now() - currentTime.current * replayMs;
    let request = 0;
    function advance(now: number) {
      const next = Math.min(1, Math.max(0, (now - start) / replayMs));
      currentTime.current = next;
      setTime(next);
      if (next === 1) setPlaying(false);
      else request = requestAnimationFrame(advance);
    }
    request = requestAnimationFrame(advance);
    return () => cancelAnimationFrame(request);
  }, [playing, reduced, selected, replayMs]);

  function seek(next: number) {
    currentTime.current = next;
    setTime(next);
  }

  const i = Math.floor(time * resolution);
  const start = samples[i];
  const progress = start + ((samples[i + 1] ?? start) - start) * (time * resolution - i);
  const x = originX + chartWidth * time;
  const y = originY - chartHeight * progress;
  const points = samples
    .map(
      (value, index) =>
        (originX + (chartWidth * index) / resolution).toFixed(2) +
        ',' +
        (originY - chartHeight * value).toFixed(2),
    )
    .join(' ');

  return (
    <section className="curve-study" aria-label="Easing explorer">
      <ViewSwitcher
        label="Easing curve"
        items={curves.map(({ name }) => name)}
        variant="filter"
        selected={curve.name}
        onSelect={(_, index) => {
          if (index !== selected) setModel(sampleCurve(index));
          setPlaying(!reduced);
          seek(0);
        }}
      />
      <div className="curve-layout">
        <figure className="curve-figure">
          <svg viewBox="0 0 468 252" role="img" aria-labelledby="curve-title curve-description">
            <title id="curve-title">{curve.name + ' easing curve'}</title>
            <desc id="curve-description">
              Elapsed time runs left to right. Completed motion runs bottom to top. The diagonal
              shows linear motion.
            </desc>
            {[0, 0.25, 0.5, 0.75, 1].map((mark) => (
              <g className="curve-grid" key={mark}>
                <path
                  d={`M ${originX} ${originY - chartHeight * mark} h ${chartWidth} M ${originX + chartWidth * mark} ${originY} v -${chartHeight}`}
                />
                <text
                  x={originX - 8}
                  y={originY - chartHeight * mark}
                  textAnchor="end"
                  dominantBaseline="middle"
                >
                  {mark * 100}
                </text>
                <text x={originX + chartWidth * mark} y={originY + 21} textAnchor="middle">
                  {mark * 100}
                </text>
              </g>
            ))}
            <path
              className="curve-reference"
              d={`M ${originX} ${originY} l ${chartWidth} -${chartHeight}`}
            />
            <path className="curve-guide" d={`M ${x} ${originY} V ${y} H ${originX}`} />
            <polyline className="curve-line" points={points} />
            <circle className="curve-point" cx={x} cy={y} r="4.5" />
          </svg>
          <figcaption>
            <span>
              Progress (%) <Icon name="up" size="sm" />
            </span>
            <span>
              Elapsed time (%) <Icon name="arrow" size="sm" />
            </span>
          </figcaption>
        </figure>
        <div className="curve-playback">
          <div className="curve-orbit" aria-hidden="true">
            <div style={{ transform: 'translateX(' + progress * 100 + '%)' }}>
              <LightPrint agent="design" />
            </div>
          </div>
          <Slider
            label="Scrub elapsed time"
            value={Math.round(time * 100)}
            onChange={(value) => {
              setPlaying(false);
              seek(value / 100);
            }}
          />
          <div className="curve-actions">
            <Button
              label={playing ? 'Pause curve' : time === 1 ? 'Replay curve' : 'Play curve'}
              size="sm"
              variant="secondary"
              isDisabled={reduced}
              onPress={() => {
                if (currentTime.current === 1) seek(0);
                setPlaying((value) => !value);
              }}
            />
            <span className="kit-meta">
              {Math.round(time * 100)}% time · {Math.round(progress * 100)}% progress
            </span>
          </div>
          <p className="kit-meta">
            {reduced
              ? 'Reduced motion is on. Scrub to inspect each curve.'
              : 'All curves play over ' + replayMs / 1000 + ' seconds for comparison.'}
          </p>
        </div>
        <div className="curve-detail">
          <h2>{curve.name}</h2>
          <p>
            {curve.usage}
            {selected === 0 &&
              ' Halfway through, it has covered ' +
                Math.round(samples[resolution / 2] * 100) +
                '% of the distance.'}
          </p>
          <details>
            <summary>{model.timing} · Timing</summary>
            <code>
              {curve.token} {curve.time}
            </code>
            <code>{model.easing}</code>
          </details>
        </div>
      </div>
    </section>
  );
}
