import type { Meta, StoryObj } from '@storybook/react-vite';
import copy from '../content/landing.json';
import { Button } from '../ui/button/Button';
import { Link } from '../ui/link/Link';
import { GuestProject } from '../workspace/GuestProject';
import { demoButtons, useDemoAction } from '../workspace/Project';
import { storyLink } from '../../.storybook/links';
import './studies.css';

const meta = {
  id: 'brand-surfaces',
  title: 'Brand/Across surfaces',
  parameters: { controls: { disable: true } },
} satisfies Meta;
export default meta;

const placements = [
  ['header', 'In the header, a green dot signals that the workspace is available.'],
  ['menu', 'In the phone menu, the same action has a larger touch area.'],
  ['reply', 'Inside a reply, the action sits on the text baseline. The message comes first.'],
  ['closing', 'At the end of the tour, the primary action takes the lead.'],
] as const;

function Entrances() {
  const action = useDemoAction();
  if (!action) return null;
  return placements.map(([place, note]) => (
    <div className="kit-index-row" key={place}>
      <Button {...action} {...demoButtons[place]} />
      <span>{note}</span>
    </div>
  ));
}

export const AcrossSurfaces: StoryObj<typeof meta> = {
  name: 'Across surfaces',
  render: () => (
    <main className="kit folio">
      <header className="kit-heading">
        <h1>One action, four contexts</h1>
        <p>
          The marketing page and the product use the same button and open the same workspace. Start
          a draft in one, press Escape, then open another. Your draft follows you.
        </p>
      </header>
      <GuestProject copy={copy}>
        <Entrances />
      </GuestProject>
      <Link {...storyLink('components-button--service')} label="Inspect the service variant" />
    </main>
  ),
};
