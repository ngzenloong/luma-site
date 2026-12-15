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
      note="The project, current branch and playback controls."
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
      note="Open the workspace to see its playback and close controls."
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
      title="Tool window"
      note="Pause the example or replay it from the title bar."
    >
      <div className="kit-mini">
        <ToolWindow scene="search" autoPlay={false} />
      </div>
    </Specimen>
  ),
};
