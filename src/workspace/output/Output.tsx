import { useState, useEffect } from 'react';
import { script, type Panel } from '../../demo/gallery';
import type { Gallery } from '../../demo/plan';
import type { FileId, GalleryFiles } from '../../demo/gallery-files';
import { chapters, chapterIndex, type ChapterKey } from '../../demo/chapters';
import { useProject } from '../Project';
import { Icon } from '../../ui/Icon';
import { CodeEditor, FileDiff } from './CodeEditor';
import { Checks } from './Checks';
import { PreviewTerminal } from './PreviewTerminal';
import { LightStudies } from './LightStudies';
import { ScrollArea } from '../ScrollArea';
import { ViewSwitcher } from '../../ui/view-switcher/ViewSwitcher';
import { Button, IconButton } from '../../ui/button/Button';
import { timeline } from '../../demo/rhythm';
import { useFadeValue } from '../../ui/useFadeValue';
import type { Playback } from '../playback/useJourney';
import './output.css';

type OutputProps = {
  scene: ChapterKey;
  player: Playback;
  panel: Panel;
  ready: boolean;
  file: FileId;
  plan: Gallery;
  files: GalleryFiles;
  expanded: boolean;
  open: (panel: Panel | 'Gallery', file?: FileId) => void;
  returnToChat: () => void;
};

const panels = ['Preview', 'Code', 'Tests', 'Terminal', 'PR'] as const satisfies readonly Panel[];

function Preview({ scene, player, plan, returnToChat, expanded, open }: OutputProps) {
  const s = useProject();
  const [picking, setPicking] = useState(false);
  const [compact, setCompact] = useState(false);
  const [version, setVersion] = useState<'Before' | 'After'>();
  const [sequence, repeat] = useState(0);
  const refine = scene === 'tools';
  const beat = script[scene][player.step];
  const before =
    refine &&
    (version
      ? version === 'Before'
      : player.preview === 'before' || (sequence > 0 && !player.reduced));
  useEffect(() => {
    if (!sequence || version !== undefined || player.reduced) return;
    const timer = window.setTimeout(() => setVersion('After'), timeline.compareMs);
    return () => clearTimeout(timer);
  }, [sequence, version, player.reduced]);
  const gesture =
    !player.reduced && (player.playing || sequence > 0) && (refine || beat.id === 'B05')
      ? sequence * 100 + player.step + player.epoch
      : undefined;
  const nextPiece = plan.art === 'Halo' ? 'Prism' : 'Halo';
  const artwork = s.piece || (player.preview === 'next' ? nextPiece : plan.art);

  return (
    <div
      className="gallery-preview"
      data-compact={compact && !expanded}
      data-demonstrating={(beat.id === 'F02' && player.playing && !picking) || undefined}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && picking) {
          e.stopPropagation();
          setPicking(false);
        }
      }}
    >
      <div className="preview-location">
        <span className="preview-address">localhost:3000</span>
        <div className="preview-actions">
          <Button
            variant="ghost"
            size="compact"
            label="Select"
            aria-label="Select element"
            aria-pressed={picking}
            onPress={() => setPicking(!picking)}
          />
          <IconButton
            size="compact"
            aria-label="Toggle narrow preview"
            aria-pressed={compact}
            onPress={() => setCompact(!compact)}
          >
            <Icon name="phone" />
          </IconButton>
          <IconButton
            size="compact"
            aria-label={expanded ? 'Close preview' : 'Open preview'}
            aria-expanded={expanded}
            onPress={() => open('Gallery')}
          >
            <Icon name={expanded ? 'close' : 'upRight'} />
          </IconButton>
        </div>
      </div>
      <div className="gallery-sheet">
        <LightStudies
          plan={before ? { ...plan, edit: 'Original' } : plan}
          artwork={artwork}
          onChange={s.setPiece}
          live={player.active}
          gesture={gesture}
          select={
            picking
              ? (name) => {
                  s.attach(name);
                  setPicking(false);
                  returnToChat();
                }
              : undefined
          }
        />
      </div>
      {refine && plan.edit !== 'Original' && (
        <div className="compare-strip">
          <ViewSwitcher
            label="Compare versions"
            variant="tabs"
            toggle
            density="compact"
            items={['Before', 'After']}
            selected={before ? 'Before' : 'After'}
            onSelect={setVersion}
          />
          <Button
            variant="ghost"
            size="compact"
            label="Replay gesture"
            onPress={() => {
              setVersion(undefined);
              repeat((n) => n + 1);
            }}
          />
        </div>
      )}
    </div>
  );
}

