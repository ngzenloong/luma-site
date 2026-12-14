import { overviewHref } from '../../../.storybook/links';
import { useEffect, useRef, useState } from 'react';
import { Field } from '../../ui/field/Field';
import { Button } from '../../ui/button/Button';
import { Landing } from '../../landing/Landing';
import original from '../landing.json';
import { landingSchema, type LandingCopy } from '../schema';
import { limits } from '../limits';
import { chapters, toolKeys } from '../../demo/chapters';
import './editor.css';

const endpoint = '/__luma/landing';
const localEditor =
  location.protocol === 'http:' &&
  location.hostname === '127.0.0.1' &&
  (location.port === '6010' || new URLSearchParams(location.search).get('localEditor') === '1');
const sections = [
  ['hero', 'Opening'],
  ...chapters.map((c) => ['features.' + c.key, c.title]),
  ...toolKeys.map((key) => [
    'tools.' + key,
    { search: 'File search', history: 'Checkpoints', mobile: 'Mobile' }[key],
  ]),
  ['dialogue', 'Agent dialogue'],
  ['access', 'Workspace entry'],
  ['meta', 'Page metadata'],
];
const labels: Record<string, string> = {
  first: 'Headline, first line',
  second: 'Headline, second line',
  question: 'Question',
  heading: 'Heading',
  action: 'Button label',
};
type Snapshot = { revision: string; copy: LandingCopy; problem?: 'missing' | 'invalid' };
class ConflictError extends Error {}

async function request(snapshot?: Snapshot): Promise<Snapshot> {
  const result = await fetch(
    endpoint,
    snapshot
      ? {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            revision: snapshot.revision,
            copy: snapshot.copy,
            recover: !!snapshot.problem,
          }),
        }
      : {},
  );
  const json = await result.json();
  if (result.status === 409) throw new ConflictError(json.error);
  if (!result.ok) throw new Error(json.error);
  if (!snapshot && (json.problem === 'missing' || json.problem === 'invalid'))
    return { revision: json.revision, problem: json.problem, copy: original };
  return { revision: json.revision, copy: landingSchema.parse(json.copy) };
}

function download(copy: LandingCopy) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(copy, null, 2) + '\n'], { type: 'application/json' }),
  );
  const a = document.createElement('a');
  a.href = url;
  a.download = 'landing.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function SitePreview({ copy }: { copy: LandingCopy }) {
  const container = useRef<HTMLDivElement>(null);
  const [crowded, setCrowded] = useState(false);
  useEffect(() => {
    const root = container.current!;
    const bounds = root.querySelector('.copy-stack');
    const title = root.querySelector('.deck-title');
    const description = root.querySelector('.deck-copy .lead');
    const platforms = root.querySelector('.entry-row');
    if (!bounds || !title || !description || !platforms) return;
    const check = () => {
      const space = bounds.getBoundingClientRect();
      const row = platforms.getBoundingClientRect();
      const gap = row.top - description.getBoundingClientRect().bottom;
      setCrowded(
        title.getBoundingClientRect().top < space.top - 1 || row.bottom + gap > space.bottom + 1,
      );
    };
    const resize = new ResizeObserver(check);
    for (const element of [bounds, title, description, platforms]) resize.observe(element);
    return () => resize.disconnect();
  }, []);
  return (
    <div ref={container}>
      {crowded && (
        <output className="editor-overflow">
          The opening copy exceeds the space between the navigation and light frame at this size.
          Shorten the headline or introduction.
        </output>
      )}
      <Landing copy={copy} systemHref={overviewHref} />
    </div>
  );
}

