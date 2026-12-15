import { createContext, useCallback, useContext, useLayoutEffect, useRef, useState } from 'react';
import { Navigation, useOptionalProject } from '../Project';
import { playbackTiming, playbackPosition, playbackTick, type PlaybackKey } from './journey';
import { timeline } from '../../demo/rhythm';
export type Playback = ReturnType<typeof useJourney>;
export const TourSuspended = createContext(false);
export type TourProps = {
  autoPlay?: boolean;
  initialStep?: number;
  scope?: 'tour' | 'web' | 'github';
};

export function useJourney(
  name: PlaybackKey,
  { autoPlay = true, initialStep = 0, scope = 'tour' }: TourProps = {},
) {
  const clockId = scope + '/' + name;
  const root = useRef<HTMLDivElement>(null);
  const playhead = useRef<HTMLSpanElement>(null);
  const project = useOptionalProject();
  const suspended = useContext(TourSuspended);
  const { covered } = useContext(Navigation);
  const positions = autoPlay ? project?.positions : undefined;
  const { times, duration, shared: sharedClock } = playbackTiming(name);
  const last = times.length - 1;
  const [visible, setVisible] = useState(false);
  const [reduced, setReduced] = useState(false);
  const automatic = autoPlay && !reduced;
  const shared = scope === 'tour' && sharedClock && automatic ? project : null;
  const [local, setLocal] = useState<{ id: string; paused: boolean }>();
  const command = local?.id === clockId ? local : undefined;
  const start = playbackPosition(times, initialStep);
  const [tick, setTick] = useState<ReturnType<typeof playbackTick>>();
  const remembered = positions?.current.get(clockId);
  const current =
    tick?.id === clockId
      ? tick
      : playbackTick(name, clockId, remembered?.elapsed ?? start, remembered?.cycle ?? 0);
  const active = visible && !covered && !suspended;
  const paused = shared?.held ?? command?.paused ?? !automatic;
  const playing = active && !paused;
  const still = !automatic && !command;
  // A call has no final deliverable. Freeze the current speaker and their caption together.
  const staticView = still && autoPlay && name !== 'call';
  const step = staticView ? last : current.step;
  // A pause during the final beat must resume there. Only a static ending starts over.
  const replay = still && step === last;
  const activity = still ? '' : current.activity;
  const preview = still || reduced ? undefined : current.preview;
  const epoch = current.cycle;
  const clock = useRef({ elapsed: 0, cycle: 0 });
  useLayoutEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const el = root.current!;
    let shown = false;
    const sync = () => setVisible(shown && !document.hidden);
    const preference = () => {
      setReduced(media.matches);
      setLocal((previous) => (previous?.paused ? previous : undefined));
    };
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.at(-1)!;
        shown = entry.isIntersecting && entry.intersectionRatio >= 0.1;
        sync();
      },
      { threshold: [0, 0.1] },
    );
    observer.observe(el);
    preference();
    media.addEventListener('change', preference);
    document.addEventListener('visibilitychange', sync);
    return () => {
      observer.disconnect();
      media.removeEventListener('change', preference);
      document.removeEventListener('visibilitychange', sync);
    };
  }, []);
  useLayoutEffect(() => {
    const state = positions?.current.get(clockId) ?? {
      elapsed: start,
      cycle: 0,
    };
    positions?.current.set(clockId, state);
    clock.current = state;
    playhead.current?.style.setProperty('--played', String(state.elapsed / duration));
  }, [clockId, start, positions, duration]);
  useLayoutEffect(() => {
    if (!playing) return;
    let frame = 0;
    let prev = performance.now();
    let previous = playbackTick(name, clockId, clock.current.elapsed, clock.current.cycle);
    const advance = (now: number) => {
      const state = clock.current;
      state.elapsed += Math.min(timeline.frameLimitMs, Math.max(0, now - prev)) / 1000;
      prev = now;
      if (state.elapsed >= duration) {
        state.elapsed = 0;
        state.cycle++;
      }
      const next = playbackTick(name, clockId, state.elapsed, state.cycle, previous);
      if (next !== previous) {
        previous = next;
        setTick(next);
      }
      playhead.current?.style.setProperty('--played', String(state.elapsed / duration));
      frame = requestAnimationFrame(advance);
    };
    frame = requestAnimationFrame(advance);
    return () => cancelAnimationFrame(frame);
  }, [name, clockId, duration, playing]);
  const seek = useCallback(
    (index: number) => {
      const state = clock.current;
      state.elapsed = playbackPosition(times, index);
      playhead.current?.style.setProperty('--played', String(state.elapsed / duration));
      setTick(playbackTick(name, clockId, state.elapsed, state.cycle));
    },
    [name, times, clockId, duration, setTick],
  );
  function toggle() {
    if (shared) shared.setHeld(playing);
    else setLocal({ id: clockId, paused: playing });
    if (playing) return;
    if (replay) seek(0);
  }
  return {
    root,
    playhead,
    name,
    step,
    epoch,
    playing,
    activity,
    preview,
    finished: step === last && !activity,
    replay,
    reduced,
    seek,
    toggle,
    active,
  };
}
