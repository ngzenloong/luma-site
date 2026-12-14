import type { RefObject } from 'react';
import { chapters, readingLength, completion } from '../../demo/chapters';
import './tour-ruler.css';

export function TourRuler({
  ruler,
  title,
}: {
  ruler: RefObject<HTMLDivElement | null>;
  title: string;
}) {
  return (
    <div
      ref={ruler}
      className="tour-ruler"
      role="progressbar"
      aria-label="Product tour"
      aria-describedby="tour-chapter"
      aria-hidden="true"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={0}
    >
      <span id="tour-chapter" data-ruler-current>
        <svg
          className="ruler-complete"
          width="14"
          height="14"
          viewBox="0 0 14 14"
          aria-hidden="true"
        >
          <path
            d="M2 7l3 3 7-7"
            fill="none"
            stroke="currentColor"
            strokeWidth="var(--ruler-stroke)"
          />
        </svg>
        {title}
      </span>
      <div className="ruler-fill" />
      {chapters.slice(1).map(({ link, start }) => (
        <span
          key={link}
          data-marker={link}
          className="ruler-marker"
          aria-hidden="true"
          style={{ left: (100 * start) / readingLength + '%' }}
        />
      ))}
    </div>
  );
}

export function bindRuler(scale: HTMLDivElement) {
  const markers = scale.querySelectorAll('[data-marker]');
  let reached = -1;
  return (next: number, position: number, distance: number) => {
    if (next !== reached) {
      reached = next;
      markers.forEach((marker, index) => {
        marker.toggleAttribute('data-reached', index < next);
        marker.toggleAttribute('data-next', index === next);
      });
    }

    const progress = Math.min(1, position / completion);
    const visible = position < 1 && progress * distance >= 2;
    if (scale.hasAttribute('data-visible') !== visible) {
      scale.toggleAttribute('data-visible', visible);
      scale.setAttribute('aria-hidden', String(!visible));
    }
    const percent = String(Math.floor(progress * 100));
    scale.style.setProperty('--tour-progress', String(progress));
    if (scale.getAttribute('aria-valuenow') !== percent)
      scale.setAttribute('aria-valuenow', percent);
  };
}
