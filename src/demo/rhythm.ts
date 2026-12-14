import { chapters } from './chapters.ts';

export const timeline = {
  ease: 'power3.out',
  scroll: { smoothing: 0.65, resizeSmoothing: 0.001, navigation: 1.05, resizePauseMs: 240 },
  chapter: { delay: 0.04, reveal: 0.46, spread: 0.26, settle: 0.81 },
  group: { enter: 0.64, exit: 0.35, step: 0.11, maxSpread: 0.8, exitSpread: 0.15 },
  copy: { titleMs: 870, morphMs: 760, tickMs: 72, morphTickMs: 62, startMs: 220 },
  reelMs: 1900,
  noticeMs: 1800,
  workspaceInspectMs: 3000,
  replyMs: 720,
  openingTimeoutMs: 5000,
  artworkFadeMs: 270,
  compareMs: 2400,
  showcaseNext: { startMs: 400, endMs: 2100 },
  frameLimitMs: 250,
  railIdleMs: 680,
  guideStepMs: 360,
} as const;

export const rhythm = {
  build: { travel: 680, heading: 320 },
  plan: { travel: 1540, heading: 440 },
  cloud: { travel: 1660, heading: 480 },
  tools: { travel: 1520, heading: 560 },
  team: { travel: 1780, heading: 620 },
  return: { travel: 1230, heading: 360 },
} as const;

export type Arrival = keyof typeof rhythm;
export type ChapterVisit = { index: number; from: number };

export function arrivalFor({ index, from }: ChapterVisit, visited: ReadonlySet<number>): Arrival {
  if (index === 0 && from === -1) return 'build';
  if (index < 0 || index < from || visited.has(index)) return 'return';
  const key = chapters[index].key;
  return key === 'desktop' ? 'build' : key;
}

export function power3Out(t: number) {
  return 1 - (1 - Math.max(0, Math.min(1, t))) ** 4;
}
