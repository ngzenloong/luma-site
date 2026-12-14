import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import copy from './landing.json' with { type: 'json' };
import { saveLanding, snapshot } from './local-store.ts';

function local(t) {
  const dir = mkdtempSync(join(tmpdir(), 'luma-editor-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return { dir, path: join(dir, 'landing.json') };
}

test('a missing file requires explicit recovery and never replaces a newer file', (t) => {
  const { path, dir } = local(t);
  const missing = snapshot(path);
  assert.equal(missing.problem, 'missing');
  assert.equal(saveLanding(path, missing.revision, copy), null);
  assert.deepEqual(readdirSync(dir), []);
  const result = saveLanding(path, missing.revision, copy, true);
  assert.deepEqual(result, snapshot(path));
  assert.equal(saveLanding(path, missing.revision, copy, true), null);
  assert.deepEqual(readdirSync(dir), ['landing.json']);
});

const malformed = Buffer.from(JSON.stringify(copy));
malformed[malformed.indexOf(copy.hero.first)] = 255;

for (const [reason, broken] of [
  ['incomplete JSON', Buffer.from('{"hero":')],
  ['invalid schema', Buffer.from('{"hero":{"first":"broken"}}\n')],
  ['invalid encoding inside a valid JSON string', malformed],
  ['empty file', Buffer.alloc(0)],
]) {
  test('recovering ' + reason + ' first preserves the exact original bytes', (t) => {
    const { dir, path } = local(t);
    writeFileSync(path, broken);
    const state = snapshot(path);
    assert.equal(state.problem, 'invalid');
    assert.equal(saveLanding(path, state.revision, copy), null);
    assert.throws(() => saveLanding(path, state.revision, {}, true), /Check the landing/);
    assert.deepEqual(readFileSync(path), broken);
    assert.deepEqual(readdirSync(dir), ['landing.json']);
    const saved = saveLanding(path, state.revision, copy, true);
    assert.deepEqual(snapshot(path), saved);
    assert.deepEqual(saved.copy, copy);
    const backups = readdirSync(dir).filter((name) => name.endsWith('.bak'));
    assert.equal(backups.length, 1);
    assert.deepEqual(readFileSync(join(dir, backups[0])), broken);
    assert.equal(readdirSync(dir).length, 2);
  });
}

test('changes to a broken file invalidate its recovery revision', (t) => {
  const { dir, path } = local(t);
  writeFileSync(path, '{');
  const older = snapshot(path);
  writeFileSync(path, '{"hero":');
  assert.equal(saveLanding(path, older.revision, copy, true), null);
  assert.equal(readFileSync(path, 'utf8'), '{"hero":');
  assert.deepEqual(readdirSync(dir), ['landing.json']);
});

test('stale temp files do not block future saves, and successful saves leave no new temp files', (t) => {
  const { dir, path } = local(t);
  writeFileSync(path, JSON.stringify(copy));
  const stale = path + '.' + process.pid + '.tmp';
  writeFileSync(stale, 'stale');
  const saved = saveLanding(path, snapshot(path).revision, copy);
  assert.deepEqual(snapshot(path), saved);
  assert.equal(readFileSync(stale, 'utf8'), 'stale');
  assert.equal(readdirSync(dir).length, 2);
});

test('unexpected file system errors are not treated as missing content', (t) => {
  const { dir } = local(t);
  assert.throws(() => snapshot(dir));
  assert.throws(() => saveLanding(dir, 'missing', copy, true));
  assert.deepEqual(readdirSync(dir), []);
});
