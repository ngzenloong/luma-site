import type { ReactNode } from 'react';
import type { Playback } from './playback/useJourney';
import './chrome.css';

export function Stream({ children }: { children: string }) {
  return (
    <span className="stream-line" key={children}>
      {children}
    </span>
  );
}

export function Activity({ items, shown }: { items: readonly string[]; shown: number }) {
  return (
    <div className="activity-feed">
      {items.slice(0, shown).map((item, index) => (
        <div
          key={item}
          className="activity-entry"
          data-live={(index === shown - 1 && shown <= items.length) || undefined}
        >
          <span className="activity-indicator" aria-hidden="true" />
          <Stream>{item}</Stream>
        </div>
      ))}
    </div>
  );
}

export function Stage({
  player,
  title,
  children,
}: {
  player: Playback;
  title: string;
  children: ReactNode;
}) {
  return (
    <div
      ref={player.root}
      role="group"
      aria-label={title}
      className="instance"
      data-scene={player.name}
      data-playback={player.playing ? 'playing' : player.finished ? 'complete' : 'paused'}
      data-step={player.step}
      data-cycle={player.epoch}
    >
      <div className="instance-body">{children}</div>
    </div>
  );
}
