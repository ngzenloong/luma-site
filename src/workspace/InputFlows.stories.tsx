import { useState } from 'react';
import { choices, defaults, hints } from '../demo/plan';
import { galleryFiles } from '../demo/gallery-files';
import { LightSurface } from '../rendering/light-forms/LightSurface';
import { Link } from '../ui/link/Link';
import { storyLink } from '../../.storybook/links';
import './handoff.css';
import { Bot } from '../rendering/light-forms/Bot';
import { formFor } from '../rendering/light-forms/light-forms';
import { ChoiceButton } from '../ui/button/ChoiceButton';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { ToolWindow } from './tools/ToolWindow';
import { WorkspaceExample } from './WorkspaceExample';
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
      note="Type a request. Shift+Enter adds a line and Enter sends it. The reply stays in the same conversation."
    >
      <div className="kit-workspace">
        <WorkspaceExample scene="desktop" />
      </div>
    </Specimen>
  ),
};

export const Terminal: Story = {
  render: () => (
    <Specimen
      section="Patterns"
      title="CLI command"
      note="Run luma status to see the project settings, then luma diff to open the changes. These commands run inside the demo."
    >
      <div className="kit-workspace">
        <WorkspaceExample scene="cloud" initialStep={3} />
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
      note="Open Search files and type “gall”. Enter opens the first match. Escape closes the search and returns focus to the trigger."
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
    const files = galleryFiles(plan);
    return (
      <Specimen
        section="Patterns"
        title="From a choice to a preview"
        note="Choose a light, then switch from Follow to Refract. Watch the instruction change in both the plan and the preview. Try the new gesture."
      >
        <div className="plan-handoff">
          <div className="plan-decisions">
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
                      field === 'art' ? (
                        <Bot size="choice" agent={formFor(value).agent} />
                      ) : undefined
                    }
                    onPress={() => {
                      setPlan({ ...plan, [field]: value });
                    }}
                  />
                ))}
              </div>
            ))}
            <div aria-live="polite">
              <h2>{files.plan.path}</h2>
              <pre>{files.plan.after.join('\n')}</pre>
            </div>
            <Link
              {...storyLink('product-workbench--decisions')}
              label="See the question in context"
            />
          </div>
          <figure>
            <div className="plan-art">
              <LightSurface agent={formFor(plan.art).agent} plan={plan} live />
            </div>
            <figcaption>
              {plan.art} · {hints[plan.motion]}
            </figcaption>
          </figure>
        </div>
      </Specimen>
    );
  },
};
