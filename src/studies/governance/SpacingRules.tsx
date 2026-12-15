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
        <h1>What sets the gap?</h1>
        <p>
          All three choices start with the same gap. Enlarge the icons, then change the rule. Only
          one keeps the gap independent and follows the spacing scale.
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
              ? 'A fixed length bypasses the shared scale. Use a spacing token so the gap follows future changes to that scale.'
              : coupled
                ? 'The gap follows the icon. Enlarging a glyph would also move its neighbor. Give the gap a spacing token.'
                : 'The gap follows the spacing scale. The icons can grow independently.'}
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
        The illustration uses a magnified scale. The numbers show the CSS sizes, and the verdict
        uses the same two rules as CI.
      </p>
      <Link {...storyLink('foundations--space-and-shape')} label="Explore space and shape" />
    </main>
  );
}
