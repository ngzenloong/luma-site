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
    function ControlledExample(Story, { args }) {
      const [, update] = useArgs();
      const onChange = (value: number) => {
        args.onChange(value);
        update({ value });
      };
      return (
        <Specimen
          section="Components"
          title="Percentage slider"
          note="Drag to set a percentage, or use the arrow keys to move one percentage point at a time."
          related={['Scrub an easing curve', 'foundations-motion--easing-curves']}
        >
          <label>
            {args.label} · {args.value}%{Story({ args: { ...args, onChange } })}
          </label>
        </Specimen>
      );
    },
  ],
} satisfies Meta<typeof Slider>;
export default meta;
export const Percentage: StoryObj<typeof meta> = {};
