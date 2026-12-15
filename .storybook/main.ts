import { readFileSync } from 'node:fs';
import type { StorybookConfig } from '@storybook/react-vite';
import { literalToken } from '../src/ui/foundations/css-values';

const config = {
  framework: '@storybook/react-vite',
  stories: ['../src/**/*.stories.tsx'],
  staticDirs: [
    '../public',
    { from: './resources', to: '/skills' },
    { from: './photographs', to: '/photographs' },
  ],
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y'],
  managerHead: (head) => {
    const palette = readFileSync(
      new URL('../src/ui/foundations/palette.css', import.meta.url),
      'utf8',
    );
    const shape = readFileSync(new URL('../src/ui/foundations/shape.css', import.meta.url), 'utf8');
    const declarations = (
      ['--ink', '--blue', '--paper', '--panel', '--ui-border', '--muted'] as const
    )
      .map((name) => name + ':' + literalToken(palette, name) + ';')
      .join('');
    const radius = literalToken(shape, '--radius-square');
    return head + '<style>:root{' + declarations + '--frame-radius:' + radius + ';}</style>';
  },
  storySorts: [
    {
      order: [
        'Overview',
        'Brand',
        [
          'Identity',
          'Agent signatures',
          'Studies in light and space',
          'Experience design',
          'Reading rhythm',
        ],
        'Foundations',
        [
          'Foundation guide',
          'Grid',
          'Color',
          'Typography',
          'Space and shape',
          'Responsive scale',
          'Motion',
          ['Easing curves', 'Opening and chapters', 'Motion tokens', 'Headline reveal'],
        ],
        'Components',
        [
          'Button',
          ['Primary', 'Secondary', 'Ghost', 'Service', 'Text'],
          'Link',
          ['External', 'Internal', 'Download'],
          'Choice',
          ['Text', 'With preview'],
          'Slider',
          'Text field',
          ['Single line', 'Multiline', 'Invalid'],
          'View switcher',
          ['Tabs', 'Compact Tabs', 'Navigation', 'Compact Navigation', 'Segmented', 'Filter'],
          'Bot',
          'Status',
          ['Running', 'Passed', 'Needs attention', 'Fallback', 'Unavailable', 'Baseline'],
        ],
        'Patterns',
        [
          'Input flows',
          ['Message', 'Terminal', 'File search', 'Plan answers'],
          'Toolbar',
          'Developer tools',
        ],
        'Experiences',
        ['Landing page', 'Workbench', 'Landing copy'],
        'Skills',
        ['Spatial composition', 'Luma light forms'],
        'Governance',
        [
          'How changes ship',
          'CI and merge checks',
          'Spacing rules',
          'Copy validation',
          'Chat verification',
        ],
      ],
    },
  ],
  typescript: { reactDocgen: false },
} satisfies StorybookConfig;

export default config;
