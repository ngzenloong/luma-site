import original from '../content/landing.json';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { WorkspaceExample } from './WorkspaceExample';
import { Workspace } from './Workspace';
import { Specimen } from '../../.storybook/Specimen';
const meta = {
  id: 'product-workbench',
  title: 'Experiences/Workbench',
  component: Workspace,
  render: (args) => <WorkspaceExample {...args} />,
  parameters: { controls: { include: ['autoPlay', 'question'] } },
  args: { question: original.hero.question, autoPlay: false },
  argTypes: { question: { control: 'text' }, autoPlay: { control: 'boolean' } },
  decorators: [
    (Story, { name, parameters }) => (
      <Specimen section="Experiences" title={name} note={parameters.note}>
        <div className="kit-workspace">
          <Story />
        </div>
      </Specimen>
    ),
  ],
} satisfies Meta<typeof Workspace>;
export default meta;
type Story = StoryObj<typeof meta>;
export const TeamChat: Story = {
  name: 'Team chat',
  parameters: {
    note: 'Open an agent’s file or type a message. This conversation is a working example from the landing page.',
  },
  args: { scene: 'desktop', initialStep: 4 },
};
export const Decisions: Story = {
  name: 'Opening study',
  parameters: { note: 'Choose the first piece a visitor will see. Look for its name in PLAN.md.' },
  args: { scene: 'plan', initialStep: 1 },
};
export const Files: Story = {
  name: 'File changes',
  parameters: { note: 'Open Gallery.tsx from the conversation to read the diff.' },
  args: { scene: 'cloud', initialStep: 1 },
};
export const Preview: Story = {
  name: 'Living Light preview',
  parameters: {
    note: 'Move across the light, then use the arrows to see how the next piece responds.',
  },
  args: { scene: 'cloud', initialStep: 4 },
};
export const Selection: Story = {
  name: 'Point and refine',
  parameters: {
    note: 'Choose Softer release and replay the gesture. Watch what happens after you let go.',
  },
  args: { scene: 'tools', initialStep: 2 },
};
export const Chart: Story = {
  name: 'Local draw trace',
  parameters: {
    note: 'Run the checks. The trace counts how often the preview draws after the pointer stops.',
  },
  args: { scene: 'team', initialStep: 5 },
};
export const PullRequest: Story = {
  name: 'Review changes',
  parameters: {
    note: 'Open a file to review its changes. Run the checks before approving the pull request.',
  },
  args: { scene: 'team', initialStep: 6 },
};
