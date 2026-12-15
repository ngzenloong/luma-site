import type { Meta, StoryObj } from '@storybook/react-vite';
import { Identity as IdentityPage, Signatures, References, Experience } from './BrandEssay';
import { ReadingRhythm } from './ReadingRhythm';

const meta = {
  // Keep existing links while giving Brand its own sidebar section.
  id: 'foundations-brand',
  title: 'Brand',
  parameters: { controls: { disable: true } },
} satisfies Meta;
export default meta;
export const Identity: StoryObj<typeof meta> = { render: () => <IdentityPage /> };
export const AgentSignatures: StoryObj<typeof meta> = {
  name: 'Drawing with light',
  render: () => <Signatures />,
};
export const Studies: StoryObj<typeof meta> = {
  name: 'Studies in light and space',
  render: () => <References />,
};
export const ExperienceDesign: StoryObj<typeof meta> = {
  name: 'Experience design',
  render: () => <Experience />,
};

export const Rhythm: StoryObj<typeof meta> = {
  name: 'Reading rhythm',
  render: () => <ReadingRhythm />,
};
