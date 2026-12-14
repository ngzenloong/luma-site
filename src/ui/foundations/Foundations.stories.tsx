import { Link } from '../link/Link';
import { storyLink } from '../../../.storybook/links';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Wordmark } from '../Wordmark';
import { Specimen } from '../../../.storybook/Specimen';
import { GridStudy } from '../../landing/tour/GridStudy';
import { ColorStudy } from './ColorStudy';
import { TypographyStudy } from './TypographyStudy';

const meta = {
  title: 'Foundations',
  parameters: { controls: { disable: true } },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

function Token({ name }: { name: string }) {
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue('--' + name)
    .trim();
  return (
    <div className="kit-token">
      <code>--{name}</code>
      <span>{value}</span>
    </div>
  );
}

const guides = [
  ['Grid', 'Place the workspace and its caption on a shared grid.', 'foundations--grid'],
  ['Color', 'Choose a surface, text color or status signal.', 'foundations--color'],
  ['Typography', 'Compare headlines, conversation text and code.', 'foundations--typography'],
  [
    'Space and shape',
    'Look up spacing, corner radii and target sizes.',
    'foundations--space-and-shape',
  ],
  [
    'Responsive scale',
    'Compare controls on desktop, tablet and phone.',
    'foundations-responsive-scale--desktop',
  ],
  [
    'Motion',
    'Inspect easing, timing and transition behavior.',
    'foundations-motion--easing-curves',
  ],
] as const;

export const Overview: Story = {
  name: 'Foundation guide',
  render: () => (
    <main className="kit" data-section="Foundations">
      <header className="kit-heading">
        <Wordmark />
        <h1>Foundations</h1>
        <p>The design rules shared by the landing page and workspace.</p>
      </header>
      <nav className="kit-index" aria-label="Foundations">
        {guides.map(([title, description, id]) => (
          <div key={id} className="kit-index-row">
            <Link {...storyLink(id)} label={title} />
            <span>{description}</span>
          </div>
        ))}
      </nav>
    </main>
  ),
};

export const Grid: Story = {
  render: () => (
    <Specimen section="Foundations" title="Grid">
      <GridStudy />
    </Specimen>
  ),
};

export const Color: Story = {
  render: () => (
    <Specimen section="Foundations" title="Color">
      <ColorStudy />
    </Specimen>
  ),
};

export const Typography: Story = {
  render: () => (
    <Specimen section="Foundations" title="Typography">
      <TypographyStudy />
    </Specimen>
  ),
};

export const SpaceAndShape: Story = {
  name: 'Space and shape',
  render: () => (
    <Specimen section="Foundations" title="Space and shape">
      <div className="kit-space">
        {[1, 2, 3, 4, 6, 8, 12, 16].map((step) => (
          <div key={step}>
            <Token name={'space-' + step} />
            <span style={{ width: 'var(--space-' + step + ')' }} />
          </div>
        ))}
      </div>
      <div className="kit-radii">
        <div>
          <div />
          <Token name="columns" />
          <Token name="rows" />
          <Token name="frame-radius" />
          <Token name="window-radius" />
          <Token name="panel-radius" />
          <Token name="input-radius" />
          <Token name="radius" />
        </div>
        <Token name="light-rim" />
        <Token name="toolbar-edge" />
        <Token name="toolbar-edge-small" />
        <Token name="toolbar-edge-compact" />
        <Token name="target-pointer" />
        <Token name="target-touch" />
        <Token name="toolbar-track" />
      </div>
    </Specimen>
  ),
};
