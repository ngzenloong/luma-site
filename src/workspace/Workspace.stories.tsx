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
      <Specimen
        section="Experiences"
        title={name}
        note={parameters.note}
        related={parameters.related}
      >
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
    related: ['Test a draft during playback', 'governance--chat'],
    note: 'Select an agent to inspect its file. Open Plan to see how the team turns a brief into decisions.',
  },
  args: { scene: 'desktop', initialStep: 4 },
};
export const Decisions: Story = {
  name: 'Plan the gallery',
  parameters: {
    related: ['Compare choices and outputs', 'components-field--plan-answers'],
    note: 'Choose a light, a gesture and a renderer. Each answer changes PLAN.md. On a narrow screen, open Output to read it.',
  },
  args: { scene: 'plan', initialStep: 1 },
};
export const Files: Story = {
  name: 'File changes',
  parameters: {
    related: ['Find a file by name', 'components-field--file-search'],
    note: 'Gallery.tsx is open. Pick another file on the left to compare its changes. On a narrow screen, use Files to open the list.',
  },
  args: { scene: 'cloud', initialStep: 1 },
};
export const Preview: Story = {
  name: 'Living Light preview',
  parameters: {
    related: ['See how the forms are drawn', 'foundations-brand--agent-signatures'],
    note: 'Drag the light, then use the arrows to try another shape. Open Code to see what powers the preview.',
  },
  args: { scene: 'cloud', initialStep: 4 },
};
export const Selection: Story = {
  name: 'Point and refine',
  parameters: {
    related: ['Compare motion curves', 'foundations-motion--easing-curves'],
    note: 'Choose Softer release, then compare Before and After. Replay the gesture and watch how long the light takes to settle.',
  },
  args: { scene: 'tools', initialStep: 2 },
};
export const Chart: Story = {
  name: 'Rendering checks',
  parameters: {
    related: ['Review the change', 'product-workbench--pull-request'],
    note: 'A still image can keep using the GPU. Compare the two traces after the gesture ends, then run the checks again in your browser.',
  },
  args: { scene: 'team', initialStep: 5 },
};
export const PullRequest: Story = {
  name: 'Review changes',
  parameters: {
    related: ['Compare site and workspace actions', 'brand-surfaces--across-surfaces'],
    note: 'Inspect a file, then return to PR. You can approve the demo change once the checks pass. Nothing is sent to GitHub.',
  },
  args: { scene: 'team', initialStep: 6 },
};
