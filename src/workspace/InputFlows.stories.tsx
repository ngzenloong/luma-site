import { useState } from 'react';
import { choices, defaults } from '../demo/plan';
import { Bot } from '../rendering/light-forms/Bot';
import { formFor } from '../rendering/light-forms/light-forms';
import { ChoiceButton } from '../ui/button/ChoiceButton';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { GuestProject } from './GuestProject';
import { ToolWindow } from './tools/ToolWindow';
import { Workspace } from './Workspace';
import original from '../content/landing.json';
import { Specimen } from '../../.storybook/Specimen';

const meta = {
  id: 'components-field',
  title: 'Patterns/Input flows',
  parameters: { controls: { disable: true } },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Message: Story = {
  render: () => (
    <Specimen
      section="Patterns"
      title="Team message"
      note="Click the field to type. Enter sends a message. Shift+Enter starts a new line."
    >
      <div className="kit-workspace">
        <GuestProject copy={original}>
          <Workspace scene="desktop" question={original.hero.question} autoPlay={false} />
        </GuestProject>
      </div>
    </Specimen>
  ),
};

export const Terminal: Story = {
  render: () => (
    <Specimen
      section="Patterns"
      title="CLI command"
      note="Type luma status and press Enter to see the active project configuration."
    >
      <div className="kit-workspace">
        <GuestProject copy={original}>
          <Workspace scene="cloud" initialStep={3} autoPlay={false} />
        </GuestProject>
      </div>
    </Specimen>
  ),
};

export const FileSearch: Story = {
  name: 'File search',
  render: () => (
    <Specimen
      section="Patterns"
      title="File search"
      note="Open Search files, then enter a filename."
    >
      <div className="kit-mini">
        <ToolWindow scene="search" autoPlay={false} />
      </div>
    </Specimen>
  ),
};

export const PlanAnswers: Story = {
  name: 'Plan answers',
  render: function PlanChoices() {
    const [plan, setPlan] = useState(defaults);
    return (
      <Specimen
        section="Patterns"
        title="Plan choices"
        note="Each answer updates one decision in the plan."
      >
        <div className="kit-example">
          {(['art', 'motion'] as const).map((field) => (
            <div
              className="kit-line"
              role="group"
              aria-label={field === 'art' ? 'Artwork' : 'Motion'}
              key={field}
            >
              {choices[field].map((value) => (
                <ChoiceButton
                  key={value}
                  label={value}
                  selected={plan[field] === value}
                  preview={
                    field === 'art' ? <Bot size="choice" agent={formFor(value).agent} /> : undefined
                  }
                  onPress={() => {
                    setPlan({ ...plan, [field]: value });
                  }}
                />
              ))}
            </div>
          ))}
        </div>
      </Specimen>
    );
  },
};
