import { useLayoutEffect, useRef, useState } from 'react';

const corners = [
  ['Light frame', 'frame-radius'],
  ['Button', 'radius'],
  ['Text field', 'input-radius'],
  ['Panel', 'panel-radius'],
  ['Window', 'window-radius'],
] as const;

function Measure({ token }: { token: string }) {
  const bar = useRef<HTMLSpanElement>(null);
  const [length, setLength] = useState<number>();
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      setLength(Math.round(entry.contentRect.width * 10) / 10);
    });
    observer.observe(bar.current!);
    return () => observer.disconnect();
  }, []);
  return (
    <li>
      <code>--{token}</code>
      <span ref={bar} style={{ inlineSize: 'var(--' + token + ')' }} />
      <span>{length !== undefined && length + ' px'}</span>
    </li>
  );
}

export function SpaceStudy() {
  const tokens = getComputedStyle(document.documentElement);
  return (
    <div className="visual-study">
      <section className="study-section">
        <h2>From frame to control</h2>
        <p>
          The aurora has a sharp edge. The window inside it has the widest curve. Buttons and fields
          use smaller corners so they can sit close together.
        </p>
        <ul className="corner-samples">
          {corners.map(([label, token]) => (
            <li key={token}>
              <span style={{ borderRadius: 'var(--' + token + ')' }} />
              {label}
              <code>--{token}</code>
              <span>{tokens.getPropertyValue('--' + token).trim()}</span>
            </li>
          ))}
        </ul>
      </section>
      <div className="space-groups">
        <section className="study-section">
          <h2>Spacing scale</h2>
          <p>
            Each bar shows its actual width. Resize the page to see how one small step changes the
            larger gaps.
          </p>
          <ul className="spacing-bars">
            {[1, 2, 3, 4, 6, 8, 12, 16].map((step) => (
              <Measure key={step} token={'space-' + step} />
            ))}
          </ul>
        </section>
        <section className="study-section">
          <h2>Room around a control</h2>
          <p>
            The toolbar loses padding as the window narrows. A small playback symbol still needs
            room for a finger.
          </p>
          <ul className="spacing-bars">
            {[
              'toolbar-edge',
              'toolbar-edge-small',
              'toolbar-edge-compact',
              'toolbar-track',
              'target-pointer',
              'target-touch',
            ].map((token) => (
              <Measure key={token} token={token} />
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
