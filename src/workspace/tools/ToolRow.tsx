import type { AgentId } from '../../demo/gallery';
import { Bot } from '../../rendering/light-forms/Bot';
import { PressButton } from '../../ui/button/Button';
import { Icon } from '../../ui/Icon';
import './tool-row.css';

type Props = { label: string; onPress: () => void } & (
  | { variant: 'file' }
  | { variant: 'checkpoint'; selected: boolean; current: boolean }
  | { variant: 'task'; agent: AgentId; detail: string; index: number }
);

export function ToolRow(props: Props) {
  const checkpoint = props.variant === 'checkpoint';
  return (
    <PressButton
      data-ui="mini-row"
      data-variant={props.variant}
      data-run={props.variant === 'task' ? props.index : undefined}
      aria-pressed={checkpoint ? props.selected : undefined}
      aria-current={checkpoint && props.current ? 'true' : undefined}
      onPress={props.onPress}
    >
      {props.variant === 'task' ? (
        <>
          <Bot agent={props.agent} size="task" />
          <span>
            {props.label}
            <small>{props.detail}</small>
          </span>
        </>
      ) : (
        <>
          {checkpoint ? (
            <Icon name={props.current ? 'tick' : 'branch'} size="md" />
          ) : (
            <Icon name="file" />
          )}
          {props.label}
        </>
      )}
    </PressButton>
  );
}
