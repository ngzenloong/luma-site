import { timeline } from '../../demo/rhythm.ts';
import { script, type Beat } from '../../demo/gallery.ts';
import type { SceneKey } from '../../demo/chapters.ts';
import { call } from '../../demo/team-call.ts';

export type PlaybackKey = SceneKey | 'call';
function startTimes(turns: readonly { seconds: number }[]) {
  let elapsed = 0;
  return turns.map(({ seconds }) => {
    const start = elapsed;
    elapsed += seconds;
    return start;
  });
}

export const cues = {
  call: startTimes(call),
  search: [0, 0.9, 1.85, 2.8, 4, 5],
  history: [0, 0.7, 1.4, 2.1, 2.8, 3.5, 4.2, 5.2],
  mobile: [0, 1.25, 2.25, 3.5, 4.5, 5.8],
  desktop: startTimes(script.desktop),
  plan: startTimes(script.plan),
  cloud: startTimes(script.cloud),
  tools: startTimes(script.tools),
  team: startTimes(script.team),
} as const satisfies Record<PlaybackKey, readonly number[]>;

// Only chapters share playback controls. Tool windows and the footer play independently.
const stories: Partial<Record<PlaybackKey, readonly Beat[]>> = script;

export function playbackTiming(name: PlaybackKey) {
  const times = cues[name];
  const story = stories[name];
  const tail = name === 'call' ? call.at(-1) : story?.at(-1);
  return {
    times,
    duration: times[times.length - 1] + (tail?.seconds ?? 4),
    shared: Boolean(story),
  };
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
  name: PlaybackKey,
  id: string,
  elapsed: number,
  cycle: number,
  previous?: Tick,
): Tick {
  const times = cues[name];
  const step = stepAt(times, elapsed);
  const within = elapsed - times[step];
  const beat = stories[name]?.[step];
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
