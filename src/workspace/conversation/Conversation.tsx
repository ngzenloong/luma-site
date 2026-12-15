import { formFor } from '../../rendering/light-forms/light-forms';
import { Fragment, useState, useRef, useLayoutEffect, useEffect, useMemo } from 'react';
import { ChoiceButton } from '../../ui/button/ChoiceButton';
import { Button as Action, PressButton } from '../../ui/button/Button';
import { agents, script, lineFor, type Beat, type AgentId, type Panel } from '../../demo/gallery';
import { choices, less, type Gallery, type Plan, type Decision } from '../../demo/plan';
import type { FileId, FileView, GalleryFiles } from '../../demo/gallery-files';
import { chapters, chapterIndex, type ChapterKey } from '../../demo/chapters';
import { demoButtons, useDemoAction, useProject, useVisit, type ProjectMessage } from '../Project';
import type { Playback } from '../playback/useJourney';
import { exchange } from '../../rendering/light-forms/light-motion';
import { ScrollArea } from '../ScrollArea';
import { Bot } from '../../rendering/light-forms/Bot';
import { Composer } from './Composer';
import { Icon } from '../../ui/Icon';
import './conversation.css';

type Props = {
  scene: ChapterKey;
  surface: 'workspace' | 'dialog';
  player: Playback;
  plan: Gallery;
  files: GalleryFiles;
  question: string;
  open: (panel: Panel | 'Gallery', file?: FileId) => void;
  editKey?: Decision;
  edit: (key?: Decision) => void;
  pick: <K extends Decision>(field: K, value: Plan[K]) => void;
};
export function Faces({
  active,
  selected,
  select,
  hero,
}: {
  active: AgentId;
  selected?: AgentId;
  select: (a: AgentId) => void;
  hero: boolean;
}) {
  const group = useRef<HTMLDivElement>(null);
  const from = useRef(active);
  useEffect(() => {
    if (group.current && from.current !== active) exchange(group.current, from.current, active);
    from.current = active;
  }, [active]);
  return (
    <div ref={group} className={hero ? 'agent-list crew' : 'agent-list participants'}>
      {hero && <div className="team-label">Agents</div>}
      {agents.map((a) => (
        <PressButton
          layout="inline"
          key={a.id}
          aria-label={hero ? 'Inspect ' + a.name + ' ' + a.focus : 'Inspect ' + a.name}
          aria-pressed={selected === a.id}
          data-active={active === a.id}
          onPress={() => select(a.id)}
        >
          {hero ? (
            <Bot agent={a.id} size="rail" />
          ) : (
            <Bot agent={a.id} size="participant" active={active === a.id} />
          )}
          {hero && (
            <>
              <span className="crew-label">
                {a.name} <small>{a.focus}</small>
              </span>
              <span className="crew-presence" aria-hidden="true" />
            </>
          )}
        </PressButton>
      ))}
    </div>
  );
}

function Options({ field, onPick }: { field: Decision; onPick: Props['pick'] }) {
  const s = useProject();
  return (
    <div className="answers" data-field={field}>
      {choices[field].map((value) => (
        <ChoiceButton
          key={value}
          label={value}
          selected={value === s.plan[field]}
          onPress={() => onPick(field, value)}
          preview={field === 'art' ? <Bot agent={formFor(value).agent} size="choice" /> : undefined}
        />
      ))}
      {field === 'engine' && (
        <span className="engine-hint">
          {
            {
              WebGL: 'GPU shading for live refraction.',
              'Canvas 2D': 'Draw directly into a bitmap.',
              SVG: 'Scale the artwork with vector filters.',
            }[s.plan.engine]
          }
        </span>
      )}
      <small>
        {s.chosen[field] ? 'Your choice' : 'Suggested'} · {s.plan[field]}
      </small>
    </div>
  );
}
export function Author({ by }: { by: Beat['by'] }) {
  const agent = agents.find((a) => a.id === by);
  return (
    <div className="speaker">
      {agent && <Bot agent={agent.id} size="message" />}
      <strong>{agent?.name ?? (by === 'brief' ? 'Demo brief' : 'Example edit')}</strong>
    </div>
  );
}
function Attachment({ file, open }: { file: FileView; open: () => void }) {
  return (
    <PressButton layout="inline" data-ui="file" onPress={open}>
      <Icon name="file" size="md" />
      <span>{file.path}</span>
      <b>+{file.adds}</b>
      {file.removes > 0 && <em>−{file.removes}</em>}
      <Icon name="chevron" size="caption" />
    </PressButton>
  );
}
type DemoAction = ReturnType<typeof useDemoAction>;
type MessageActionsProps = Pick<Props, 'player' | 'plan' | 'files' | 'open' | 'edit' | 'pick'> & {
  beat: Beat;
  field?: Decision;
  demo: DemoAction;
};

