import type { Meta, StoryObj } from '@storybook/react-vite';
import { useArgs } from 'storybook/preview-api';
import { fn } from 'storybook/test';
import { Specimen } from '../../../.storybook/Specimen';
import { chapters } from '../../demo/chapters';
import { ViewSwitcher } from './ViewSwitcher';

const meta = {
  title: 'Components/View switcher',
  component: ViewSwitcher<string>,
  args: { onSelect: fn() },
  parameters: { controls: { include: ['label', 'items', 'selected', 'isDisabled'] } },
  argTypes: {
    label: { control: 'text' },
    items: { control: 'object' },
    selected: { control: 'text' },
    isDisabled: { control: 'boolean' },
  },
  decorators: [
    function ControlledExample(Story, { args, name, parameters }) {
      const [, update] = useArgs();
      const onSelect = (selected: string, index: number) => {
        args.onSelect(selected, index);
        update({ selected });
      };
      return (
        <Specimen
          section="Components"
          title={name}
          note={parameters.note}
          related={parameters.related}
        >
          {Story({ args: { ...args, onSelect } })}
        </Specimen>
      );
    },
  ],
} satisfies Meta<typeof ViewSwitcher<string>>;
export default meta;

type Story = StoryObj<typeof ViewSwitcher<string>>;
export const Selection: Story = {
  parameters: {
    note: 'Tabs switch the contents of one panel. A line above the active label marks the open view.',
    related: ['Switch between code and preview', 'product-workbench--files'],
  },
  name: 'Tabs',
  args: {
    variant: 'tabs',
    label: 'Output views',
    items: ['Preview', 'Code', 'Tests', 'Terminal', 'PR'],
    selected: 'Preview',
  },
};
export const CompactTabs: Story = {
  parameters: {
    note: 'Before and After share one preview. The shorter tab row leaves more space for the gesture you’re comparing.',
    related: ['Replay the change', 'product-workbench--selection'],
  },
  args: {
    variant: 'tabs',
    density: 'compact',
    label: 'Compare versions',
    items: ['Before', 'After'],
    selected: 'After',
  },
};
export const Navigation: Story = {
  parameters: {
    note: 'These labels move between stages of the same project. The active chapter stays bright as the work changes.',
    related: ['Open the workspace dialog', 'components-toolbar--dialog'],
  },
  args: {
    variant: 'navigation',
    label: 'Workspace chapters',
    items: chapters.map(({ title }) => title),
    selected: chapters[0].title,
  },
};
export const CompactNavigation: Story = {
  parameters: {
    note: 'A narrow workspace fits one pane at a time. Chat and Output switch panes without changing chapters.',
    related: ['Try it in the workbench', 'product-workbench--preview'],
  },
  args: {
    variant: 'navigation',
    density: 'compact',
    label: 'Workspace pane',
    items: ['Chat', 'Output'],
    selected: 'Chat',
  },
};
export const Segmented: Story = {
  parameters: {
    note: 'Two views of the same work queue. Dashboard shows all tasks and Agent follows one run.',
    related: ['Explore the task queue', 'product-tools--mobile'],
  },
  args: {
    variant: 'segmented',
    label: 'Mobile views',
    items: ['Agent', 'Dashboard'],
    selected: 'Agent',
  },
};
export const Filter: Story = {
  parameters: {
    note: 'Use a filter when the view stays put and only the example changes. The options wrap on narrow screens.',
    related: ['Switch viewport presets', 'foundations--grid'],
  },
  args: {
    variant: 'filter',
    label: 'Example viewport',
    items: ['Desktop', 'Ultrawide', 'Tablet', 'Phone'],
    selected: 'Desktop',
  },
};
