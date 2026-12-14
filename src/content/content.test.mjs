import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import copy from './landing.json' with { type: 'json' };
import { snapshot, saveLanding } from './local-store.ts';
import { loadLanding } from './read.ts';
import { validateLanding } from './schema.ts';
import { chapters, toolKeys, chapterByHash } from '../demo/chapters.ts';

test('the repository copy covers every chapter and tool', () => {
  assert.deepEqual(loadLanding(), copy);
  assert.deepEqual(
    Object.keys(copy.features),
    chapters.map((c) => c.key),
  );
  assert.deepEqual(Object.keys(copy.tools), [...toolKeys]);
  assert.deepEqual(
    chapters.slice(1).map(({ link }) => link),
    ['plan', 'build', 'refine', 'review'],
  );
});
test('older drafts are accepted and extra fields are removed before saving', () => {
  const draft = structuredClone(copy);
  draft.hero.first = 'Working together';
  draft.features.desktop.hints = [{ title: 'Read the brief', body: 'Open Files.' }];
  draft.tools.search._key = 'abc';
  const result = validateLanding({ ...draft, _rev: 'ignored' });
  assert.equal(result.hero.first, 'Working together');
  assert(!('_rev' in result));
  assert(!('_key' in result.tools.search));
  assert.deepEqual(result.features.desktop, copy.features.desktop);
});
test('reject invalid content before it reaches the layout', () => {
  for (const edit of [
    (v) => (v.hero.first = ' '),
    (v) => (v.features.desktop.heading = ''),
    (v) => (v.tools.search.title = ''),
    (v) => (v.hero.description = 'two\nparagraphs'),
    (v) => (v.hero.description = 'x'.repeat(107)),
    (v) => (v.features.plan.description = 'x'.repeat(89)),
  ]) {
    const invalid = structuredClone(copy);
    edit(invalid);
    assert.throws(() => validateLanding(invalid), /Check the landing/);
  }
});
test('only the latest editor revision may overwrite the local file', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'luma-content-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, 'landing.json');
  writeFileSync(path, JSON.stringify(copy));
  const current = snapshot(path);
  const changed = structuredClone(copy);
  changed.hero.first = 'A local change';
  const saved = saveLanding(path, current.revision, changed);
  assert.notEqual(saved.revision, current.revision);
  assert.equal(saveLanding(path, current.revision, copy), null);
  assert.throws(() => saveLanding(path, saved.revision, {}));
  assert.deepEqual(JSON.parse(readFileSync(path, 'utf8')), changed);
});
test('old chapter links still select the corresponding workbench', () => {
  for (const [hash, i] of [
    ['demo', 0],
    ['workflow', 1],
    ['cloud', 2],
    ['tools', 3],
    ['team', 4],
  ]) {
    assert.equal(chapterByHash(hash), i);
    assert.equal(chapterByHash(chapters[i].link), i);
  }
  assert.equal(chapterByHash('unknown'), -1);
});

test('a partial script is rejected even when the missing key is in the source file', () => {
  const draft = structuredClone(copy);
  delete draft.dialogue.B05;
  assert.throws(() => validateLanding(draft), /dialogue.B05/);
});
