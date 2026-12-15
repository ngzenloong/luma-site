import type { Meta, StoryObj } from '@storybook/react-vite';
import { useArgs } from 'storybook/preview-api';
import { fn } from 'storybook/test';
import { Specimen } from '../../../.storybook/Specimen';
import { Slider } from './Slider';

const meta = {
  title: 'Components/Slider',
  component: Slider,
  args: { label: 'Progress', value: 50, onChange: fn() },
  argTypes: { value: { control: { type: 'range', min: 0, max: 100 } }, label: { control: 'text' } },
  parameters: {
    controls: { include: ['value', 'label'] },
  },
  decorators: [
    (Story, { args }) => (
      <Specimen
        section="Components"
        title="Percentage slider"
        note="Drag to set a percentage, or use the arrow keys to move one percentage point at a time."
        related={['Scrub an easing curve', 'foundations-motion--easing-curves']}
      >
        <label>
          {args.label} · {args.value}%<Story />
        </label>
      </Specimen>
    ),
  ],
} satisfies Meta<typeof Slider>;
export default meta;
export const Percentage: StoryObj<typeof meta> = {
  render: function Percentage(args) {
    const [, update] = useArgs();
    return (
      <Slider
        {...args}
        onChange={(value) => {
          args.onChange(value);
          update({ value });
        }}
      />
    );
  },
};
