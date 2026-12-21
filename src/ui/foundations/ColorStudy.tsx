import { checkStatuses } from '../../demo/check-status';
import { Status } from '../status/Status';
import { chapters } from '../../demo/chapters';
import { auroraSettings, profiles } from '../../rendering/aurora/aurora';
import './visual-studies.css';

const palette = [
  {
    title: 'Ground',
    colors: [
      ['paper', 'Page and workspace'],
      ['surface', 'Raised surface'],
      ['soft', 'Secondary control'],
      ['line', 'Divider'],
    ],
  },
  {
    title: 'Signal',
    colors: [
      ['ink', 'Headings and active controls'],
      ['silver', 'Descriptions and navigation'],
      ['muted', 'Captions and subdued states'],
      ['blue', 'Keyboard focus'],
      ['green', 'Passed check'],
      ['red', 'Failed check'],
    ],
  },
] as const;

export function ColorStudy() {
  const tokens = getComputedStyle(document.documentElement);
  return (
    <div className="visual-study">
      <section className="palette-surface" aria-label="Color in the workspace">
        <div className="palette-review">
          <div className="palette-review-bar">
            <code>motion.ts</code>
            <span>Changed</span>
          </div>
          <div className="palette-lines">
            <code>− requestAnimationFrame(draw)</code>
            <code>+ if (moving) requestAnimationFrame(draw)</code>
          </div>
          <div className="palette-result">
            <Status {...checkStatuses.passed} />
          </div>
        </div>
        <p>
          Minus and plus mark the old and new lines. The checkmark and label tell you the result
          even without color.
        </p>
      </section>
      {palette.map(({ title, colors }) => (
        <section className="study-section" key={title}>
          <h2>{title}</h2>
          <ul className="palette-swatches">
            {colors.map(([name, usage]) => {
              const token = '--' + name;
              return (
                <li key={name}>
                  <div
                    aria-hidden="true"
                    className="palette-chip"
                    style={{ background: 'var(' + token + ')' }}
                  />
                  <div>
                    <code>{token}</code>
                    <span>{tokens.getPropertyValue(token).trim()}</span>
                  </div>
                  <p>{usage}</p>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      <section className="study-section">
        <h2>Chapter light</h2>
        <p>The progress line picks up the light at the edge of each chapter.</p>
        <ul className="palette-chapters">
          {chapters.map(({ key, title }) => (
            <li key={key}>
              <span
                aria-hidden="true"
                style={{ background: auroraSettings(key, () => 0.5).colors[3] }}
              />
              <span>{title}</span>
              <small>{profiles[key].name}</small>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