function MessageActions({
  beat,
  field,
  plan,
  player,
  files,
  open,
  edit,
  pick,
  demo,
}: MessageActionsProps) {
  const project = useProject();
  const question = beat.question;
  if (question) {
    if (field === question) return <Options field={question} onPick={pick} />;
    return (
      <Action
        variant="ghost"
        size="inline"
        data-decision={question}
        label={plan[question] + ' · ' + (project.chosen[question] ? 'Your choice' : 'Default')}
        onPress={() => edit(question)}
      />
    );
  }
  const attachment = beat.attach && beat.file;
  if (attachment)
    return <Attachment file={files[attachment]} open={() => open('Code', attachment)} />;
  switch (beat.id) {
    case 'C02':
      return (
        <details>
          <summary data-workspace-action="">Read brief.md</summary>
          Show five pieces, one at a time. Support pointer and touch.
        </details>
      );
    case 'C03':
      return <Options field="art" onPick={pick} />;
    case 'F02':
      return <small className="context-tag">{project.piece || plan.art} · motion.ts</small>;
    case 'F03':
      return (
        <div className="answers">
          {(['Soft', 'Less'] as const).map((value) => (
            <ChoiceButton
              key={value}
              label={value === 'Soft' ? 'Softer release' : less[plan.motion]}
              selected={plan.edit === value}
              onPress={() => {
                project.change({ edit: value });
                open('Preview');
                if (script.tools[player.step] === beat) player.seek(player.step + 1);
              }}
            />
          ))}
        </div>
      );
    case 'R01':
      return (
        <Action
          variant="ghost"
          size="inline"
          data-decision
          label="View checks"
          onPress={() => open('Tests')}
        />
      );
    case 'R07':
      return (
        <div className="delivery">
          <Action
            variant="ghost"
            size="inline"
            label="Open preview"
            onPress={() => open('Gallery')}
          />
          {demo && <Action {...demo} {...demoButtons.reply} />}
        </div>
      );
    default:
      return null;
  }
}

export function ActivityLine({ text }: { text: string }) {
  return (
    <span className="agent-activity">
      {text}
      <span className="thinking" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
    </span>
  );
}

function Reply({ beat, plan }: { beat: Beat; plan: Gallery }) {
  const project = useProject();
  if (beat.id === 'R06' || beat.id === 'R07') {
    switch (project.checkStatus) {
      case 'fallback':
        return 'The preview uses a fallback renderer. Verify the selected renderer before approving.';
      case 'failed':
        return 'Check the failed test before approving.';
      case 'unavailable':
        return 'I couldn’t measure this renderer. Run checks to try again.';
      case 'pending':
        return beat.id === 'R06'
          ? 'I’m checking the idle and wake traces.'
          : 'Open the gallery while the checks finish.';
    }
  }
  return lineFor(beat, project.copy.dialogue, plan);
}

export function ThreadSummary({
  beat,
  plan,
  activity,
  onOpen,
}: {
  beat: Beat;
  plan: Gallery;
  activity: string;
  onOpen: () => void;
}) {
  const agent = agents.find((a) => a.id === beat.by);
  return (
    <PressButton layout="inline" data-ui="compact-line" onPress={onOpen}>
      {agent && <Bot agent={agent.id} size="summary" />}
      {activity ? (
        <ActivityLine text={activity} />
      ) : (
        <span data-reply>
          <Reply beat={beat} plan={plan} />
        </span>
      )}
      <Icon name="chevron" size="sm" />
    </PressButton>
  );
}

