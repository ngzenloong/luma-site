import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { fileOrder, type FileId, type GalleryFiles } from '../../demo/gallery-files';
import { Button, IconButton, PressButton } from '../../ui/button/Button';
import { Icon } from '../../ui/Icon';
import { useProject } from '../Project';
import './code-editor.css';

type DocumentProps = {
  files: GalleryFiles;
  file: FileId;
  step: number;
};

export function FileDiff({
  files,
  file,
  step,
  trigger,
  children,
}: DocumentProps & {
  trigger?: ReactNode;
  children?: ReactNode;
}) {
  const { fileOffsets } = useProject();
  const current = files[file];
  const code = useRef<HTMLPreElement>(null);
  useLayoutEffect(() => {
    code.current!.scrollTop = fileOffsets.current.get(current.path) ?? 0;
  }, [fileOffsets, current.path]);
  return (
    <div className="code-document">
      <div className="file-title">
        {trigger}
        <span className="file-path" title={current.path}>
          {current.path}
        </span>
        <span>+{current.adds}</span>
        {current.removes > 0 && <em>−{current.removes}</em>}
      </div>
      <pre
        className="code-table"
        ref={code}
        tabIndex={0}
        aria-label={'Diff for ' + current.path}
        onScroll={(e) => fileOffsets.current.set(current.path, e.currentTarget.scrollTop)}
      >
        {current.rows.map(({ kind, line }, i) => (
          <span
            key={i + line}
            data-diff={kind}
            data-highlight={
              (file === 'plan' && i === step + 1) ||
              (file === 'motion' && line.includes('requestFrame'))
            }
          >
            <small>{i + 1}</small>
            {kind} {line || ' '}
          </span>
        ))}
      </pre>
      {children}
    </div>
  );
}

export function CodeEditor({
  files,
  file,
  step,
  onSelect,
  children,
}: DocumentProps & {
  onSelect: (file: FileId) => void;
  children?: ReactNode;
}) {
  const [browsing, setBrowsing] = useState(false);
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const selected = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    const item = selected.current!;
    const folder = item.closest('details');
    if (folder) folder.open = true;
    const tree = list.current!;
    const row = item.getBoundingClientRect();
    const bounds = tree.getBoundingClientRect();
    if (row.top < bounds.top) tree.scrollTop += row.top - bounds.top;
    else if (row.bottom > bounds.bottom) tree.scrollTop += row.bottom - bounds.bottom;
    if (browsing) item.focus({ preventScroll: true });
  }, [file, browsing]);
  function close() {
    if (!browsing) return;
    setBrowsing(false);
    requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }));
  }
  return (
    <div
      className="code-view"
      data-browsing={browsing || undefined}
      onKeyDown={(event) => {
        if (browsing && event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          close();
        }
      }}
    >
      <div className="code-files" id={id} role="group" aria-label="Project files">
        <div className="explorer-heading">
          Files
          <div className="explorer-toggle">
            <IconButton size="compact" aria-label="Close files" onPress={close}>
              <Icon name="close" />
            </IconButton>
          </div>
        </div>
        <div className="explorer-list" ref={list}>
          {fileOrder.map((key) => {
            const { path } = files[key];
            const split = path.lastIndexOf('/');
            const item = (
              <PressButton
                key={key}
                ref={file === key ? selected : undefined}
                layout="inline"
                aria-label={path}
                aria-pressed={file === key}
                onPress={() => {
                  onSelect(key);
                  close();
                }}
              >
                <Icon name="file" size="sm" />
                <span>{path.slice(split + 1)}</span>
              </PressButton>
            );
            if (split < 0) return item;
            return (
              <details key={key} open>
                <summary>
                  <Icon name="caret" size="sm" />
                  <Icon name="folder" size="sm" />
                  {path.slice(0, split)}
                </summary>
                {item}
              </details>
            );
          })}
        </div>
      </div>
      <FileDiff
        files={files}
        file={file}
        step={step}
        trigger={
          <div className="explorer-toggle">
            <Button
              ref={trigger}
              label="Files"
              variant="ghost"
              size="compact"
              aria-expanded={browsing}
              aria-controls={id}
              onPress={() => setBrowsing(true)}
            />
          </div>
        }
      >
        {children}
      </FileDiff>
    </div>
  );
}
