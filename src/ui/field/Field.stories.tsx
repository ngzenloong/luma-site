import type { Meta, StoryObj } from '@storybook/react-vite';
import { useArgs } from 'storybook/preview-api';
import { fn } from 'storybook/test';
import { Specimen } from '../../../.storybook/Specimen';
import copy from '../../content/landing.json';
import { Field } from './Field';

const meta = {
  title: 'Components/Text field',
  component: Field,
  args: { onChange: fn() },
  argTypes: {
    label: { control: 'text' },
    value: { control: 'text' },
    multiline: { control: 'boolean' },
    error: { control: 'text' },
    isDisabled: { control: 'boolean' },
  },
  parameters: { controls: { include: ['label', 'value', 'multiline', 'error', 'isDisabled'] } },
  decorators: [
    (Story, { name }) => (
      <Specimen section="Components" title={name}>
        <div className="kit-example">
          <Story />
        </div>
      </Specimen>
    ),
  ],
  render: function Render(args) {
    const [, update] = useArgs();
    return (
      <Field
        {...args}
        onChange={(value) => {
          args.onChange(value);
          update({ value });
        }}
      />
    );
  },
} satisfies Meta<typeof Field>;
export default meta;
type Story = StoryObj<typeof Field>;

export const Labeled: Story = {
  name: 'Single line',
  args: { variant: 'labeled', label: 'Button label', value: copy.access.action, multiline: false },
};
export const Multiline: Story = {
  args: { variant: 'labeled', label: 'Description', value: copy.hero.description, multiline: true },
};
export const Invalid: Story = {
  args: {
    variant: 'labeled',
    label: 'Button label',
    value: '',
    multiline: false,
    error: 'Enter a button label.',
  },
};
