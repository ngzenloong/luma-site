export const workspaceAspect = 1.5;
export const chapters = [
  {
    key: 'desktop',
    start: 0,
    link: 'demo',
    title: 'Collaborate',
    nextAction: 'Plan the gallery',
  },
  {
    key: 'plan',
    start: 0.52,
    link: 'plan',
    title: 'Plan',
    nextAction: 'Build the gallery',
  },
  {
    key: 'cloud',
    start: 1.48,
    link: 'build',
    title: 'Build',
    nextAction: 'Fine-tune the motion',
  },
  {
    key: 'tools',
    start: 2.54,
    link: 'refine',
    title: 'Refine',
    nextAction: 'Review changes',
  },
  {
    key: 'team',
    start: 3.48,
    link: 'review',
    title: 'Review',
    nextAction: null,
  },
] as const;
export type Chapter = (typeof chapters)[number];
export type ChapterKey = Chapter['key'];
export const toolKeys = ['search', 'history', 'mobile'] as const;
export type ToolKey = (typeof toolKeys)[number];
export type SceneKey = ChapterKey | ToolKey;
export const readingLength = chapters[chapters.length - 1].start + 1.19;
export const trackLength = readingLength + 0.48;
export const tourScreens = trackLength * 0.91;
export const completion = readingLength / trackLength;

export function chapterByHash(hash: string) {
  const aliases: Record<string, string> = {
    workflow: 'plan',
    cloud: 'build',
    tools: 'refine',
    team: 'review',
  };
  return chapters.findIndex((chapter) => chapter.link === (aliases[hash] ?? hash));
}
export function chapterIndex(key: ChapterKey) {
  return chapters.findIndex((chapter) => chapter.key === key);
}
