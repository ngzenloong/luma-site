import { Link } from '../link/Link';
import { storyLink } from '../../../.storybook/links';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Wordmark } from '../Wordmark';
import { Specimen } from '../../../.storybook/Specimen';
import { GridStudy } from '../../landing/tour/GridStudy';
import { SpaceStudy } from './SpaceStudy';
import { ColorStudy } from './ColorStudy';
import { TypographyStudy } from './TypographyStudy';

const meta = {
  title: 'Foundations',
  parameters: { controls: { disable: true } },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const guides = [
  ['Grid', 'Switch between the opening and Plan on a nine-column grid.', 'foundations--grid'],
  ['Color', 'Choose a surface, text color or status signal.', 'foundations--color'],
  ['Typography', 'Compare headlines, conversation text and code.', 'foundations--typography'],
  [
    'Space and shape',
    'Measure the gaps, corners and touch targets at this screen size.',
    'foundations--space-and-shape',
  ],
  [
    'Responsive scale',
    'Compare controls on desktop, tablet and phone.',
    'foundations-responsive-scale--desktop',
  ],
  [
    'Motion',
    'Scrub the timing curves and replay the page entrance.',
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
        <p>
          Start with the grid to see where the workspace sits. The remaining studies show what
          changes inside it as space gets tighter.
        </p>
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
    <Specimen
      section="Foundations"
      title="Grid"
      note="Nine columns and six rows frame the page. Compare Opening and Plan on desktop, then try Phone to see where the navigation goes."
    >
      <GridStudy />
    </Specimen>
  ),
};

export const Color: Story = {
  render: () => (
    <Specimen
      section="Foundations"
      title="Color"
      note="The page uses light to mark a chapter. Inside a review, color has to tell you exactly what changed."
    >
      <ColorStudy />
    </Specimen>
  ),
};

export const Typography: Story = {
  render: () => (
    <Specimen
      section="Foundations"
      title="Typography"
      related={['See the headline in motion', 'foundations-motion--scramble-entry']}
    >
      <TypographyStudy />
    </Specimen>
  ),
};

export const SpaceAndShape: Story = {
  name: 'Space and shape',
  render: () => (
    <Specimen
      section="Foundations"
      title="Space and shape"
      related={['Try the spacing rule', 'governance--spacing']}
    >
      <SpaceStudy />
    </Specimen>
  ),
};
