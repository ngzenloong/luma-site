import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { linkedInUrl } from '../../app/site';
import { storyHref, skillArchive } from '../../../.storybook/links';
import { Specimen } from '../../../.storybook/Specimen';
import { Link } from './Link';

const meta = {
  title: 'Components/Link',
  component: Link,
  args: { onPress: fn() },
  argTypes: {
    label: { control: 'text', description: 'Visible text and accessible name.' },
    href: { control: 'text', description: 'Destination URL or file path.' },
    icon: {
      control: 'inline-radio',
      options: ['linkedin'],
      if: { arg: 'variant', truthy: false },
      description: 'For an icon-only link, the label becomes its accessible name.',
    },
    align: {
      control: 'inline-radio',
      options: ['start', 'center', 'end'],
      if: { arg: 'icon', eq: 'linkedin' },
      description: 'Align the glyph to a content edge while keeping the full hit area.',
    },
    variant: {
      control: 'inline-radio',
      options: ['primary', 'secondary'],
      if: { arg: 'icon', truthy: false },
      description:
        'Use text for references. Primary and secondary links share the button styles for calls to action.',
    },
    size: {
      control: 'inline-radio',
      options: ['sm', 'md', 'lg'],
      if: { arg: 'variant', truthy: true },
    },
    direction: {
      control: 'inline-radio',
      options: ['forward', 'up'],
      description: 'Use forward for another view and up to return to the top of the page.',
    },
  },
  parameters: { controls: { include: ['label', 'href'] } },
  decorators: [
    (Story, { args }) => (
      <Specimen
        section="Components"
        title="Link"
        note={
          args.kind === 'external'
            ? 'References are underlined. Choose a button style or an icon in Controls. Reset to return to plain text.'
            : args.kind === 'internal'
              ? 'The arrow points right for onward navigation and up for a return to the top. The href sets the destination.'
              : 'A download saves an existing file. Use a button when the file has to be generated first.'
        }
      >
        <div className="kit-example">
          <Story />
        </div>
      </Specimen>
    ),
  ],
} satisfies Meta<typeof Link>;
export default meta;
type Story = StoryObj<typeof Link>;

export const External: Story = {
  parameters: { controls: { include: ['label', 'href', 'variant', 'size', 'icon', 'align'] } },
  args: { kind: 'external', label: 'Zhenlong on LinkedIn', href: linkedInUrl },
};
export const Internal: Story = {
  parameters: { controls: { include: ['label', 'href', 'direction'] } },
  args: {
    kind: 'internal',
    direction: 'forward',
    href: storyHref('foundations-brand--identity'),
    target: '_top',
    label: 'Explore Brand',
  },
};
export const Download: Story = {
  args: {
    kind: 'download',
    label: 'Download spatial-composition.zip',
    href: skillArchive('spatial-composition'),
  },
};
