import type { FileId } from './gallery-files.ts';
import type { ChapterKey } from './chapters.ts';
import type copy from '../content/landing.json';
import { hints, keys, type Decision, type Gallery } from './plan.ts';
type Dialogue = typeof copy.dialogue;

export const branch = 'feat/living-light';
export const agents = [
  {
    id: 'engineering',
    name: 'Engineering',
    focus: 'Gallery code',
    file: 'gallery',
    job: 'Build the gallery and fix idle draws.',
  },
  {
    id: 'design',
    name: 'Design',
    focus: 'Light forms',
    file: 'motion',
    job: 'Shape the gesture and its release.',
  },
  {
    id: 'content',
    name: 'Content',
    focus: 'UI copy',
    file: 'labels',
    job: 'Write the pointer and touch hints.',
  },
  {
    id: 'security',
    name: 'Security',
    focus: 'Input privacy',
    file: 'renderer',
    job: 'Keep pointer data on this device.',
  },
  {
    id: 'qa',
    name: 'QA',
    focus: 'Render tests',
    file: 'tests',
    job: 'Test rest, motion and wake.',
  },
] as const;
export type AgentId = (typeof agents)[number]['id'];

export type Panel = 'Preview' | 'Code' | 'Tests' | 'Terminal' | 'PR';
type ActivityCue = { label: string; until: number };

export type Beat = {
  id: keyof Dialogue;
  by: AgentId | 'brief' | 'example';
  panel: Panel;
  file?: FileId;
  attach?: boolean;
  question?: Decision;
  milestone?: 'release' | 'fix' | 'preview';
  activity: readonly ActivityCue[];
  seconds: number;
};
function shot(
  id: Beat['id'],
  by: Beat['by'],
  panel: Panel,
  work: string | readonly ActivityCue[],
  seconds: number,
  details?: Pick<Beat, 'file' | 'attach' | 'question' | 'milestone'>,
): Beat {
  let activity: readonly ActivityCue[] = [];
  if (typeof work !== 'string') activity = work;
  else if (work) activity = [{ label: work, until: Math.min(1.35, seconds * 0.4) }];
  return { id, by, panel, activity, seconds, ...details };
}
export const script: Record<ChapterKey, Beat[]> = {
  desktop: [
    shot('C01', 'brief', 'Preview', '', 1.5),
    shot(
      'C02',
      'engineering',
      'Terminal',
      [
        { label: 'Thinking', until: 0.9 },
        { label: 'Reading brief.md', until: 2.1 },
      ],
      4.5,
    ),
    shot('C03', 'design', 'Preview', 'Exploring light forms', 3),
    shot('C04', 'content', 'Preview', 'Writing hints', 3),
    shot('C05', 'engineering', 'Terminal', 'Preparing the workspace', 4),
  ],
  plan: [
    shot('P01', 'engineering', 'Code', 'Planning', 2, { file: 'plan' }),
    shot('P02', 'design', 'Code', 'Choosing the opening', 5, { file: 'plan', question: 'art' }),
    shot('P03', 'design', 'Code', 'Mapping gestures', 5, { file: 'plan', question: 'motion' }),
    shot('P04', 'engineering', 'Code', 'Choosing a renderer', 5, {
      file: 'plan',
      question: 'engine',
    }),
    shot('P05', 'engineering', 'Code', 'Updating PLAN.md', 4, { file: 'plan', attach: true }),
  ],
  cloud: [
    shot('B01', 'engineering', 'Code', 'Reading PLAN.md', 3, { file: 'plan', attach: true }),
    shot('B02', 'engineering', 'Code', 'Editing Gallery.tsx', 3, { file: 'gallery', attach: true }),
    shot('B03', 'design', 'Code', 'Connecting input', 3, { file: 'renderer', attach: true }),
    shot('B04', 'engineering', 'Terminal', 'Building the gallery', 3),
    shot('B05', 'content', 'Preview', 'Checking the preview', 5, { milestone: 'preview' }),
    shot('B06', 'qa', 'Preview', 'Checking navigation', 4),
  ],
  tools: [
    shot('F01', 'design', 'Preview', 'Inspecting motion', 3),
    shot('F02', 'example', 'Preview', '', 3),
    shot('F03', 'design', 'Preview', 'Refining motion', 4),
    shot('F04', 'engineering', 'Code', 'Editing motion.ts', 3, {
      milestone: 'release',
      file: 'motion',
      attach: true,
    }),
    shot('F05', 'design', 'Preview', 'Comparing gestures', 6),
  ],
  team: [
    shot('R01', 'qa', 'Tests', 'Reproducing idle draws', 4),
    shot('R02', 'engineering', 'Code', 'Debugging', 4, { file: 'motion', attach: true }),
    shot('R03', 'design', 'Code', 'Reviewing the release', 4, { file: 'motion' }),
    shot('R04', 'security', 'Code', 'Reviewing data use', 4, { file: 'tests', attach: true }),
    shot('R05', 'engineering', 'Terminal', 'Running checks', 4, { milestone: 'fix' }),
    shot('R06', 'qa', 'Tests', 'Verifying the fix', 4),
    shot('R07', 'engineering', 'PR', 'Preparing the pull request', 4),
  ],
};
export function progressAt(scene: ChapterKey, step: number, cycle: number) {
  const rows = script[scene];
  const seen = cycle ? rows : rows.slice(0, step + 1);
  return {
    released: scene === 'team' || seen.some((row) => row.milestone === 'release'),
    fixed: seen.some((row) => row.milestone === 'fix'),
    ready: scene === 'tools' || scene === 'team' || seen.some((row) => row.milestone === 'preview'),
    answered:
      scene === 'plan' && !cycle
        ? rows.slice(0, step).filter((row) => row.question).length
        : keys.length,
  };
}

