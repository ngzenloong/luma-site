import { timeline } from '../../demo/rhythm.ts';
import { durations, script, type Beat } from '../../demo/gallery.ts';
import type { SceneKey } from '../../demo/chapters.ts';
export const cues = {
  search: [0, 0.9, 1.85, 2.8, 4, 5],
  history: [0, 0.7, 1.4, 2.1, 2.8, 3.5, 4.2, 5.2],
  mobile: [0, 1.25, 2.25, 3.5, 4.5, 5.8],
  desktop: durations('desktop'),
  plan: durations('plan'),
  cloud: durations('cloud'),
  tools: durations('tools'),
  team: durations('team'),
} as const satisfies Record<SceneKey, readonly number[]>;

export function storyFor(name: SceneKey) {
  return name === 'search' || name === 'history' || name === 'mobile' ? undefined : script[name];
}

export function stepAt(times: readonly number[], time: number) {
  for (let i = times.length - 1; i > 0; i--) {
    if (time >= times[i]) return i;
  }
  return 0;
}

export function activityAt(beat: Beat | undefined, seconds: number) {
  if (!beat) return '';
  for (const cue of beat.activity) if (seconds < cue.until) return cue.label;
  return '';
}

function previewAt(beat: Beat | undefined, seconds: number, cycle: number) {
  const ms = seconds * 1000;
  if (beat?.id === 'F05' && ms < timeline.compareMs) return 'before';
  const { startMs, endMs } = timeline.showcaseNext;
  if (beat?.id === 'B06' && cycle === 0 && ms >= startMs && ms < endMs) return 'next';
}

type Tick = {
  id: string;
  step: number;
  cycle: number;
  activity: string;
  preview: ReturnType<typeof previewAt>;
};

export function playbackTick(
  name: SceneKey,
  id: string,
  elapsed: number,
  cycle: number,
  previous?: Tick,
): Tick {
  const times = cues[name];
  const step = stepAt(times, elapsed);
  const within = elapsed - times[step];
  const beat = storyFor(name)?.[step];
  const activity = activityAt(beat, within);
  const preview = previewAt(beat, within, cycle);
  if (
    previous?.id === id &&
    previous.step === step &&
    previous.activity === activity &&
    previous.preview === preview &&
    previous.cycle === cycle
  )
    return previous;
  return { id, step, activity, preview, cycle };
}

export function playbackPosition(times: readonly number[], step: number) {
  return times[Math.min(times.length - 1, Math.max(0, Math.round(step)))];
}
