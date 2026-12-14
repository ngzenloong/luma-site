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
  args: { scene: 'history' },
  render: (args) => (
    <Specimen
      section="Patterns"
      title="Checkpoints"
      note="Select a version to restore in this preview."
    >
      <div className="kit-mini">
        <ToolWindow {...args} />
      </div>
    </Specimen>
  ),
};
export const Mobile: Story = {
  args: { scene: 'mobile' },
  render: (args) => (
    <Specimen
      section="Patterns"
      title="Mobile agent"
      note="Switch between the dashboard and a single run."
    >
      <div className="kit-mini">
        <ToolWindow {...args} />
      </div>
    </Specimen>
  ),
};
