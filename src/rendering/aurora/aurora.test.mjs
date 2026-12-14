import { test } from 'node:test';
import assert from 'node:assert/strict';
import { viewpoints, lightProgress } from './aurora-camera.ts';
import { chapters, toolKeys } from '../../demo/chapters.ts';
import { auroraSettings, betweenSkies, lightBufferSize } from './aurora.ts';

const scenes = [...chapters.map(({ key }) => key), ...toolKeys];

test('each chapter holds its new viewpoint with less than three degrees of travel from center', () => {
  const views = ['desktop', 'plan', 'cloud', 'tools', 'team'].map((key) => viewpoints[key]);
  assert.equal(new Set(views.map((v) => v.join(','))).size, views.length);
  for (const [x, y, z] of views) {
    assert.ok(Math.atan2(Math.hypot(x, y), 5 + z) < Math.PI / 60);
  }
});

test('camera travel is reversible and does not peak then return at the end of a chapter', () => {
  const from = auroraSettings('plan'),
    to = auroraSettings('cloud');
  const position = (t) => betweenSkies(from, to, lightProgress(t, 100)).camera;
  for (let t = 0; t <= 100; t++) {
    const reverse = betweenSkies(to, from, lightProgress(100 - t, 100)).camera;
    const current = position(t);
    current.forEach((value, i) => {
      assert.ok(Math.abs(value - reverse[i]) < 1e-10);
      if (t > 0) assert.ok((value - position(t - 1)[i]) * (to.camera[i] - from.camera[i]) >= 0);
    });
  }
  assert.deepEqual(position(100), to.camera);
  assert.deepEqual(position(101), to.camera);
});

test('fast retargeting departs from the last rendered camera pose', () => {
  let current = auroraSettings('desktop');
  for (const scene of ['plan', 'team', 'tools', 'cloud', 'desktop']) {
    const next = auroraSettings(scene);
    assert.deepEqual(betweenSkies(current, next, 0).camera, current.camera);
    current = betweenSkies(current, next, lightProgress(410, 1300));
  }
  assert.equal(lightProgress(0, 0), 1);
  assert.ok(lightProgress(16, 1300) < 0.001);
  assert.ok(1 - lightProgress(1284, 1300) < 0.001);
});

test('each scene has a distinct composition with identical random input', () => {
  const skies = scenes.map((id) => auroraSettings(id, () => 0.5));
  const signatures = skies.map(({ colors, camera }) => [colors[1], ...camera].join(','));
  assert.equal(new Set(signatures).size, skies.length);
});

test('one resolution scale preserves the sharp light field and its overscan on every edge', () => {
  for (const [w, h, bottom, side] of [
    [320, 850, 300, 48],
    [3440, 1080, 440, 130],
    [820, 830, 0, 0],
    [1, 1, 0, 0],
  ]) {
    const size = lightBufferSize(w, h, bottom, side);
    const scale = Math.min(1, Math.sqrt(580000 / ((w + 2 * side) * h)));
    assert.ok(Math.abs(size.width - w * scale) <= 0.5);
    assert.ok(Math.abs(size.height - h * scale) <= 0.5);
    assert.ok(Math.abs(size.canvasWidth - size.width - side * 2 * scale) <= 1);
    assert.ok(Math.abs(size.canvasHeight - size.height - bottom * scale) <= 1);
  }
  assert.equal(lightBufferSize(1, 1000000, 0, 100).width, 1);
});

test('each light retains a dominant hue, independent strand phases and slow orbit', () => {
  for (const id of scenes) {
    const a = auroraSettings(id, () => 0.15);
    const b = auroraSettings(id, () => 0.89);
    assert.ok(a.period > 155000 && b.period > 155000 && b.period < 205000);
    assert.notDeepEqual(a.strands, b.strands);
    assert.notDeepEqual(a.colors, b.colors);
    assert.ok(Math.abs(a.hue - b.hue) < 13);
    assert.equal(new Set(a.colors).size, 7);
  }
});

test('light morphs preserve both endpoints and take the short path around hue zero', () => {
  const a = { ...auroraSettings('desktop', () => 0.5), hue: 350 };
  const b = { ...auroraSettings('plan', () => 0.7), hue: 10 };
  assert.equal(betweenSkies(a, b, 0), a);
  assert.equal(betweenSkies(a, b, 1), b);
  const halfway = betweenSkies(a, b, 0.5);
  assert.equal(halfway.hue % 360, 0);
  assert.notDeepEqual(halfway.strands, a.strands);
  assert.notDeepEqual(halfway.strands, b.strands);
  assert.equal(halfway.structure, (a.structure + b.structure) / 2);
});

test('reversing across a full turn preserves the actual strand positions at handoff', () => {
  const a = auroraSettings('desktop', () => 0.96);
  const b = auroraSettings('team', () => 0.04);
  const interrupted = betweenSkies(a, b, 0.17);
  for (const [start, end] of [
    [a, b],
    [interrupted, b],
    [b, a],
  ]) {
    const last = betweenSkies(start, end, 1 - 1e-7);
    last.strands.forEach((value, i) => assert.ok(Math.abs(value - end.strands[i]) < 1e-6));
  }
});
