import assert from 'node:assert/strict';
import { test } from 'node:test';
import { arrivalFor, rhythm, power3Out } from '../../demo/rhythm.ts';
import { chapters, trackLength, readingLength } from '../../demo/chapters.ts';
import {
  pinProgress,
  chapterAt,
  chapterStop,
  descriptionProgress,
  workspaceProgress,
  unfoldDistance,
} from './stage.ts';

test('first arrival has a chapter-specific subject, even from a direct link', () => {
  for (const [index, chapter] of chapters.entries()) {
    const mode = index === 0 ? 'build' : chapter.key;
    for (const from of [-1, index - 1]) {
      assert.equal(arrivalFor({ from, index }, new Set()), mode);
    }
    const time = rhythm[mode];
    assert.ok(time.heading > 0 && time.heading < time.travel);
    assert.ok(time.travel < 2000);
  }
});

test('returning restores the last work without restaging the introduction', () => {
  for (const [index] of chapters.entries()) {
    assert.equal(arrivalFor({ index, from: index + 1 }, new Set()), 'return');
    if (index) assert.equal(arrivalFor({ index, from: 0 }, new Set([index])), 'return');
  }
  assert.equal(arrivalFor({ index: 0, from: -1 }, new Set([0])), 'build');
});

test('every chapter anchor sits inside its reading interval in both directions', () => {
  for (const [index, chapter] of chapters.entries()) {
    const end = chapters[index + 1]?.start ?? readingLength;
    const progress = chapterStop(index, trackLength);
    if (index === 0) {
      assert.equal(progress, 0);
      assert.equal(chapterAt(progress, trackLength, chapters.length), index);
      continue;
    }
    assert.ok(progress * trackLength > chapter.start);
    assert.ok(progress * trackLength < end);
    for (const offset of [-0.025, -0.002, 0, 0.025]) {
      assert.equal(chapterAt(progress + offset, trackLength, chapters.length), index);
    }
  }
});

test('each description has characters left to illuminate after navigation', () => {
  for (let index = 1; index < chapters.length; index++) {
    const start = chapters[index].start;
    const length = (chapters[index + 1]?.start ?? readingLength) - start;
    const at = (part) => descriptionProgress(index, (start + length * part) / trackLength);
    const landing = descriptionProgress(index, chapterStop(index, trackLength));
    assert.equal(at(0), 0);
    assert.ok(landing > 0 && landing < 0.5);
    assert.ok(at(0.62) > landing);
    assert.equal(at(0.75), 1);
    assert.ok(at(0.4) < at(0.62));
  }
});

test('power3 out eases quickly and clamps overscroll', () => {
  assert.deepEqual([-1, 0, 0.5, 1, 2].map(power3Out), [0, 0, 0.9375, 1, 1]);
});

test('the pin and ruler agree when smooth scrolling stops between device pixels', () => {
  const length = 3702;
  for (const dpr of [1, 1.25, 2, 3]) {
    const at = (px) => pinProgress(px / length, length, dpr);
    assert.equal(at(0.002), 0);
    assert.equal(at(length - 0.002), 1);
    assert.ok(at(length - 1 / dpr) < 1);
    assert.equal(at(length / 2), 0.5);
  }
});

test('the workspace moves continuously before playback and reverses with the scroll', () => {
  const total = trackLength;
  for (const t of [0, 0.25, 0.5, 0.75, 0.96, 1, 1.2, 1, 0.75, 0.25, 0]) {
    const progress = (t * unfoldDistance) / total;
    assert.ok(Math.abs(workspaceProgress(progress, total) - Math.min(t, 1)) < 1e-6);
    assert.equal(chapterAt(progress, total, 5), t < 1 ? 0 : 1);
  }
});
