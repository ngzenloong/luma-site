import { ToolWindow } from './ToolWindow';
import { Specimen } from '../../../.storybook/Specimen';
import type { Meta, StoryObj } from '@storybook/react-vite';

const meta = {
  id: 'product-tools',
  title: 'Patterns/Developer tools',
  component: ToolWindow,
  parameters: { controls: { disable: true } },
} satisfies Meta<typeof ToolWindow>;
export default meta;
type Story = StoryObj<typeof meta>;
export const History: Story = {
  name: 'Checkpoints',
  args: { scene: 'history' },
  render: (args) => (
    <Specimen
      section="Patterns"
      title="Checkpoints"
      note="Select a version, then restore it. The checkmark shows the saved choice even when you highlight another version."
    >
      <div className="kit-mini">
        <ToolWindow {...args} />
      </div>
    </Specimen>
  ),
};
export const Mobile: Story = {
  name: 'Task queue',
  args: { scene: 'mobile' },
  render: (args) => (
    <Specimen
      section="Patterns"
      title="Task queue"
      note="Pick a task in Dashboard to follow one agent. Choose All tasks to return to the queue."
    >
      <div className="kit-mini">
        <ToolWindow {...args} />
      </div>
    </Specimen>
  ),
};
