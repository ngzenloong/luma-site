import type { Meta, StoryObj } from '@storybook/react-vite';
import { GuestProject } from '../GuestProject';
import { Workspace as Workbench } from '../Workspace';
import { ToolWindow } from '../tools/ToolWindow';
import { Button } from '../../ui/button/Button';
import { useDemoAction } from '../Project';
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
  return demo && <Button {...demo} variant="service" serviceStatus="running" />;
}

export const Workspace: Story = {
  render: () => (
    <Specimen
      section="Patterns"
      title="Workspace toolbar"
      note="The project, current branch and playback controls."
    >
      <div className="kit-workspace">
        <GuestProject copy={copy}>
          <Workbench scene="desktop" initialStep={4} autoPlay={false} />
        </GuestProject>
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
    <Specimen section="Patterns" title="Tool toolbar" note="The tool name and playback control.">
      <div className="kit-mini">
        <ToolWindow scene="search" autoPlay={false} />
      </div>
    </Specimen>
  ),
};