export function Output(props: OutputProps) {
  const { scene, player, plan, files, file, panel, open, ready, expanded } = props;
  const beat = script[scene][player.step];
  const baseline = beat.id === 'R01' && !player.epoch && panel === 'Tests';

  const { value: tab, exiting } = useFadeValue(panel, player.reduced);
  const shown = expanded ? 'Preview' : tab;
  return (
    <section
      className="work-output"
      aria-label={chapters[chapterIndex(scene)].title + ' workspace output'}
    >
      <ViewSwitcher
        label="Output views"
        hidden={expanded}
        variant="tabs"
        items={panels}
        selected={shown}
        onSelect={(name) => open(name, name === 'Code' ? props.file : undefined)}
      >
        <div
          className="output-body"
          data-panel={shown}
          data-leaving={exiting}
          aria-busy={exiting || undefined}
          key={shown}
          onPointerDownCapture={(event) => {
            if (!expanded && !(event.target instanceof HTMLInputElement)) open(shown);
          }}
          onKeyDownCapture={(event) => {
            if (!expanded && !(event.target instanceof HTMLInputElement) && event.key !== 'Tab')
              open(shown);
          }}
        >
          {shown === 'Preview' ? (
            <Preview {...props} />
          ) : shown === 'Code' ? (
            <CodeEditor
              files={files}
              file={file}
              step={player.step}
              onSelect={(id) => open('Code', id)}
            >
              {scene === 'team' && (
                <div className="code-review">
                  <strong>
                    {file === 'tests' ? 'Security' : beat.id === 'R03' ? 'Design' : 'Engineering'}
                  </strong>
                  <p>
                    {file === 'tests'
                      ? 'Count draws locally. Never record pointer paths.'
                      : beat.id === 'R03'
                        ? 'Keep the final glow visible until the release settles.'
                        : 'Check the condition before requesting another frame.'}
                  </p>
                  {file === 'tests' && (
                    <small>
                      Content ·{' '}
                      {plan.motion === 'Pulse'
                        ? 'Point visitors toward the center.'
                        : 'Show visitors where to drag.'}
                    </small>
                  )}
                </div>
              )}
            </CodeEditor>
          ) : shown === 'Terminal' ? (
            <div className="terminal-dock">
              <div className="terminal-task">
                <Icon name="branch" size="inline" />
                <strong>{scene === 'team' ? 'Verifying the fix' : 'Living Light'}</strong>
                <span>
                  {plan.art} / {plan.motion} / {plan.engine}
                </span>
              </div>
              <FileDiff
                files={files}
                step={player.step}
                file={scene === 'team' ? 'motion' : scene === 'plan' ? 'plan' : 'renderer'}
              />
              <PreviewTerminal {...{ plan, files, open, ready }} stage={scene} step={player.step} />
            </div>
          ) : (
            <ScrollArea>
              <div>
                <Checks
                  files={files}
                  plan={plan}
                  baseline={baseline}
                  pr={shown === 'PR'}
                  open={(id) => open('Code', id)}
                  preview={() => open('Gallery')}
                />
              </div>
            </ScrollArea>
          )}
        </div>
      </ViewSwitcher>
    </section>
  );
}
