import type { Meta, StoryObj } from '@storybook/react-vite';
import type { ComponentProps } from 'react';
import { fn } from 'storybook/test';
import { Button } from './Button';
import { Specimen } from '../../../.storybook/Specimen';

const meta = {
  title: 'Components/Button',
  component: Button,
  args: { onPress: fn() },
  parameters: { controls: { include: ['label', 'size', 'isDisabled'] } },
  argTypes: {
    label: { control: 'text', description: 'The visible action label.' },
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
    isDisabled: { control: 'boolean' },
    serviceStatus: { control: 'inline-radio', options: ['running', 'offline'] },
  },
  decorators: [
    (Story, { name }) => (
      <Specimen
        section="Components"
        title={name}
        note={
          name === 'Text'
            ? 'Use a text action for a secondary task inside a tool window.'
            : name === 'Service'
              ? 'A green dot shows the service is running. The status is also available to screen readers.'
              : 'Use the primary action to approve changes, secondary to run checks and ghost to view run history.'
        }
      >
        <div className="kit-example">
          <Story />
        </div>
      </Specimen>
    ),
  ],
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<ComponentProps<typeof Button>>;

export const Primary: Story = {
  args: { variant: 'primary', size: 'sm', label: 'Approve changes' },
};

export const Secondary: Story = {
  args: {
    variant: 'secondary',
    size: 'sm',
    label: 'Run checks',
  },
};

export const Ghost: Story = {
  argTypes: { size: { control: 'inline-radio', options: ['inline', 'compact', 'sm', 'md', 'lg'] } },
  args: { variant: 'ghost', size: 'sm', label: 'Run history' },
};

export const Service: Story = {
  argTypes: { size: { control: 'inline-radio', options: ['md', 'lg'] } },
  args: { variant: 'service', label: 'Try luma', serviceStatus: 'running', size: 'md' },
  parameters: { controls: { include: ['label', 'size', 'serviceStatus', 'isDisabled'] } },
};

export const Text: Story = {
  args: { variant: 'text', size: 'sm', label: 'Restore this version' },
  parameters: { controls: { include: ['label', 'isDisabled'] } },
};
