import { readFileSync } from 'node:fs';
import type { StorybookConfig } from '@storybook/react-vite';
import { literalToken } from '../src/ui/foundations/css-values.ts';
import { systemUrl, shareImage, shareAlt } from '../src/app/site.ts';
import { vercelTelemetryScript } from '../src/app/vercel-telemetry.ts';

const title = 'luma. Design system';
const description =
  'Explore how luma uses light to express attention, from the first impression on the website to the smallest gesture in the workspace.';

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
    const telemetry = vercelTelemetryScript();
    return (
      head +
      `
      <link rel="icon" href="./brand/luma-micro.svg" />
      <link rel="canonical" href="${systemUrl}" />
      <meta name="description" content="${description}" />
      <meta property="og:type" content="website" />
      <meta property="og:title" content="${title}" />
      <meta property="og:description" content="${description}" />
      <meta property="og:url" content="${systemUrl}" />
      <meta property="og:image" content="${shareImage}" />
      <meta property="og:image:alt" content="${shareAlt}" />
      <meta name="twitter:card" content="summary_large_image" />
      <style>:root{${declarations}--frame-radius:${radius};}</style>
      ${telemetry ? `<script>${telemetry}</script>` : ''}`
    );
  },
  storySorts: [
    {
      order: [
        'Overview',
        'Brand',
        [
          'Identity',
          'Drawing with light',
          'Studies in light and space',
          'Experience design',
          'Reading rhythm',
          'Across surfaces',
        ],
        'Experiences',
        ['Landing page', 'Workbench'],
        'Agent workflow',
        ['Skills', ['Spatial composition', 'Luma light forms'], 'Copy editor'],
        'Governance',
        [
          'How changes ship',
          'Component governance',
          'CI and merge checks',
          'Site quality',
          'Spacing rules',
          'Copy validation',
          'Chat verification',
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
      ],
    },
  ],
  typescript: { reactDocgen: false },
} satisfies StorybookConfig;

export default { ...config, title };
