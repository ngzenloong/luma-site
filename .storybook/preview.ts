import type { Preview } from '@storybook/react-vite';
import '../src/ui/foundations/globals.css';
import './specimens.css';
import { addons } from 'storybook/preview-api';
import { STORY_MISSING } from 'storybook/internal/core-events';
import { reloadIfUpdated } from '../src/app/recover-import';

// Only recover a selected story. A speculative preload on hover must not discard edits.
if (import.meta.env.PROD) {
  addons.getChannel().on(STORY_MISSING, () => {
    const owner = window.frameElement?.id === 'storybook-preview-iframe' ? window.parent : window;
    void reloadIfUpdated(owner);
  });
}

const preview = {
  parameters: {
    layout: 'fullscreen',
  },
} satisfies Preview;

export default preview;
