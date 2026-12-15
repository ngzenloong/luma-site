import { overviewHref } from './links';
import { addons } from 'storybook/manager-api';
import { create } from 'storybook/theming/create';
import { pixels } from '../src/ui/foundations/css-values';

const style = getComputedStyle(document.documentElement);
const ink = style.getPropertyValue('--ink').trim();
const blue = style.getPropertyValue('--blue').trim();
const paper = style.getPropertyValue('--paper').trim();
const panel = style.getPropertyValue('--panel').trim();
const border = style.getPropertyValue('--ui-border').trim();
const muted = style.getPropertyValue('--muted').trim();
const radius = pixels(style.getPropertyValue('--frame-radius'));

addons.setConfig({
  sidebar: { showRoots: true, collapsedRoots: [] },
  layoutCustomisations: {
    showPanel: ({ storyId }, visible) =>
      storyId === 'overview--overview' ||
      storyId?.startsWith('foundations-responsive-scale--') ||
      storyId?.startsWith('foundations-motion--') ||
      storyId?.startsWith('foundations--') ||
      storyId?.startsWith('foundations-brand--') ||
      storyId?.startsWith('skills--') ||
      storyId?.startsWith('brand-surfaces--') ||
      storyId?.startsWith('governance-') ||
      storyId === 'content--editor' ||
      storyId === 'site--tour'
        ? false
        : visible,
  },
  theme: create({
    base: 'dark',
    brandTitle: 'luma design system',
    brandImage: './brand/luma-white.svg',
    brandUrl: overviewHref,
    brandTarget: '_self',
    colorPrimary: ink,
    colorSecondary: blue,
    appBg: paper,
    appContentBg: panel,
    appPreviewBg: paper,
    appBorderColor: border,
    appBorderRadius: radius,
    textColor: ink,
    barBg: panel,
    barTextColor: muted,
    barSelectedColor: blue,
    inputBorderRadius: radius,
    inputBorder: border,
  }),
});
