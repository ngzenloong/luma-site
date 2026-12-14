import { motionDriver, mountSurface, type Surface } from './light-surface.ts';
import { formFor } from './light-forms.ts';
import type { Gallery } from '../../demo/plan.ts';
export type Trace = {
  before: number[];
  after: number[];
  idle: number;
  wake: boolean;
  pass: boolean;
  engine: Surface['engine'];
};
export function sampleDraws(plan: Gallery, complete: (trace: Trace | null) => void) {
  let surface: Surface;
  const fail = () => complete(null);
  try {
    surface = mountSurface(
      document.createElement('div'),
      formFor(plan.art).agent,
      plan.engine,
      128,
      fail,
    );
  } catch {
    fail();
    return;
  }
  const before: number[] = [],
    after: number[] = [];
  const baseline = motionDriver(surface, true);
  const revision = motionDriver(surface);
  let time = 0,
    previous = 0,
    rest = 0,
    atRest = 0,
    frame = 0;
  function run(now: number) {
    try {
      measure(now);
    } catch {
      fail();
    }
  }
  function measure(now: number) {
    const dt = previous ? Math.min(100, Math.max(1, now - previous)) : 0;
    time += dt;
    previous = now;
    const slot = Math.floor(time / 125);
    while (before.length <= slot) {
      before.push(0);
      after.push(0);
    }
    const pressed = time < 310;
    for (const driver of [baseline, revision]) {
      driver.input(pressed ? 0.78 : 0, pressed ? -0.42 : 0);
      const count = driver.draws;
      driver.tick(dt, plan);
      (driver === baseline ? before : after)[slot] += driver.draws - count;
    }
    if (!rest && !pressed && !revision.moving) {
      rest = time;
      atRest = revision.draws;
    }
    if (rest && time - rest >= 1000) {
      const idle = revision.draws - atRest;
      const last = revision.draws;
      revision.input(0.6, 0.12);
      revision.tick(16, plan);
      const wake = revision.draws === last + 1;
      complete({
        before,
        after,
        idle,
        wake,
        pass: atRest > 0 && idle === 0 && wake && baseline.draws > atRest,
        engine: surface.engine,
      });
      return;
    }
    frame = requestAnimationFrame(run);
  }
  frame = requestAnimationFrame(run);
  return () => {
    cancelAnimationFrame(frame);
    surface.dispose();
  };
}
