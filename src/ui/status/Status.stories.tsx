import type { Meta, StoryObj } from '@storybook/react-vite';
import { Status } from './Status';
import { checkStatuses } from '../../demo/check-status';
import { Specimen } from '../../../.storybook/Specimen';

const meta = {
  title: 'Components/Status',
  component: Status,
  parameters: { controls: { include: ['label', 'tone'] }, actions: { disable: true } },
  argTypes: {
    label: { control: 'text' },
    tone: { control: 'select', options: ['neutral', 'pending', 'success', 'warning', 'error'] },
  },
  decorators: [
    (Story, { name }) => (
      <Specimen section="Components" title={name} note="Status from the checks panel in Review.">
        <div className="kit-example">
          <Story />
        </div>
      </Specimen>
    ),
  ],
} satisfies Meta<typeof Status>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Running: Story = { args: checkStatuses.pending };
export const Passed: Story = { args: checkStatuses.passed };
export const NeedsAttention: Story = { name: 'Needs attention', args: checkStatuses.failed };
export const Fallback: Story = { args: checkStatuses.fallback };
export const Unavailable: Story = { args: checkStatuses.unavailable };
export const Baseline: Story = { args: checkStatuses.baseline };
