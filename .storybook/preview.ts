import type { Preview } from '@storybook/react-vite';
import '../src/ui/foundations/globals.css';
import './specimens.css';

const preview = {
  parameters: {
    layout: 'fullscreen',
  },
} satisfies Preview;

export default preview;
