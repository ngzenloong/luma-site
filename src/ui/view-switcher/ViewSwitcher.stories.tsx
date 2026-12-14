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
    (Story, { name }) => (
      <Specimen section="Components" title={name} note="Select one view at a time.">
        <Story />
      </Specimen>
    ),
  ],
  render: function Render(args) {
    const [, update] = useArgs();
    return (
      <ViewSwitcher
        {...args}
        onSelect={(selected, index) => {
          args.onSelect(selected, index);
          update({ selected });
        }}
      />
    );
  },
} satisfies Meta<typeof ViewSwitcher<string>>;
export default meta;

type Story = StoryObj<typeof ViewSwitcher<string>>;
export const Selection: Story = {
  name: 'Tabs',
  args: {
    variant: 'tabs',
    label: 'Output views',
    items: ['Preview', 'Code', 'Tests', 'Terminal', 'PR'],
    selected: 'Preview',
  },
};
export const CompactTabs: Story = {
  args: {
    variant: 'tabs',
    density: 'compact',
    label: 'Compare versions',
    items: ['Before', 'After'],
    selected: 'After',
  },
};
export const Navigation: Story = {
  args: {
    variant: 'navigation',
    label: 'Workspace chapters',
    items: chapters.map(({ title }) => title),
    selected: chapters[0].title,
  },
};
export const CompactNavigation: Story = {
  args: {
    variant: 'navigation',
    density: 'compact',
    label: 'Workspace pane',
    items: ['Chat', 'Output'],
    selected: 'Chat',
  },
};
export const Segmented: Story = {
  args: {
    variant: 'segmented',
    label: 'Mobile views',
    items: ['Agent', 'Dashboard'],
    selected: 'Agent',
  },
};
export const Filter: Story = {
  args: {
    variant: 'filter',
    label: 'Example viewport',
    items: ['Desktop', 'Ultrawide', 'Tablet', 'Phone'],
    selected: 'Desktop',
  },
};
