import { IconButton, PressButton } from '../../ui/button/Button';
import { Form } from 'react-aria-components';
import { Field } from '../../ui/field/Field';
import { useFocusRing } from 'react-aria/useFocusRing';
import { Icon, type IconName } from '../../ui/Icon';
import { useProject, useProjectInputs } from '../Project';
import { agents, modes, profiles, type AgentId, type Mode } from '../../demo/gallery';
import type { ChapterKey } from '../../demo/chapters';

import './composer.css';

const modeIcons = { Agent: 'terminal', Plan: 'plan', Ask: 'ask', Debug: 'debug' } satisfies Record<
  Mode,
  IconName
>;

function ComposerSelect<T extends string>({
  label,
  options,
  value,
  change,
  icon,
}: {
  label: string;
  options: readonly T[];
  value: T;
  change: (value: T) => void;
  icon?: IconName;
}) {
  const { isFocusVisible, focusProps } = useFocusRing();
  return (
    <label className="composer-option" data-focus-visible={isFocusVisible || undefined}>
      {icon && <Icon name={icon} size="inline" />}
      <span aria-hidden="true">{value}</span>
      <Icon name="caret" size="caption" />
      <select
        {...focusProps}
        data-focus-managed
        aria-label={label}
        value={value}
        onChange={(event) => change(options[event.target.selectedIndex])}
      >
        {options.map((item) => (
          <option key={item}>{item}</option>
        ))}
      </select>
    </label>
  );
}
export function Composer({
  surface,
  scene,
  step,
  agent,
  question,
}: {
  surface: 'workspace' | 'dialog';
  scene: ChapterKey;
  step: number;
  agent?: AgentId;
  question: string;
}) {
  const s = useProject();
  const { draft, setDraft, mode, setMode, profile, setProfile } = useProjectInputs();
  const placeholders = {
    Agent: question,
    Plan: 'Ask about the plan…',
    Ask: 'Ask about the gallery…',
    Debug: 'Ask about a failing check…',
  };
  function submit() {
    const text = draft.trim();
    if (!text) return;
    const mentions = text.toLowerCase();
    const by = agent ?? agents.find((a) => mentions.includes('@' + a.id))?.id ?? 'engineering';
    s.send({ chapter: scene, step, by, text, mode, profile });
    setDraft('');
  }
  return (
    <Form
      data-ui="message"
      data-field-frame="inset"
      data-surface={surface}
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      {s.attachment && (
        <PressButton
          layout="inline"
          data-context
          onPress={() => s.attach('')}
          aria-label={'Remove selection ' + s.attachment + ' · motion.ts'}
        >
          <Icon name="file" size="caption" />
          {s.attachment} · motion.ts <Icon name="x" size="sm" />
        </PressButton>
      )}
      <Field
        label="Message the team"
        variant="message"
        surface={surface}
        value={draft}
        onChange={setDraft}
        maxLength={480}
        placeholder={placeholders[mode]}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault();
            submit();
          }
        }}
      />

      <div className="composer-controls">
        <ComposerSelect
          label="Mode"
          options={modes}
          value={mode}
          change={setMode}
          icon={modeIcons[mode]}
        />
        <ComposerSelect
          label="Model profile (demo)"
          options={profiles}
          value={profile}
          change={setProfile}
        />
        <small>{agent ? '@' + agent : 'Demo'}</small>
        <IconButton size="send" aria-label="Send message" type="submit" isDisabled={!draft.trim()}>
          <Icon name="up" />
        </IconButton>
      </div>
    </Form>
  );
}
