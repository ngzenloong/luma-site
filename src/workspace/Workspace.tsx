import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ViewSwitcher } from '../ui/view-switcher/ViewSwitcher';
import { Stage } from './Chrome';
import { Toolbar, type ToolbarSurface } from './toolbar/Toolbar';
import { PreviewTerminal } from './output/PreviewTerminal';
import { Conversation, ThreadSummary } from './conversation/Conversation';
import { useJourney, type TourProps } from './playback/useJourney';
import { useDrawCheck, useProject, useVisit } from './Project';
import { progressAt, script, branch, type Panel } from '../demo/gallery';
import { type Plan, type Decision } from '../demo/plan';
import { galleryFiles, type FileId } from '../demo/gallery-files';
import { chapters, chapterIndex, type ChapterKey } from '../demo/chapters';
import { timeline } from '../demo/rhythm';
import './workspace-app.css';
const Output = lazy(() =>
  import('./output/Output').then(
    ({ Output }) => ({ default: Output }),
    () => ({
      default: () => (
        <section className="work-output" role="status">
          The output panel couldn’t load. Reload to try again.
        </section>
      ),
    }),
  ),
);

const titles = {
  desktop: 'Team chat',
  plan: 'Plan',
  cloud: 'Build',
  tools: 'Refine',
  team: 'Review',
};
type Override = {
  scene: ChapterKey;
  panel: Panel;
  file: FileId;
  chat?: boolean;
  focusComposer?: boolean;
  expanded?: boolean;
  question?: Decision;
};
export function Workspace({
  scene,
  question = 'Message the team…',
  paired = false,
  deferContent = false,
  onClose,
  ...options
}: {
  scene: ChapterKey;
  question?: string;
  paired?: boolean;
  deferContent?: boolean;
  onClose?: () => void;
} & TourProps) {
  const player = useJourney(scene, options);
  const s = useProject(),
    visit = useVisit();
  const { step, epoch: cycle, seek } = player;
  const { change } = s;
  const beat = script[scene][step];
  const [override, setOverride] = useState<Override>();
  const [editing, setEditing] = useState<'chat' | 'terminal' | 'output'>();
  const current = override?.scene === scene ? override : undefined;
  const expanded = current?.expanded ?? false;
  if (override && override.scene !== scene) {
    setOverride(undefined);
    setEditing(undefined);
  }
  useEffect(() => {
    if (!current || current.question || current.expanded || editing || !player.playing) return;
    const timeout = window.setTimeout(() => {
      setOverride((view) => (view === current ? undefined : view));
    }, timeline.workspaceInspectMs);
    return () => window.clearTimeout(timeout);
  }, [current, editing, player.playing]);
  const panel = current?.panel ?? beat.panel;
  const file = current?.file ?? beat.file ?? (scene === 'plan' ? 'plan' : 'gallery');
  const activeQuestion = current?.question;
  const root = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    if (current?.focusComposer)
      root.current?.querySelector('textarea')?.focus({ preventScroll: true });
  }, [current?.focusComposer]);
  useLayoutEffect(() => {
    if (expanded) {
      root.current
        ?.querySelector<HTMLElement>('[aria-label="Close preview"]')
        ?.focus({ preventScroll: true });
    } else if (returnFocus.current) {
      const previous = returnFocus.current;
      returnFocus.current = null;
      if (override?.scene !== scene) return;
      const trigger = previous.isConnected
        ? previous
        : root.current?.querySelector<HTMLElement>('.test-run [data-open-preview]');
      trigger?.focus({ preventScroll: true });
    }
  }, [expanded, scene, override?.scene]);
  const hero = scene === 'desktop';
  const [prepared, prepare] = useState(paired ? 0 : 2);
  useEffect(() => {
    if (deferContent || prepared === 2) return;
    const frame = requestAnimationFrame(() => prepare(prepared + 1));
    return () => cancelAnimationFrame(frame);
  }, [prepared, deferContent]);
  const { released, fixed, ready, answered } = progressAt(scene, step, cycle);
  const applyRelease = s.plan.edit === 'Original' && released;
  useEffect(() => {
    if (player.active && applyRelease) change({ edit: 'Soft' });
  }, [player.active, applyRelease, change]);
  const plan = useMemo(
    () => (applyRelease ? { ...s.plan, edit: 'Soft' as const } : s.plan),
    [s.plan, applyRelease],
  );
  const showChat =
    hero ||
    editing === 'chat' ||
    (current?.chat ?? ((scene === 'plan' && beat.id !== 'P05') || beat.id === 'F03'));
  const files = useMemo(() => galleryFiles(plan, fixed, answered), [plan, fixed, answered]);

  function open(next: Panel | 'Gallery', selectedFile: FileId = file) {
    if (next === 'Gallery') {
      if (!expanded && document.activeElement instanceof HTMLElement)
        returnFocus.current = document.activeElement;
      setOverride({ scene, panel, file, chat: showChat, expanded: !expanded });
    } else {
      setOverride({ scene, panel: next, file: selectedFile, chat: false });
    }
    if (editing !== 'output' || next !== panel) setEditing(undefined);
  }
  function chat(key?: Decision) {
    setOverride({ scene, panel, file, chat: true, question: key });
  }
  function pick<K extends Decision>(field: K, value: Plan[K]) {
    change({ [field]: value });
    if (beat.question === field) {
      setOverride(undefined);
      seek(step + 1);
    } else if (activeQuestion) {
      open('Code', 'plan');
    }
  }
  useEffect(() => {
    if (player.playing && beat.question === 'art' && s.chosen.art && !activeQuestion)
      seek(step + 1);
  }, [player.playing, beat.question, step, s.chosen.art, activeQuestion, seek]);
  useDrawCheck(
    plan,
    player.active &&
      !hero &&
      (scene === 'team' || panel === 'Tests' || panel === 'PR' || s.run > 0),
  );
  const surface: ToolbarSurface = onClose
    ? { surface: 'dialog', workspace: 'Living Light', onClose }
    : { surface: 'workspace', workspace: 'Living Light', branch };
  const workbench = (
    <div
      ref={root}
      className="app-window guest-workspace"
      data-project={scene}
      data-choice={s.plan.art}
      data-pane={showChat && !expanded ? 'chat' : 'output'}
      data-expanded-preview={expanded || undefined}
      onKeyDown={(event) => {
        if (expanded && event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          open('Gallery');
        }
      }}
      tabIndex={-1}
      onFocusCapture={(e) => {
        if (!e.currentTarget.contains(e.target)) return;
        if (e.target instanceof HTMLTextAreaElement) {
          setEditing('chat');
          chat();
        } else if (e.target instanceof HTMLInputElement) {
          setEditing('terminal');
          setOverride({ scene, panel: 'Terminal', file });
        } else if (
          !expanded &&
          e.target.matches(':focus-visible') &&
          e.target.closest('[role=tabpanel]')
        ) {
          // Keep a keyboard user's document mounted while the background demo advances.
          setEditing('output');
          if (!current) setOverride({ scene, panel, file, chat: false });
        }
      }}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.target)) return;
        setEditing(undefined);
      }}
    >
      <Toolbar title={titles[scene]} player={player} {...surface}>
        {!hero && !expanded && (
          <div className="pane-switch">
            <ViewSwitcher
              label="Workspace pane"
              variant="navigation"
              toggle
              density="compact"
              items={['Chat', 'Output']}
              selected={showChat ? 'Chat' : 'Output'}
              onSelect={(pane) => (pane === 'Chat' ? chat() : open(panel, file))}
            />
          </div>
        )}
      </Toolbar>
      {onClose && (
        <ViewSwitcher
          variant="navigation"
          label="Workspace chapters"
          items={chapters.map((item) => item.title)}
          selected={chapters[chapterIndex(scene)].title}
          onSelect={(_, index) => visit(chapters[index].key)}
        />
      )}
      {(!hero || prepared > 0) && (
        <div className="desk" data-hero={hero}>
          <Conversation
            {...{ scene, player, plan, files, question, open, pick }}
            surface={surface.surface}
            editKey={activeQuestion}
            edit={chat}
          />
          {!hero && (
            <Suspense
              fallback={
                <section className="work-output" aria-busy="true" aria-label="Loading output" />
              }
            >
              <Output
                key={scene}
                {...{ scene, player, plan, files, open, panel, file, ready, expanded }}
                returnToChat={() =>
                  setOverride({ scene, panel, file, chat: true, focusComposer: true })
                }
              />
            </Suspense>
          )}
        </div>
      )}
      {!hero && !expanded && (
        <ThreadSummary beat={beat} plan={plan} activity={player.activity} onOpen={() => chat()} />
      )}
    </div>
  );
  return (
    <Stage title={titles[scene]} player={player}>
      <div className="workspace-basis">{workbench}</div>
      {paired && (
        <PreviewTerminal
          prepared={prepared === 2}
          {...{ step, plan, files, open }}
          stage={scene}
          ready={false}
          paired
        />
      )}
    </Stage>
  );
}
