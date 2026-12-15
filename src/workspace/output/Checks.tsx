import { checkStatuses } from '../../demo/check-status';
import { Button as Action, PressButton } from '../../ui/button/Button';
import { useState } from 'react';
import { useProject } from '../Project';
import type { Gallery } from '../../demo/plan';
import { fileOrder, type FileId, type GalleryFiles } from '../../demo/gallery-files';
import { Icon } from '../../ui/Icon';
import { Status } from '../../ui/status/Status';
import './checks.css';

const resultText = {
  waiting: 'Queued',
  unavailable: 'Skipped',
  pass: 'Pass',
  fail: 'Fail',
  fallback: 'Fallback',
};

function Graph({ data, name, maximum }: { data: number[]; name: string; maximum: number }) {
  return (
    <div
      className="draw-graph"
      role="img"
      aria-label={name + ' · ' + data.reduce((a, b) => a + b, 0) + ' draws'}
    >
      <small>{name}</small>
      <div>
        {data.map((n, i) => (
          <i key={i} style={{ height: (100 * n) / maximum + '%' }} title={String(n) + ' draws'} />
        ))}
      </div>
    </div>
  );
}

export function Checks({
  baseline = false,
  plan,
  pr = false,
  files,
  open,
  preview,
}: {
  baseline?: boolean;
  plan: Gallery;
  pr?: boolean;
  files: GalleryFiles;
  open: (file: FileId) => void;
  preview: () => void;
}) {
  const s = useProject();
  const [past, history] = useState(false);
  const trace = s.trace;
  const maximum = trace ? Math.max(1, ...trace.before, ...trace.after) : 1;
  const before = baseline || past;
  return (
    <div className="test-run">
      <small>{pr ? 'Pull request · Demo' : 'Tests · ' + (trace?.engine || plan.engine)}</small>
      <h3>{pr ? 'Build Living Light' : before ? 'Idle redraws' : 'Render activity'}</h3>
      {pr && (
        <>
          <p>
            {plan.art} · {plan.motion} · {plan.engine} ·{' '}
            {plan.edit === 'Less'
              ? 'Reduced range'
              : plan.edit === 'Soft'
                ? 'Softer release'
                : 'Original'}
          </p>
          <div className="pr-files">
            {fileOrder.map((id) => (
              <PressButton layout="inline" key={id} onPress={() => open(id)}>
                <Icon name="file" size="caption" />
                <span data-file-name>{files[id].path}</span>
                <span data-diff-count>
                  +{files[id].adds} −{files[id].removes}
                </span>
              </PressButton>
            ))}
          </div>
        </>
      )}
      {!pr && (
        <div className="trace">
          {trace ? (
            <>
              <Graph maximum={maximum} name="Before" data={trace.before} />
              {!before && <Graph maximum={maximum} name="After" data={trace.after} />}
              <small>Local sample · draws per 125 ms · same gesture</small>
              {!before && (
                <div className="trace-results">
                  <b>{trace.idle} extra draws</b> in 1 s at rest ·{' '}
                  {trace.wake ? 'Woke on input' : 'Wake failed'}
                </div>
              )}
            </>
          ) : (
            <p>
              {trace === null ? 'Run checks to try again.' : 'Sampling a release and wake gesture…'}
            </p>
          )}
        </div>
      )}
      <div className="test-meta">
        <Status {...checkStatuses[trace && before ? 'baseline' : s.checkStatus]} />
        {!baseline && (
          <Action
            label={past ? 'Latest' : 'Run history'}
            variant="ghost"
            size="sm"
            isDisabled={!trace}
            onPress={() => history(!past)}
          />
        )}
      </div>
      <CheckList
        plan={plan}
        files={files}
        before={before}
        pr={pr}
        onRun={() => {
          history(false);
          s.rerun();
        }}
      />
      {pr && (
        <Action
          variant="ghost"
          size="inline"
          label="Open preview"
          data-open-preview
          onPress={preview}
        />
      )}
    </div>
  );
}

export function CheckList({
  plan,
  files,
  before = false,
  pr,
  onRun,
}: {
  plan: Gallery;
  files: GalleryFiles;
  before?: boolean;
  pr: boolean;
  onRun: () => void;
}) {
  const s = useProject();
  const trace = s.trace;
  const rendererMatches = trace?.engine === plan.engine;
  const rows = [
    {
      label: 'Stops at rest',
      ok: !before && trace?.idle === 0,
      hint: 'One second after settling, expect zero additional artwork draws.',
    },
    {
      label: 'Wakes on input',
      ok: trace?.wake,
      hint: 'Move again after the light settles. The first input must wake the renderer.',
    },
    {
      label: 'Opening study',
      ok: files.gallery.after.some((line) => line.includes(plan.art)),
      hint: plan.art + ' opens first.',
    },
    {
      label: 'Input mapping',
      ok: files.motion.after.some((line) => line.includes(plan.motion)),
      hint: plan.motion + ' · pointer and touch',
    },
    {
      label: 'Renderer',
      ok: rendererMatches,
      hint: rendererMatches
        ? plan.engine
        : 'Using ' + (trace?.engine ?? 'a fallback') + ' on this device.',
      fallback: true,
    },
  ];
  const passed = s.checkStatus === 'passed' && rows.every((row) => row.ok);
  return (
    <>
      <ul className="test-list">
        {rows.map(({ label, ok, hint, fallback }) => {
          let result: keyof typeof resultText;
          if (trace === null) result = 'unavailable';
          else if (!trace) result = 'waiting';
          else if (ok) result = 'pass';
          else result = fallback ? 'fallback' : 'fail';
          return (
            <li key={label}>
              <Icon
                name={result === 'waiting' ? 'pending' : result === 'pass' ? 'tick' : 'issue'}
                size="caption"
              />
              <details>
                <summary data-workspace-action="">
                  {label}
                  <Icon name="caret" size="sm" />
                </summary>
                <p>{hint}</p>
              </details>
              <span data-result={result}>{resultText[result]}</span>
            </li>
          );
        })}
      </ul>
      <div className="test-actions">
        <Action label="Run checks" variant="secondary" size="sm" onPress={onRun} />
        {pr && (
          <Action
            label={s.approved ? 'Approved' : 'Approve changes'}
            size="sm"
            isDisabled={!passed || s.approved}
            onPress={s.approve}
          />
        )}
      </div>
    </>
  );
}
