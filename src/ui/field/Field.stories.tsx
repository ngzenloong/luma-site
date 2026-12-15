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
    (Story, { name, parameters }) => (
      <Specimen
        section="Components"
        title={name + ' field'}
        note={parameters.note}
        related={['Try the copy editor', 'content--editor']}
      >
        <div className="kit-example">
          <Story />
        </div>
      </Specimen>
    ),
  ],
  render: function Render(args, { parameters }) {
    const [, update] = useArgs();
    return (
      <Field
        {...args}
        onChange={(value) => {
          args.onChange(value);
          if (parameters.requiredMessage)
            update({ value, error: value.trim() ? '' : parameters.requiredMessage });
          else update({ value });
        }}
      />
    );
  },
} satisfies Meta<typeof Field>;
export default meta;
type Story = StoryObj<typeof Field>;

export const Labeled: Story = {
  parameters: {
    note: 'Keep short labels on one line. Edit the call to action here and see the value update in Controls.',
  },
  name: 'Single line',
  args: { variant: 'labeled', label: 'Button label', value: copy.access.action, multiline: false },
};
export const Multiline: Story = {
  parameters: {
    note: 'Use a larger field for the supporting sentence. Press Enter to add a line while drafting.',
  },
  args: { variant: 'labeled', label: 'Description', value: copy.hero.description, multiline: true },
};
const requiredMessage = 'Enter a button label.';
export const Invalid: Story = {
  parameters: {
    requiredMessage,
    note: 'The missing label needs a specific instruction. Type a label to clear the error, then delete it to see the message return.',
  },
  args: {
    variant: 'labeled',
    label: 'Button label',
    value: '',
    multiline: false,
    error: requiredMessage,
  },
};
