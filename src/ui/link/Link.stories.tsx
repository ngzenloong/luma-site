import type { Meta, StoryObj } from '@storybook/react-vite';
import { useArgs, useEffect } from 'storybook/preview-api';
import { fn } from 'storybook/test';
import { linkedInUrl } from '../../app/site';
import { storyHref, skillArchive } from '../../../.storybook/links';
import { Specimen } from '../../../.storybook/Specimen';
import { Link } from './Link';

const profileIcon = 'linkedin';

const meta = {
  title: 'Components/Link',
  component: Link,
  args: { onPress: fn() },
  argTypes: {
    label: { control: 'text', description: 'Visible text and accessible name.' },
    href: { control: 'text', description: 'Destination URL or file path.' },
    variant: {
      control: 'inline-radio',
      options: ['text', 'primary', 'secondary', 'icon'],
      description: 'Change the appearance without changing the destination.',
    },
    size: {
      control: 'inline-radio',
      options: ['sm', 'md', 'lg'],
      if: { arg: 'size', exists: true },
    },
    align: {
      control: 'inline-radio',
      options: ['start', 'center', 'end'],
      if: { arg: 'align', exists: true },
      description: 'Align the glyph to a content edge while keeping the full hit area.',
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
        title={
          { external: 'External link', internal: 'Internal link', download: 'Download link' }[
            args.kind
          ]
        }
        note={
          args.kind === 'external'
            ? 'Choose text, primary, secondary or icon. The footer uses the LinkedIn mark with the same accessible name and destination as the text link.'
            : args.kind === 'internal'
              ? 'This link opens another story in the same tab. Pair the up arrow with a destination at the top of the page.'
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
  parameters: { controls: { include: ['label', 'href', 'variant', 'size', 'align'] } },
  decorators: [
    function ExternalVariants(Story, { args }) {
      const [, update] = useArgs();
      const button = args.variant === 'primary' || args.variant === 'secondary';
      const size = button ? (args.size ?? 'md') : undefined;
      const isIcon = args.variant === 'icon';
      const icon = isIcon ? profileIcon : undefined;
      const align = icon ? (args.align ?? 'center') : undefined;
      // Conditional controls hide inputs but Code still reads their stored values.
      useEffect(() => {
        if (args.size !== size || args.icon !== icon || args.align !== align)
          update({ size, icon, align });
      }, [args.size, args.icon, args.align, size, icon, align, update]);
      return isIcon ? Story({ args: { ...args, icon: profileIcon } }) : Story();
    },
  ],
  args: { kind: 'external', variant: 'text', label: 'Zhenlong on LinkedIn', href: linkedInUrl },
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
