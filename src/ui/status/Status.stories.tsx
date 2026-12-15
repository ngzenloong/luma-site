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
    (Story, { name, parameters }) => (
      <Specimen
        section="Components"
        title={name}
        note={parameters.note}
        related={['See the checks in Review', 'product-workbench--chart']}
      >
        <div className="kit-example">
          <Story />
        </div>
      </Specimen>
    ),
  ],
} satisfies Meta<typeof Status>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Running: Story = {
  parameters: {
    note: 'The preview is measuring drawing activity. The label stays visible when reduced motion stops the spinner.',
  },
  args: checkStatuses.pending,
};
export const Passed: Story = {
  parameters: {
    note: 'The renderer stopped drawing at rest and woke on input. Review still checks the files and renderer before allowing approval.',
  },
  args: checkStatuses.passed,
};
export const NeedsAttention: Story = {
  name: 'Needs attention',
  parameters: {
    note: 'A check ran and found a problem. Open the failing row to see which behavior needs attention.',
  },
  args: checkStatuses.failed,
};
export const Fallback: Story = {
  parameters: {
    note: 'The preview still runs, but it used a different renderer from the one in the plan. Confirm the renderer before approving.',
  },
  args: checkStatuses.fallback,
};
export const Unavailable: Story = {
  parameters: {
    note: 'The browser could not run the renderer. The checks are marked as skipped, so there is no pass or fail result.',
  },
  args: checkStatuses.unavailable,
};
export const Baseline: Story = {
  parameters: {
    note: 'This is the original behavior. The light looks still, but the renderer keeps drawing. Compare it with the latest run.',
  },
  args: checkStatuses.baseline,
};
