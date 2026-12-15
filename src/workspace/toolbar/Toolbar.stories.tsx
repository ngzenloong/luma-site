import type { Meta, StoryObj } from '@storybook/react-vite';
import { GuestProject } from '../GuestProject';
import { WorkspaceExample } from '../WorkspaceExample';
import { ToolWindow } from '../tools/ToolWindow';
import { Button } from '../../ui/button/Button';
import { demoButtons, useDemoAction } from '../Project';
import copy from '../../content/landing.json';
import { Specimen } from '../../../.storybook/Specimen';

const meta = {
  id: 'components-toolbar',
  title: 'Patterns/Toolbar',
  parameters: { controls: { disable: true } },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

function DemoAction() {
  const demo = useDemoAction();
  return demo && <Button {...demo} {...demoButtons.header} />;
}

export const Workspace: Story = {
  render: () => (
    <Specimen
      section="Patterns"
      title="Workspace toolbar"
      note="Play the conversation. The thin track under the pause button shows progress. On narrow screens the branch name gives way to the controls."
    >
      <div className="kit-workspace">
        <WorkspaceExample scene="desktop" initialStep={4} />
      </div>
    </Specimen>
  ),
};

export const Dialog: Story = {
  render: () => (
    <Specimen
      section="Patterns"
      title="Dialog toolbar"
      note="Open the workspace. Playback and Close sit together in the title bar. Press Escape to return to the opening button."
    >
      <GuestProject copy={copy}>
        <DemoAction />
      </GuestProject>
    </Specimen>
  ),
};

export const Tool: Story = {
  render: () => (
    <Specimen
      section="Patterns"
      title="Single tool"
      note="A single tool needs just its name and playback control. Start the search demo and let it finish to see the replay action."
    >
      <div className="kit-mini">
        <ToolWindow scene="search" autoPlay={false} />
      </div>
    </Specimen>
  ),
};
