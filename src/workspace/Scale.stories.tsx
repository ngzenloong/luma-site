import original from '../content/landing.json';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { GuestProject } from './GuestProject';
import { Workspace } from './Workspace';
import { Specimen } from '../../.storybook/Specimen';

const meta = {
  title: 'Foundations/Responsive scale',
  parameters: { controls: { disable: true } },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;
type Scale = 'desktop' | 'tablet' | 'phone';

function Example({ scale }: { scale: Scale }) {
  return (
    <Specimen section="Foundations" title={scale[0].toUpperCase() + scale.slice(1)}>
      <div data-control-scale={scale} className="kit-workspace scale-workspace">
        <GuestProject copy={original}>
          <Workspace
            scene="desktop"
            initialStep={4}
            question={original.hero.question}
            autoPlay={false}
          />
        </GuestProject>
      </div>
    </Specimen>
  );
}

export const Desktop: Story = { render: () => <Example scale="desktop" /> };
export const Tablet: Story = { render: () => <Example scale="tablet" /> };
export const Phone: Story = { render: () => <Example scale="phone" /> };
