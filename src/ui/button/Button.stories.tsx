import type { Meta, StoryObj } from '@storybook/react-vite';
import type { ComponentProps } from 'react';
import { useState } from 'storybook/preview-api';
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
    function PressExample(Story, { args, name, parameters }) {
      const [last, setLast] = useState({ count: 0, input: '' });
      const onPress: ComponentProps<typeof Button>['onPress'] = (event) => {
        args.onPress?.(event);
        setLast(({ count }) => ({ count: count + 1, input: event.pointerType }));
      };
      return (
        <Specimen
          section="Components"
          title={name + ' button'}
          note={parameters.note}
          related={parameters.related}
        >
          <div className="kit-example">
            <div className="kit-line">
              {Story({ args: { ...args, onPress } })}
              <output className="kit-meta">
                {last.count
                  ? 'onPress · ' + last.input + ' · ' + last.count
                  : 'Try a click or the Enter key.'}
              </output>
            </div>
          </div>
        </Specimen>
      );
    },
  ],
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<ComponentProps<typeof Button>>;

export const Primary: Story = {
  parameters: {
    note: 'Reserve the strongest contrast for the decision that finishes a task. In Review, approval becomes available only after the checks pass.',
    related: ['Try approval in Review', 'product-workbench--pull-request'],
  },
  args: { variant: 'primary', size: 'sm', label: 'Approve changes' },
};

export const Secondary: Story = {
  parameters: {
    note: 'Keep a repeatable action visible beside the primary one. Running checks again clears the previous approval.',
    related: ['Compare both actions', 'brand-surfaces--across-surfaces'],
  },
  args: {
    variant: 'secondary',
    size: 'sm',
    label: 'Run checks',
  },
};

export const Ghost: Story = {
  parameters: {
    note: 'Run history sits beside the latest test result. Its background appears on hover so the result gets the first glance.',
    related: ['Compare test runs', 'product-workbench--chart'],
  },
  argTypes: { size: { control: 'inline-radio', options: ['inline', 'compact', 'sm', 'md', 'lg'] } },
  args: { variant: 'ghost', size: 'sm', label: 'Run history' },
};

export const Service: Story = {
  argTypes: { size: { control: 'inline-radio', options: ['md', 'lg'] } },
  args: { variant: 'service', label: 'Try luma', serviceStatus: 'running', size: 'md' },
  parameters: {
    note: 'Set serviceStatus to offline in Controls. The dot turns gray and the accessible description changes with it.',
    related: ['Compare the header, menu and reply', 'brand-surfaces--across-surfaces'],
    controls: { include: ['label', 'size', 'serviceStatus', 'isDisabled'] },
  },
};

export const Text: Story = {
  parameters: {
    note: 'Use a text action for a quiet command inside a tool. Restoring a checkpoint changes the current version in place.',
    related: ['Restore a checkpoint', 'product-tools--history'],
    controls: { include: ['label', 'isDisabled'] },
  },
  args: { variant: 'text', size: 'sm', label: 'Restore this version' },
};
