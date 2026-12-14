import type { ReactNode } from 'react';
import type { Playback } from '../playback/useJourney';
import { BrandText } from '../../ui/Wordmark';
import { Icon, IconSwap } from '../../ui/Icon';
import { IconButton } from '../../ui/button/Button';
import './toolbar.css';

export type ToolbarSurface =
  | { surface: 'tool' }
  | { surface: 'workspace'; workspace: string; branch: string }
  | { surface: 'dialog'; workspace: string; onClose: () => void };

type ToolbarProps = ToolbarSurface & {
  title: string;
  player: Pick<Playback, 'playing' | 'finished' | 'toggle' | 'playhead'>;
  children?: ReactNode;
};

export function Toolbar(props: ToolbarProps) {
  const { title, player, children } = props;
  const replay = player.finished && !player.playing;
  const verb = replay ? 'Replay' : player.playing ? 'Pause' : 'Play';
  return (
    <div className="window-bar" data-surface={props.surface}>
      <div className="window-context">
        {props.surface === 'tool' ? (
          <span className="window-name">{title}</span>
        ) : (
          <>
            <span className="window-brand">
              <BrandText animate />
            </span>
            <span className="window-project">
              <Icon name="folder" size="md" />
              <span>{props.workspace}</span>
            </span>
          </>
        )}
      </div>
      <div className="window-actions">
        {children}
        {props.surface === 'workspace' && (
          <span className="current-branch">
            <Icon name="branch" size="caption" />
            {props.branch}
          </span>
        )}
        <IconButton size="toolbar" aria-label={verb + ' ' + title} onPress={player.toggle}>
          <span className="playback-control" aria-hidden="true">
            {replay ? (
              <Icon name="reset" />
            ) : (
              <IconSwap on={player.playing} icons={['play', 'pause']} />
            )}
            <span ref={player.playhead} className="playhead" />
          </span>
        </IconButton>
        {props.surface === 'dialog' && (
          <IconButton size="toolbar" aria-label="Close demo" onPress={props.onClose}>
            <Icon name="x" />
          </IconButton>
        )}
      </div>
    </div>
  );
}
