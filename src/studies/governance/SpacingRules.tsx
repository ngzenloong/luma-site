import { useState, type CSSProperties } from 'react';
import { storyLink } from '../../../.storybook/links';
import { LightPrint } from '../../rendering/light-forms/LightPrint';
import { pixels } from '../../ui/foundations/css-values';
import { literalLength, misplacedSize } from '../../ui/foundations/style-rules';
import { Link } from '../../ui/link/Link';
import { Slider } from '../../ui/slider/Slider';
import { Status } from '../../ui/status/Status';
import { ViewSwitcher } from '../../ui/view-switcher/ViewSwitcher';

const options = ['Icon token', 'Fixed value', 'Spacing token'] as const;

export function SpacingRules() {
  const [source, setSource] = useState<(typeof options)[number]>('Icon token');
  const [growth, setGrowth] = useState(0);
  const styles = getComputedStyle(document.documentElement);
  const space = pixels(styles.getPropertyValue('--space-lg'));
  const icon = pixels(styles.getPropertyValue('--glyph-lg'));
  const size = icon + growth;
  // Both icons and the gap can double. Keep one scale across the three examples.
  const maxIcon = icon * 2;
  const scale = 100 / (2 * maxIcon + Math.max(maxIcon, space));
  const value = {
    'Icon token': 'var(--glyph-lg)',
    'Fixed value': space + 'px',
    'Spacing token': 'var(--space-lg)',
  }[source];
  const gap = source === 'Icon token' ? size : space;
  const declaration = 'gap: ' + value + ';';
  const fixed = literalLength.test(declaration);
  const coupled = misplacedSize('gap', value);
  return (
    <main className="kit governance">
      <header className="kit-heading">
        <h1>Spacing tokens</h1>
        <p>
          Drag the slider to enlarge the icons. Switch between the three CSS values for{' '}
          <code>gap</code> and watch the distance between them.
        </p>
      </header>
      <div className="review-pair">
        <div className="review-inputs">
          <ViewSwitcher
            label="Gap source"
            variant="filter"
            items={options}
            selected={source}
            onSelect={setSource}
          />
          <code>{declaration}</code>
          <Status
            label={fixed || coupled ? 'Blocked by the spacing rules' : 'Passes the spacing rules'}
            tone={fixed || coupled ? 'error' : 'success'}
          />
          <p>
            {fixed
              ? 'The gap stays fixed, but a change to the spacing token would have no effect. CI rejects the hardcoded length.'
              : coupled
                ? 'The gap grows with the icon. CI rejects icon size tokens in spacing properties.'
                : 'The gap uses the spacing token. Resizing the icons leaves it unchanged.'}
          </p>
        </div>
        <figure className="spacing-study">
          <div
            className="spacing-figure"
            style={
              {
                '--sample-size': size * scale + '%',
                '--sample-gap': gap * scale + '%',
              } as CSSProperties
            }
          >
            <LightPrint agent="engineering" />
            <span aria-hidden="true" />
            <LightPrint agent="design" />
          </div>
          <figcaption>
            Icon {size}px · Gap {gap}px
          </figcaption>
          <Slider label="Enlarge icons" max={icon} value={growth} onChange={setGrowth} />
        </figure>
      </div>
      <p>
        The diagram is enlarged. The labels show CSS pixels. This example and <code>npm test</code>{' '}
        run the same two checks on the declaration above.
      </p>
      <Link {...storyLink('foundations--space-and-shape')} label="Explore space and shape" />
    </main>
  );
}
