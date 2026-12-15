import { galleryFiles } from './gallery-files.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { agents, receipt, script } from './gallery.ts';
import { choices, rendererFile, defaults } from './plan.ts';
import { converge } from '../rendering/light-forms/light-surface.ts';
test('every combination survives a handoff from planning to source and gallery', () => {
  for (const art of choices.art)
    for (const motion of choices.motion)
      for (const engine of choices.engine) {
        const plan = { art, motion, engine, edit: 'Soft' };
        const files = galleryFiles(plan);
        assert.equal(files.plan.after.length, 6);
        for (const value of [art, motion, engine])
          assert.ok(files.plan.after.join(' ').includes(value));
        assert.ok(files.gallery.after.join('').includes(art));
        assert.ok(files.motion.after.join('').includes(motion));
        assert.ok(files.renderer.path.includes(rendererFile[engine]));
        for (const f of Object.values(files))
          assert.equal(f.after.length - f.before.length, f.adds - f.removes);
      }
});
test('soft release stops and wakes on the first fresh input', () => {
  const plan = { ...defaults, edit: 'Soft' };
  const pose = { x: 0.65, y: -0.3 };
  assert.equal(converge(plan, pose, { x: 0, y: 0 }, 16), true);
  assert.ok(pose.x > 0 && pose.x < 0.65);
  for (let i = 0; i < 120; i++) converge(plan, pose, { x: 0, y: 0 }, 16);
  assert.deepEqual(pose, { x: 0, y: 0 });
  assert.equal(converge(plan, pose, { x: 0, y: 0 }, 16), false);
  converge(plan, pose, { x: -1, y: 0.2 }, 16);
  assert.ok(pose.x < 0 && pose.y > 0);
});
test('message receipts never apply patches', () => {
  const before = structuredClone(defaults);
  assert.match(receipt('change it', 'Halo', 'Plan', 'Auto', defaults), /Halo/);
  assert.deepEqual(defaults, before);
});

test('the production driver issues no draws at rest and wakes on input', async () => {
  const { motionDriver } = await import('../rendering/light-forms/light-surface.ts');
  for (const motion of choices.motion)
    for (const edit of ['Original', 'Less', 'Soft']) {
      let draws = 0;
      const plan = { ...defaults, motion, edit };
      const driver = motionDriver({
        draw() {
          draws++;
        },
      });
      driver.input(0.82, 0.14);
      driver.tick(16, plan);
      driver.input(0, 0);
      for (let i = 0; i < 180; i++) driver.tick(16, plan);
      const rest = draws;
      for (let i = 0; i < 125; i++) driver.tick(8, plan);
      assert.equal(draws, rest);
      assert.equal(driver.moving, false);
      driver.input(0.45, -0.7);
      driver.tick(16, plan);
      assert.equal(draws, rest + 1);
    }
});

test('every file link, character and prompt matches the active gallery and copy', async () => {
  const { keys, hints } = await import('./plan.ts');
  const { lineFor } = await import('./gallery.ts');
  const { forms, formFor } = await import('../rendering/light-forms/light-forms.ts');
  const { default: copy } = await import('../content/landing.json', { with: { type: 'json' } });
  const beats = Object.values(script).flat();
  assert.deepEqual(beats.map((beat) => beat.id).sort(), Object.keys(copy.dialogue).sort());
  assert.deepEqual(
    script.plan.flatMap((beat) => (beat.question ? [beat.question] : [])),
    keys,
  );
  assert.deepEqual(
    new Set(forms.map((form) => form.agent)),
    new Set(agents.map((agent) => agent.id)),
  );
  const files = galleryFiles(defaults);
  for (const beat of beats) {
    if (beat.attach || beat.question) assert.ok(beat.file && files[beat.file], beat.id);
  }
  for (const art of choices.art) {
    assert.equal(formFor(art).name, art);
    const question = script.plan.find((beat) => beat.question === 'motion');
    const prompt = lineFor(question, copy.dialogue, { ...defaults, art });
    assert.ok(prompt.includes(art));
    assert.doesNotMatch(prompt, /[{}]/);
    for (const engine of choices.engine)
      for (const motion of choices.motion) {
        const plan = { ...defaults, art, engine, motion };
        const lines = script.cloud.map((b) => lineFor(b, copy.dialogue, plan)).join(' ');
        for (const value of [art, engine, hints[motion]]) assert.ok(lines.includes(value), value);
        assert.doesNotMatch(lines, /\{(hint|engine|art)\}/);
      }
  }
});

test('the demo assigns a distinct project file to each participating agent', () => {
  const files = galleryFiles(defaults);
  assert.equal(Object.keys(files).length, 6);
  assert.equal(files.plan.path, 'PLAN.md');
  assert.equal(new Set(agents.map((a) => files[a.file].path)).size, agents.length);
  assert.ok(Object.values(files).every((f) => f.after.length));
  assert.ok(
    agents.every((a) =>
      Object.values(script)
        .flat()
        .some((b) => b.by === a.id),
    ),
  );
});
