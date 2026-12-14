import { overviewHref } from '../../.storybook/links';
import type { Meta, StoryObj } from '@storybook/react-vite';
import original from '../content/landing.json';
import { Landing } from './Landing';

const meta = {
  id: 'site',
  title: 'Experiences/Landing page',
  parameters: { controls: { disable: true } },
} satisfies Meta;
export default meta;

export const Tour: StoryObj<typeof meta> = {
  name: 'Interactive tour',
  render: () => <Landing copy={original} systemHref={overviewHref} />,
};
