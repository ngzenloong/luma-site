import type { Meta, StoryObj } from '@storybook/react-vite';
import { useArgs } from 'storybook/preview-api';
import { fn } from 'storybook/test';
import { Specimen } from '../../../.storybook/Specimen';
import { Bot } from '../../rendering/light-forms/Bot';
import { ChoiceButton } from './ChoiceButton';

const meta = {
  title: 'Components/Choice',
  component: ChoiceButton,
  args: { onPress: fn(), selected: false },
  parameters: { controls: { include: ['label', 'selected'] } },
  argTypes: { label: { control: 'text' }, selected: { control: 'boolean' } },
  decorators: [
    (Story, { name }) => (
      <Specimen
        section="Components"
        title={name}
        note="Press the choice to change its selected state."
      >
        <div className="kit-example">
          <Story />
        </div>
      </Specimen>
    ),
  ],
  render: function Render(args) {
    const [, update] = useArgs();
    return (
      <ChoiceButton
        {...args}
        onPress={() => {
          args.onPress();
          update({ selected: !args.selected });
        }}
      />
    );
  },
} satisfies Meta<typeof ChoiceButton>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Text: Story = { args: { label: 'Follow' } };
export const WithPreview: Story = {
  args: { label: 'Halo', selected: true, preview: <Bot agent="design" size="choice" /> },
};
