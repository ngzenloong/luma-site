import { ScrollArea } from '../ScrollArea';

import { useEffect, useRef, useState, useCallback } from 'react';
import { Field } from '../../ui/field/Field';
import { ViewSwitcher } from '../../ui/view-switcher/ViewSwitcher';
import { Activity, Stage, Stream } from '../Chrome';
import { Toolbar } from '../toolbar/Toolbar';
import { Button, IconButton, PressButton } from '../../ui/button/Button';
import { useOptionalProject, useProjectFiles } from '../Project';
import { agents } from '../../demo/gallery';
import { defaults, rendererFile, type Gallery } from '../../demo/plan';
import { Bot } from '../../rendering/light-forms/Bot';
import { Icon } from '../../ui/Icon';
import { useJourney, type Playback, type TourProps } from '../playback/useJourney';
import type { ToolKey } from '../../demo/chapters';
import './tool-window.css';

function Spotlight({ player }: { player: Playback }) {
  const [opened, setOpened] = useState(false);
  const [query, setQuery] = useState('');
  const files = useProjectFiles();
  const [path, setPath] = useState<string>();
  const file = files.find((item) => item.path === path);
  const input = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const open = useCallback(() => {
    setOpened(true);
    setPath(undefined);
    requestAnimationFrame(() => input.current?.focus({ preventScroll: true }));
  }, []);
  function choose(item: (typeof files)[number]) {
    setPath(item.path);
    requestAnimationFrame(() => title.current?.focus({ preventScroll: true }));
  }
  function close() {
    setOpened(false);
    setPath(undefined);
    setQuery('');
    requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }));
  }
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing || e.altKey || e.shiftKey) return;
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'k') return;
      const root = player.root.current;
      if (!root || root.closest('[inert], [aria-hidden="true"]')) return;
      if (
        e.target instanceof Element &&
        !root.contains(e.target) &&
        e.target.closest('input, textarea, select, [contenteditable], [role="dialog"]')
      )
        return;
      const b = root.getBoundingClientRect();
      if (b.bottom > 0 && b.top < innerHeight) {
        e.preventDefault();
        open();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, player.root]);
  const term = query.trim().toLowerCase();
  const matches = files.filter((item) => item.path.toLowerCase().includes(term));
  return (
    <div
      className="micro-body"
      onKeyDownCapture={(e) => {
        if (opened && e.key === 'Escape' && !e.nativeEvent.isComposing) {
          e.preventDefault();
          close();
        }
      }}
    >
      {!opened ? (
        <>
          <div className="request">
            <Stream>Find the gallery component.</Stream>
          </div>
          <div className="mini-example" aria-hidden="true">
            <div className="mini-top">
              <Icon name="search" size="inline" />
              <span>
                {
                  ['Find a file…', 'Find a file…', 'g', 'gall', 'Gallery.tsx', 'Find a file…'][
                    player.step
                  ]
                }
              </span>
              <kbd>⌘ K</kbd>
            </div>
            {files.slice(0, 3).map(({ path: name }) => (
              <div
                className="file-match"
                key={name}
                data-highlight={
                  player.step >= 2 && player.step < 5 ? name === 'Gallery.tsx' : undefined
                }
              >
                <Icon name="file" size="md" />
                {name}
              </div>
            ))}
          </div>
          <PressButton
            ref={trigger}
            data-ui="spotlight-open"
            aria-keyshortcuts="Meta+k Control+k"
            onPress={open}
          >
            <Icon name="search" />
            Search files <kbd>⌘ K</kbd>
          </PressButton>
        </>
      ) : (
        <>
          <div className="mini-top" data-field-frame="outer">
            {file ? (
              <h3 ref={title} tabIndex={-1}>
                {file.path}
              </h3>
            ) : (
              <Field
                variant="search"
                label="Search files"
                value={query}
                onChange={setQuery}
                inputRef={input}
                placeholder="Find a file…"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && matches.length && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    choose(matches[0]);
                  }
                }}
              />
            )}
            <IconButton aria-label="Close search" onPress={close}>
              <Icon name="close" />
            </IconButton>
          </div>
          {file ? (
            <>
              <pre>{file.after.join('\n')}</pre>
              <Button
                variant="text"
                size="sm"
                data-tool-action
                label="Back to search"
                onPress={open}
              />
            </>
          ) : (
            <>
              {matches.map((item) => (
                <PressButton key={item.path} data-ui="mini-row" onPress={() => choose(item)}>
                  <Icon name="file" />
                  {item.path}
                </PressButton>
              ))}
              {!matches.length && (
                <output className="inline-result">No files match that name.</output>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}

const checkpoints = [
  { name: 'Open with Halo', change: { art: 'Halo' } },
  { name: 'Try Prism', change: { art: 'Prism' } },
  { name: 'Start with Flare', change: { art: 'Flare' } },
  { name: 'Follow the pointer', change: { motion: 'Follow' } },
  { name: 'Refract the light', change: { motion: 'Refract' } },
  { name: 'Pulse on touch', change: { motion: 'Pulse' } },
  { name: 'Soften the release', change: { edit: 'Soft' } },
] satisfies { name: string; change: Partial<Gallery> }[];

function History({ player }: { player: Playback }) {
  const [choice, setChoice] = useState<number>();
  const session = useOptionalProject();
  const [current, setCurrent] = useState(-1);
  const active = choice ?? [3, 3, 2, 1, 1, 2, 3, 3][player.step];
  return (
    <div className="micro-body">
      <div className="commit-list">
        {checkpoints.map(({ name }, i) => (
          <PressButton
            key={name}
            data-ui="mini-row"
            aria-pressed={active === i}
            aria-current={i === current ? 'true' : undefined}
            data-current={i === current}
            onPress={() => {
              setChoice(i);
            }}
          >
            <Icon name={i === current ? 'tick' : 'branch'} size="md" />
            {name}
          </PressButton>
        ))}
      </div>
      <Button
        variant="text"
        size="sm"
        data-tool-action
        label={current === active ? 'Current snapshot' : 'Restore this version'}
        isDisabled={current === active}
        onPress={() => {
          setChoice(active);
          setCurrent(active);
          session?.change(checkpoints[active].change);
          player.root.current
            ?.querySelector<HTMLButtonElement>('.commit-list [aria-pressed="true"]')
            ?.focus({ preventScroll: true });
        }}
      />
    </div>
  );
}

function Mobile({ player }: { player: Playback }) {
  const session = useOptionalProject();
  const plan = session?.plan ?? defaults;
  const runs = [
    ['Gallery navigation', 'Building ' + plan.art, 'Gallery.tsx'],
    ['Motion design', 'Mapping ' + plan.motion, 'motion.ts'],
    ['Interaction hints', 'Writing copy', 'labels.ts'],
    ['Local input', 'Reviewing ' + plan.engine, 'render/' + rendererFile[plan.engine] + '.ts'],
    ['Idle redraws', 'Checking wake', 'gallery.test.ts'],
  ];
  const [mode, setMode] = useState<'Agent' | 'Dashboard'>();
  const [index, setIndex] = useState(0);
  const tab = mode || (player.step > 0 && player.step < 3 ? 'Agent' : 'Dashboard');
  function switchView(task?: number) {
    if (task !== undefined) setIndex(task);
    setMode(task === undefined ? 'Dashboard' : 'Agent');
    requestAnimationFrame(() => {
      const target = task === undefined ? '[data-run="' + index + '"]' : '[data-tool-action]';
      player.root.current?.querySelector<HTMLButtonElement>(target)?.focus({ preventScroll: true });
    });
  }
  return (
    <div className="micro-body">
      <ViewSwitcher
        variant="segmented"
        label="Mobile views"
        items={['Agent', 'Dashboard']}
        selected={tab}
        onSelect={setMode}
      />
      <div className="mini-views">
        <div className="mini-agent" data-visible={tab === 'Agent'} inert={tab !== 'Agent'}>
          <div className="request">
            <Stream>{runs[index][0]}</Stream>
          </div>
          <Activity
            items={['Opened ' + runs[index][2], runs[index][1]]}
            shown={mode ? 3 : player.step}
          />
          <Button
            variant="text"
            size="sm"
            data-tool-action
            label="All tasks"
            onPress={() => switchView()}
          />
        </div>
        <div className="run-list" data-visible={tab === 'Dashboard'} inert={tab !== 'Dashboard'}>
          {runs.map(([name, info], i) => (
            <PressButton data-ui="mini-row" data-run={i} key={name} onPress={() => switchView(i)}>
              <Bot agent={agents[i].id} size="task" />
              <span>
                {name}
                <small>{info}</small>
              </span>
            </PressButton>
          ))}
        </div>
      </div>
    </div>
  );
}

const toolTitles = {
  search: 'Search files',
  history: 'Checkpoints',
  mobile: 'Task queue',
} as const;

export function ToolWindow({ scene, ...settings }: TourProps & { scene: ToolKey }) {
  const player = useJourney(scene, settings);
  const Content = { search: Spotlight, history: History, mobile: Mobile }[scene];
  const title = toolTitles[scene];
  return (
    <Stage title={title + ' example'} player={player}>
      <div className="app-window tool-app">
        <Toolbar surface="tool" player={player} title={title} />
        <ScrollArea region="mini">
          <Content player={player} />
        </ScrollArea>
      </div>
    </Stage>
  );
}
