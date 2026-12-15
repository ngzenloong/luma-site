import './icon.css';

const shapes = {
  linkedin:
    'M3 1.5h18A1.5 1.5 0 0 1 22.5 3v18a1.5 1.5 0 0 1-1.5 1.5H3A1.5 1.5 0 0 1 1.5 21V3A1.5 1.5 0 0 1 3 1.5ZM6.25 4.35a1.83 1.83 0 1 0 0 3.66 1.83 1.83 0 1 0 0-3.66ZM4.67 9.4v10h3.16v-10Zm5.1 0v10h3.14v-5c0-1.32.25-2.6 1.9-2.6s1.65 1.5 1.65 2.69v4.91h3.15v-5.54c0-2.71-.59-4.73-3.72-4.73-1.51 0-2.53.83-2.95 1.62h-.05V9.4Z',
  menu: 'M2 6h20M2 12h20M2 18h20',
  plan: 'M3 6l1.5 1.5L7 4.5M10 6h11M3 12l1.5 1.5 2.5-3M10 12h11M3 18h4m3 0h11',
  ask: 'M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H10l-5 3v-3a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm4.5 5a2.5 2.5 0 1 1 4 2l-1.5 1v.5m0 2.5v.1',
  debug:
    'M8 7h8l2 3v5a6 6 0 0 1-12 0v-5Zm1 0V5a3 3 0 0 1 6 0v2M6 10 3 7m15 3 3-3M3 13h3m12 0h3M6 17l-3 3m15-3 3 3M12 12v8',
  caret: 'm6 9 6 6 6-6',
  phone: 'M6 2h12v20H6ZM11 19h2',

  up: 'M12 21V4M5 11l7-7 7 7',
  close: 'M6 6l12 12M6 18 18 6',
  folder: 'M2.5 6h7l2 2h10v11h-19z',

  arrow: 'M4 12h15m-6-6 6 6-6 6',
  upRight: 'M5 19 19 5M6 5h13v13',
  back: 'M20 12H4m7-7-7 7 7 7',
  x: 'm5 5 14 14M5 19 19 5',
  check: 'm4 12 5 5L20 6',
  reset: 'M3 4v6h6M3.6 9a9 9 0 1 1 .9 8',
  issue: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Zm-8 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
  branch: 'M6 3v12m0 0a3 3 0 1 1 0 6 3 3 0 0 1 0-6Zm12-12a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm0 6q0 8-9 9',
  pause: 'M7 5h3v14H7z M15 5h3v14h-3z',
  play: 'M7 4.5v15l12-7.5Z',
  terminal: 'm4 6 6 6-6 6m9 0h7',
  file: 'M14 2H5v20h14V7Zm0 0v6h5M9 13h6m-6 4h4',
  search: 'M18 10a8 8 0 1 0-16 0 8 8 0 0 0 16 0Zm-2.3 5.7 5.5 5.5',
  pending: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
  tick: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM8.5 12l2.5 2.5L16 9',
  chevron: 'm9 5 7 7-7 7',
};

export type IconName = keyof typeof shapes;
type IconSize = 'sm' | 'caption' | 'md' | 'inline' | 'lg';
export function Icon({ name, size = 'lg' }: { name: IconName; size?: IconSize }) {
  const solid = name === 'play' || name === 'pause' || name === 'linkedin';
  return (
    <svg
      data-glyph={size}
      data-icon={name}
      aria-hidden="true"
      fill={solid ? 'currentColor' : 'none'}
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={solid ? 0 : 'var(--icon-stroke)'}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={shapes[name]} fillRule={name === 'linkedin' ? 'evenodd' : undefined} />
    </svg>
  );
}

export function IconSwap({ on, icons }: { on: boolean; icons: [IconName, IconName] }) {
  return (
    <span className="icon-swap" data-on={on} aria-hidden="true">
      <Icon name={icons[0]} />
      <Icon name={icons[1]} />
    </span>
  );
}