export function ContentEditor() {
  const [base, setBase] = useState<Snapshot>({ revision: '', copy: original });
  const [draft, setDraft] = useState<LandingCopy>(original);
  const [section, setSection] = useState('hero');
  const [message, setMessage] = useState('');
  const [preview, setPreview] = useState(false);
  const [load, setLoad] = useState(0);
  const [conflict, setConflict] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [pending, setPending] = useState(localEditor);
  const dirty = JSON.stringify(base.copy) !== JSON.stringify(draft);
  const validation = landingSchema.safeParse(draft);
  const issues = validation.error?.issues ?? [];
  useEffect(() => {
    if (!localEditor) return;
    let active = true;
    request()
      .then((value) => {
        if (active) {
          setBase(value);
          setDraft(value.copy);
          setConflict(false);
          setUnavailable(false);
          setMessage('');
        }
      })
      .catch(() => {
        if (active) {
          setUnavailable(true);
          setMessage('Could not read the local file. Check file permissions and retry.');
        }
      })
      .finally(() => {
        if (active) setPending(false);
      });
    return () => {
      active = false;
    };
  }, [load]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  function reload() {
    if (dirty && !window.confirm('Discard this draft and load the current file?')) return;
    setPending(true);
    setLoad((n) => n + 1);
  }
  function showPreview(view: typeof preview) {
    setPreview(view);
    window.scrollTo(0, 0);
  }
  async function importDraft(file: File) {
    if (file.size > limits.documentBytes) {
      setMessage('Choose a JSON document smaller than 64 KB.');
      return;
    }
    setPending(true);
    try {
      const json = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
      const data: unknown = JSON.parse(json);
      const imported = landingSchema.safeParse(
        data && typeof data === 'object' && !('dialogue' in data)
          ? { ...data, dialogue: original.dialogue }
          : data,
      );
      if (!imported.success) {
        const issue = imported.error.issues[0];
        setMessage('Import failed. ' + issue.path.join(' / ') + ' — ' + issue.message);
        return;
      }
      if (dirty && !window.confirm('Replace your unsaved draft with this file?')) return;
      setDraft(imported.data);
      setMessage('Imported as a draft. Check the preview before saving.');
    } catch {
      setMessage('Import failed. Choose a readable JSON file.');
    } finally {
      setPending(false);
    }
  }
  async function save() {
    if (!validation.success || !base.revision || conflict || unavailable) return;
    if (
      base.problem &&
      !window.confirm(
        base.problem === 'missing'
          ? 'Create a new src/content/landing.json from this draft?'
          : 'Back up the invalid file and replace it with this draft?',
      )
    )
      return;
    setPending(true);
    try {
      const saved = await request({ ...base, copy: validation.data });
      setBase(saved);
      setDraft(saved.copy);
      setMessage(
        base.problem === 'invalid'
          ? 'Recovered src/content/landing.json and saved a .bak file alongside it.'
          : 'Saved to src/content/landing.json. Rebuild to update the static site.',
      );
    } catch (error) {
      if (error instanceof ConflictError) setConflict(true);
      setMessage(error instanceof Error ? error.message : 'Could not save. Try again.');
    } finally {
      setPending(false);
    }
  }
  function update(path: string, value: string) {
    const keys = path.split('.');
    const next = structuredClone(draft);
    let scope: Record<string, unknown> = next;
    for (const key of keys.slice(0, -1)) scope = scope[key] as Record<string, unknown>;
    scope[keys.at(-1)!] = value;
    setMessage('');
    setDraft(next);
  }
  function fields(node: unknown, path: string) {
    return Object.entries(node as Record<string, unknown>).map(([key, value]): React.ReactNode => {
      const name = path + '.' + key;
      if (typeof value !== 'string') return null;
      const issue = issues.find((item) => item.path.join('.') === name);
      const multiline = key === 'description';
      return (
        <Field
          variant="labeled"
          key={name}
          label={labels[key] ?? key[0].toUpperCase() + key.slice(1)}
          multiline={multiline}
          isDisabled={pending}
          error={issue?.message}
          value={value}
          onChange={(v) => update(name, v)}
        />
      );
    });
  }
  if (preview && validation.success) {
    return (
      <div className="kit-preview">
        <div className="editor-return">
          <Button label="Edit copy" variant="secondary" onPress={() => showPreview(false)} />
        </div>
        <SitePreview copy={validation.data} />
      </div>
    );
  }
  const selected = section
    .split('.')
    .reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], draft);
  return (
    <main className="kit editor">
      <header className="editor-top">
        <h1>Page content</h1>
        <div className="kit-line">
          <Button
            label="Revert"
            variant="ghost"
            isDisabled={!dirty || pending}
            onPress={() => {
              setDraft(base.copy);
              setMessage('Draft reverted.');
            }}
          />
          <Button
            label="Preview site"
            variant="secondary"
            isDisabled={!validation.success || pending}
            onPress={() => showPreview(true)}
          />
          <Button
            label="Download JSON"
            variant={base.revision ? 'secondary' : 'primary'}
            isDisabled={pending}
            onPress={() => download(draft)}
          />
          {base.revision && (
            <Button
              label={base.problem ? 'Restore local file' : 'Save locally'}
              isDisabled={
                pending ||
                conflict ||
                unavailable ||
                (!dirty && !base.problem) ||
                !validation.success
              }
              onPress={save}
            />
          )}
        </div>
      </header>
      <output>
        {issues.length
          ? issues[0].path.join(' / ') + ' — ' + issues[0].message
          : message ||
            (pending
              ? 'Opening local file…'
              : dirty
                ? 'Unsaved changes'
                : base.revision
                  ? 'Editing src/content/landing.json'
                  : 'Preview and download a draft. Run npm run edit to save directly to the project.')}
      </output>
      {(conflict || unavailable || base.problem) && (
        <div className="editor-warning" role="alert">
          {conflict
            ? 'The file changed elsewhere. Download your draft before reloading.'
            : unavailable
              ? 'Local saving is unavailable. Retry after checking the file.'
              : base.problem === 'invalid'
                ? 'The local JSON is invalid. You are editing the last built example. Restoring will back up the original file first.'
                : 'The local file is missing. You can create it from the last build or an imported draft.'}
        </div>
      )}
      <div className="editor-utility">
        <label className="editor-import">
          Import JSON
          <input
            type="file"
            accept=".json,application/json"
            disabled={pending}
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = '';
              if (file) void importDraft(file);
            }}
          />
        </label>
        {localEditor && (
          <Button
            label="Reload file"
            variant="secondary"
            size="sm"
            isDisabled={pending}
            onPress={reload}
          />
        )}
      </div>
      <div className="editor-grid">
        <nav aria-label="Page content">
          {sections.map(([key, label]) => (
            <Button
              key={key}
              label={label}
              variant="ghost"
              align="start"
              aria-pressed={section === key}
              onPress={() => setSection(key)}
            />
          ))}
        </nav>
        <select
          aria-label="Content section"
          value={section}
          onChange={(e) => setSection(e.target.value)}
        >
          {sections.map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
        <div className="edit-fields">
          <h2>{sections.find(([k]) => k === section)?.[1]}</h2>
          {fields(selected, section)}
        </div>
      </div>
    </main>
  );
}
