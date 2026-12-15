import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { sources, storyHref, skillArchive } from '../../../.storybook/links';
import { Specimen } from '../../../.storybook/Specimen';
import { Link } from './Link';

const meta = {
  title: 'Components/Link',
  component: Link,
  args: { onPress: fn() },
  argTypes: {
    label: { control: 'text', description: 'Visible text and accessible name.' },
    href: { control: 'text', description: 'Destination URL or file path.' },
    kind: { control: 'inline-radio', options: ['external', 'internal', 'download'] },
    icon: {
      control: 'select',
      options: ['none', 'linkedin'],
      mapping: { none: undefined },
      if: { arg: 'kind', eq: 'external' },
      description:
        'For an icon-only link, the label becomes its accessible name. Choose text as the variant.',
    },
    align: {
      control: 'inline-radio',
      options: ['start', 'center', 'end'],
      if: { arg: 'icon', eq: 'linkedin' },
      description: 'Align the glyph to a content edge while keeping the full hit area.',
    },
    variant: {
      control: 'select',
      options: ['text', 'primary', 'secondary'],
      mapping: { text: undefined },
      if: { arg: 'kind', eq: 'external' },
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
      if: { arg: 'kind', eq: 'internal' },
      description: 'Use forward for another view and up to return to the top of the page.',
    },
  },
  parameters: {
    controls: {
      include: ['kind', 'label', 'href', 'direction', 'variant', 'size', 'icon', 'align'],
    },
  },
  decorators: [
    (Story, { args }) => (
      <Specimen
        section="Components"
        title="Link"
        note={
          args.kind === 'external'
            ? 'External links open in a new tab. The landing page pairs two in the closing section.'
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
  args: { kind: 'external', label: 'Dividing the Light', href: sources.skyspace },
};
export const Internal: Story = {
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
