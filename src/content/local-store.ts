import { createHash, randomUUID } from 'node:crypto';
import { linkSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { landingSchema, validateLanding } from './schema.ts';

function readSource(path: string) {
  try {
    const bytes = readFileSync(path);
    return { revision: createHash('sha256').update(bytes).digest('hex'), bytes };
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT')
      return { revision: 'missing', bytes: null };
    throw error;
  }
}

function inspect({ bytes, revision }: ReturnType<typeof readSource>) {
  if (!bytes) return { revision, problem: 'missing' as const };
  let value: unknown;
  try {
    value = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch {
    return { revision, problem: 'invalid' as const };
  }
  const result = landingSchema.safeParse(value);
  if (!result.success) return { revision, problem: 'invalid' as const };
  return { revision, copy: result.data };
}

export function snapshot(path: string) {
  return inspect(readSource(path));
}

export function saveLanding(path: string, revision: string, copy: unknown, recover = false) {
  const next = validateLanding(copy);
  const source = readSource(path);
  if (source.revision !== revision) return null;
  const { problem } = inspect(source);
  if (problem && !recover) return null;
  const id = randomUUID();
  const temp = path + '.' + id + '.tmp';
  const options = { flag: 'wx', mode: 0o600, flush: true } as const;
  const data = JSON.stringify(next, null, 2) + '\n';
  try {
    writeFileSync(temp, data, options);
    if (problem === 'invalid' && source.bytes)
      writeFileSync(path + '.' + id + '.bak', source.bytes, options);
    if (readSource(path).revision !== revision) return null;
    if (source.bytes) renameSync(temp, path);
    else {
      try {
        linkSync(temp, path);
      } catch (error) {
        if (error instanceof Error && 'code' in error && error.code === 'EEXIST') return null;
        throw error;
      }
    }
    return { revision: createHash('sha256').update(data).digest('hex'), copy: next };
  } finally {
    rmSync(temp, { force: true });
  }
}
