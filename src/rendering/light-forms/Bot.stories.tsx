import type { Meta, StoryObj } from '@storybook/react-vite';
import { Bot } from './Bot';
import { agents } from '../../demo/gallery';
import { Specimen } from '../../../.storybook/Specimen';

const meta = {
  id: 'product-bot',
  title: 'Components/Bot',
  component: Bot,
  parameters: {
    actions: { disable: true },
    controls: { include: ['agent', 'size', 'active'] },
  },
  argTypes: {
    agent: { control: 'select', options: agents.map(({ id }) => id) },
    size: {
      control: 'select',
      options: ['rail', 'participant', 'message', 'choice', 'summary', 'task'],
    },
    active: { control: 'boolean', if: { arg: 'size', eq: 'participant' } },
  },
  decorators: [
    (Story, { args }) => (
      <Specimen
        title="Bot"
        section="Components"
        note="Change the agent or its placement. The participant size also shows who is active."
      >
        <div className="kit-example kit-bots">
          <div className="kit-line">
            <Story />
            <span>{agents.find((agent) => agent.id === args.agent)?.name}</span>
          </div>
        </div>
      </Specimen>
    ),
  ],
} satisfies Meta<typeof Bot>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Expressions: Story = { name: 'Agent rail', args: { agent: 'design', size: 'rail' } };
export const Participant: Story = {
  args: { agent: 'engineering', size: 'participant', active: true },
};
