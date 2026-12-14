import original from '../content/landing.json';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { GuestProject } from './GuestProject';
import { Workspace } from './Workspace';
import { Specimen } from '../../.storybook/Specimen';
const meta = {
  id: 'product-workbench',
  title: 'Experiences/Workbench',
  component: Workspace,
  parameters: { controls: { include: ['autoPlay', 'question'] } },
  args: { question: original.hero.question, autoPlay: false },
  argTypes: { question: { control: 'text' }, autoPlay: { control: 'boolean' } },
  decorators: [
    (Story, { name }) => (
      <Specimen section="Experiences" title={name} note="Press play to continue the conversation.">
        <div className="kit-workspace">
          <GuestProject copy={original}>
            <Story />
          </GuestProject>
        </div>
      </Specimen>
    ),
  ],
} satisfies Meta<typeof Workspace>;
export default meta;
type Story = StoryObj<typeof meta>;
export const TeamChat: Story = { name: 'Team chat', args: { scene: 'desktop', initialStep: 4 } };
export const Decisions: Story = { name: 'Opening study', args: { scene: 'plan', initialStep: 1 } };
export const Files: Story = { name: 'File changes', args: { scene: 'cloud', initialStep: 1 } };
export const Preview: Story = {
  name: 'Living Light preview',
  args: { scene: 'cloud', initialStep: 4 },
};
export const Selection: Story = {
  name: 'Point and refine',
  args: { scene: 'tools', initialStep: 2 },
};
export const Chart: Story = { name: 'Local draw trace', args: { scene: 'team', initialStep: 5 } };
export const PullRequest: Story = {
  name: 'Review changes',
  args: { scene: 'team', initialStep: 6 },
};