function MessageLog({
  messages,
  demo,
}: {
  messages?: readonly ProjectMessage[];
  demo: DemoAction;
}) {
  return messages?.map((message) => (
    <div className="visitor" key={message.id}>
      <div className="brief-bubble">
        <strong>You</strong>　{message.text}
        <small>{[message.target, message.mode, message.profile].filter(Boolean).join(' · ')}</small>
      </div>
      <Author by={message.by} />
      <output aria-live="polite" aria-atomic="true">
        {message.reply || <ActivityLine text="Reading" />}
      </output>
      {message.reply && message.id === 1 && demo && <Action {...demo} {...demoButtons.reply} />}
    </div>
  ));
}

export function Conversation(props: Props) {
  const { scene, surface, player, plan, files, question, open, pick, editKey, edit } = props;
  const s = useProject(),
    visit = useVisit();
  const demo = useDemoAction();
  const [selected, select] = useState<AgentId>();
  const [unread, setUnread] = useState(0);
  const log = useRef<HTMLDivElement>(null);
  const following = useRef(true);
  const anchor = useRef(scene);
  const hero = scene === 'desktop';
  const beat = script[scene][player.step];
  const active = beat.by === 'brief' ? 'engineering' : beat.by === 'example' ? 'design' : beat.by;
  const who = agents.find((a) => a.id === selected);
  const [details, show] = useState(false);
  const field = editKey ?? beat.question;
  const visible = script[scene].slice(0, player.step + 1);
  const pending = !!player.activity && !editKey;
  const through = pending ? player.step - 1 : player.step;
  const messagesByStep = useMemo(() => {
    const groups = new Map<number, ProjectMessage[]>();
    for (const message of s.messages) {
      const step = message.chapter === scene && message.step <= through ? message.step : -1;
      const group = groups.get(step);
      if (group) group.push(message);
      else groups.set(step, [message]);
    }
    return groups;
  }, [s.messages, scene, through]);
  const last = s.messages.at(-1);
  const lastSeen = useRef('');
  const marker = [scene, player.epoch, through, last?.id, last?.reply].join('/');

  const choose = (id: AgentId) => select(selected === id ? undefined : id);
  function bottom() {
    const node = log.current;
    if (node) {
      node.scrollTop = node.scrollHeight;
      following.current = true;
      setUnread(0);
    }
  }
  useLayoutEffect(() => {
    const node = log.current!;
    if (anchor.current !== scene) {
      anchor.current = scene;
      select(undefined);
      show(false);
      const offset = s.logs.current.get(scene);
      following.current = offset === undefined;
      if (offset !== undefined) {
        node.scrollTop = offset;
        return;
      }
    }
    if (editKey) {
      const group = node.querySelector<HTMLElement>('[data-field="' + editKey + '"]');
      if (group) {
        const a = group.getBoundingClientRect(),
          b = node.getBoundingClientRect();
        if (a.top < b.top || a.bottom > b.bottom)
          node.scrollTop += a.top - b.top - (b.height - a.height) / 2;
      }
    } else if (following.current) {
      if (
        lastSeen.current ||
        scene !== 'desktop' ||
        player.step > 0 ||
        s.messages.length > 0 ||
        player.epoch > 0
      )
        bottom();
    } else if (marker !== lastSeen.current) setUnread((v) => v + 1);
    lastSeen.current = marker;
  }, [
    scene,
    player.step,
    player.epoch,
    s.messages.length,
    through,
    last?.id,
    last?.reply,
    field,
    s.attachment,
    selected,
    details,
    s.logs,
    marker,
    editKey,
  ]);
  useLayoutEffect(() => {
    const node = log.current!;
    if (editKey) return;
    const observer = new ResizeObserver(() => {
      if (following.current) bottom();
    });
    observer.observe(node);
    observer.observe(node.firstElementChild!);
    return () => observer.disconnect();
  }, [editKey]);
  const lastStage = chapterIndex(scene);
  return (
    <>
      {hero && <Faces active={active} selected={selected} select={choose} hero />}
      <section
        className="collaboration-main"
        aria-label={chapters[lastStage].title + ' conversation'}
      >
        <div className="discussion-header">
          <PressButton
            layout="inline"
            data-thread-title
            onPress={() => show((v) => !v)}
            aria-expanded={details}
          >
            <span>Team chat</span>
            <Icon name="caret" size="sm" />
          </PressButton>
          {!hero && <Faces active={active} selected={selected} select={choose} hero={false} />}
          {hero && (
            <Action
              variant="ghost"
              size="compact"
              aria-label="Open plan"
              label="Plan"
              onPress={() => visit('plan')}
            />
          )}
        </div>
        {details && (
          <div className="context-note">
            <strong>Living Light</strong> · Five interactive studies
            <p>{lineFor(script.desktop[0], s.copy.dialogue, plan)}</p>
          </div>
        )}
        {who && (
          <div className="context-note agent-detail">
            <div>
              <b>{who.name}</b>
              <p>{who.job}</p>
              {hero && <small>{files[who.file].path}</small>}
            </div>
            <Action
              variant="text"
              size="sm"
              label={hero ? 'View plan' : files[who.file].path}
              onPress={() => {
                if (hero) visit('plan');
                else open('Code', who.file);
                select(undefined);
              }}
            />
          </div>
        )}
        <ScrollArea>
          <div
            className="chat-log"
            role="log"
            aria-label="Team conversation"
            aria-live="off"
            tabIndex={0}
            ref={log}
            onScroll={(e) => {
              const node = e.currentTarget;
              if (editKey) return;
              following.current = node.scrollHeight - node.clientHeight - node.scrollTop < 5;
              if (following.current) {
                s.logs.current.delete(scene);
                setUnread(0);
              } else s.logs.current.set(scene, node.scrollTop);
            }}
          >
            <div>
              {!hero && (
                <details className="earlier">
                  <summary data-workspace-action="">Earlier in this thread</summary>
                  {chapters.slice(0, lastStage).map((ch) => (
                    <div key={ch.key}>
                      <b>{ch.title}</b>
                      {script[ch.key].map((row) => (
                        <p key={row.id}>
                          {row.by} · {lineFor(row, s.copy.dialogue, plan)}
                        </p>
                      ))}
                    </div>
                  ))}
                </details>
              )}
              {!hero && (
                <div className="thread-origin">
                  <strong>Living Light</strong> ·{' '}
                  {lastStage === 1
                    ? 'Five interactive studies'
                    : plan.art + ' / ' + plan.motion + ' / ' + plan.engine}
                </div>
              )}
              <MessageLog messages={messagesByStep.get(-1)} demo={demo} />
              {visible.map((b, i) => {
                const current = b.id === beat.id;
                return (
                  <Fragment key={b.id}>
                    <div className="entry" data-speaker={b.by} data-current={current}>
                      <Author by={b.by} />
                      {current && pending ? (
                        <ActivityLine text={player.activity} />
                      ) : (
                        <>
                          <p>
                            <Reply beat={b} plan={plan} />
                          </p>

                          <MessageActions
                            beat={b}
                            field={field}
                            player={player}
                            plan={plan}
                            files={files}
                            open={open}
                            edit={edit}
                            pick={pick}
                            demo={demo}
                          />
                        </>
                      )}
                    </div>
                    <MessageLog messages={messagesByStep.get(i)} demo={demo} />
                  </Fragment>
                );
              })}
              {editKey && !visible.some((row) => row.question === editKey) && (
                <Options field={editKey} onPick={pick} />
              )}
              {player.finished && chapters[lastStage].nextAction && (
                <Action
                  label={chapters[lastStage].nextAction}
                  size="sm"
                  data-action="primary"
                  onPress={() => visit(chapters[lastStage + 1].key)}
                />
              )}
            </div>
          </div>
        </ScrollArea>
        {unread > 0 && (
          <PressButton layout="inline" data-ui="unread" onPress={bottom}>
            <Icon name="caret" size="sm" /> {unread} new {unread === 1 ? 'message' : 'messages'}
          </PressButton>
        )}
        <Composer
          surface={surface}
          scene={scene}
          step={through}
          agent={selected}
          question={question}
        />
      </section>
    </>
  );
}
