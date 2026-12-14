import test from 'node:test';
import assert from 'node:assert/strict';
import { activityAt, playbackTick, cues, stepAt, playbackPosition } from './journey.ts';

for (const [scene, marks] of Object.entries(cues)) {
  test(scene + ' playback reaches each beat in order', () => {
    assert.equal(marks[0], 0);
    for (const [i, sec] of marks.entries()) {
      assert.equal(stepAt(marks, sec), i);
      if (i > 0) assert.equal(stepAt(marks, sec - 0.001), i - 1);
    }
    assert.equal(playbackPosition(marks, 999), marks.at(-1));
    assert.equal(playbackPosition(marks, -1), 0);
  });
}
test('all 28 beats share five timed chapters', async () => {
  const { script } = await import('../../demo/gallery.ts');
  assert.equal(
    new Set(
      Object.values(script)
        .flat()
        .map((b) => b.id),
    ).size,
    28,
  );
  assert.equal(
    Object.values(script)
      .flat()
      .reduce((sum, b) => sum + b.seconds, 0),
    105,
  );
  for (const [key, rows] of Object.entries(script)) assert.equal(rows.length, cues[key].length);
});
test('agent activity precedes each answer and skips user messages', async () => {
  const { script } = await import('../../demo/gallery.ts');
  for (const beat of Object.values(script).flat()) {
    const visitor = beat.by === 'brief' || beat.by === 'example';
    assert.equal(Boolean(activityAt(beat, 0)), !visitor);
    assert.equal(activityAt(beat, beat.seconds - 1), '');
  }
  const engineering = script.desktop[1];
  assert.equal(activityAt(engineering, 0), 'Thinking');
  assert.equal(activityAt(engineering, 1), 'Reading brief.md');
  assert.equal(activityAt(engineering, 2.1), '');
});

test('preview cues follow the same clock on pause, resume, seek and replay', () => {
  const start = cues.cloud[5];
  const next = playbackTick('cloud', 'demo', start + 0.5, 0);
  assert.equal(next.preview, 'next');
  assert.equal(playbackTick('cloud', 'demo', start + 0.6, 0, next), next);
  assert.equal(playbackTick('cloud', 'demo', start + 2.2, 0, next).preview, undefined);
  assert.equal(playbackTick('cloud', 'demo', start + 0.5, 1, next).preview, undefined);
  assert.equal(playbackTick('tools', 'demo', cues.tools[4] + 1, 0).preview, 'before');
  assert.equal(playbackTick('tools', 'demo', cues.tools[4] + 2.5, 0).preview, undefined);
});

test('workspace milestones belong to their script and survive looping', async () => {
  const { progressAt, script } = await import('../../demo/gallery.ts');
  for (const [scene, milestone, flag] of [
    ['cloud', 'preview', 'ready'],
    ['tools', 'release', 'released'],
    ['team', 'fix', 'fixed'],
  ]) {
    const mark = script[scene].findIndex((row) => row.milestone === milestone);
    assert.ok(mark > 0);
    assert.equal(progressAt(scene, mark - 1, 0)[flag], false);
    assert.equal(progressAt(scene, mark, 0)[flag], true);
    assert.equal(progressAt(scene, 0, 1)[flag], true);
  }
  assert.deepEqual(
    script.plan.map((_, step) => progressAt('plan', step, 0).answered),
    [0, 0, 1, 2, 3],
  );
});