export function durations(scene: ChapterKey) {
  let elapsed = 0;
  return script[scene].map(({ seconds }) => {
    const start = elapsed;
    elapsed += seconds;
    return start;
  });
}
export function lineFor(b: Beat, lines: Dialogue, p: Gallery) {
  const text = lines[b.id];
  if (b.id === 'P03' || b.id === 'B01') return text.replaceAll('{art}', p.art);
  if (b.id === 'B04') return text.replaceAll('{engine}', p.engine);
  if (b.id === 'B05') return text.replaceAll('{hint}', hints[p.motion]);
  if (b.id === 'F02')
    return p.edit === 'Less'
      ? {
          Follow: 'Can it stay closer to the center?',
          Pulse: 'Can the pulse expand a little less?',
          Refract: 'Bring the colors closer together.',
        }[p.motion]
      : {
          Follow: text,
          Refract: 'Let the colors merge more slowly.',
          Pulse: 'Let the glow shrink more slowly.',
        }[p.motion];
  if (p.edit === 'Less' && b.id === 'F03') return 'I’ll dial it back and keep the timing.';
  if (p.edit === 'Less' && b.id === 'F04')
    return 'I’ve reduced the range. Try the same gesture again.';
  return text;
}
export const modes = ['Agent', 'Plan', 'Ask', 'Debug'] as const;
export const profiles = ['Auto', 'Fast', 'Deep'] as const;
export type Mode = (typeof modes)[number];
export type Profile = (typeof profiles)[number];
export function receipt(text: string, target: string, mode: Mode, profile: Profile, plan: Gallery) {
  const note = target
    ? 'I see your note on ' + target + '.'
    : /\b(audio|sound)\b/i.test(text)
      ? 'I see your note about sound.'
      : 'I’ve got your note.';
  const reason = {
    Agent: target
      ? 'Pick a motion preset in Refine, then replay the gesture.'
      : 'Our opening piece is ' + plan.art + '. You can change it in Plan.',
    Plan: 'You can change the three choices in PLAN.md.',
    Ask: 'The gallery uses ' + plan.engine + ' for ' + plan.motion + '.',
    Debug: 'Open Tests to see idle draws and wake on input.',
  }[mode];
  return (
    note +
    (profile === 'Fast' ? '' : ' ' + reason) +
    (profile === 'Deep' ? ' You can compare the plan with the changes in Code.' : '')
  );
}
