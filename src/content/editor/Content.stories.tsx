import type { Meta, StoryObj } from '@storybook/react-vite';
import { ContentEditor } from './ContentEditor';

const meta = {
  id: 'content',
  title: 'Experiences/Landing copy',
  component: ContentEditor,
  parameters: { layout: 'fullscreen', controls: { disable: true } },
} satisfies Meta<typeof ContentEditor>;

export default meta;
export const Editor: StoryObj<typeof meta> = {};
