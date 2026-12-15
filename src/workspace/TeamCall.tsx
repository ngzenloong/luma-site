import { useEffect, useRef } from 'react';
import { agents } from '../demo/gallery';
import { call } from '../demo/team-call';
import { Bot } from '../rendering/light-forms/Bot';
import { faceSpeaker } from '../rendering/light-forms/light-motion';
import { PressButton } from '../ui/button/Button';
import { useReducedMotion } from '../ui/useReducedMotion';
import { Stage } from './Chrome';
import { useJourney } from './playback/useJourney';
import { Toolbar } from './toolbar/Toolbar';
import './team-call.css';

const speakers = call.map(({ by }) => agents.find(({ id }) => id === by)!);

export function TeamCall() {
  const reduced = useReducedMotion();
  const player = useJourney('call', { autoPlay: !reduced });
  const strip = useRef<HTMLDivElement>(null);
  const { by, line } = call[player.step];
  const speaker = speakers[player.step];
  useEffect(() => {
    if (player.playing && !reduced && strip.current) faceSpeaker(strip.current, by);
  }, [by, player.playing, reduced]);
  return (
    <Stage title="Team call" player={player}>
      <div className="app-window team-call">
        <Toolbar title="Team call" surface="tool" player={player} />
        <div className="call-strip" ref={strip} role="group" aria-label="Choose a speaker">
          {speakers.map(({ id, name }, i) => (
            <PressButton
              key={id}
              data-ui="call-tile"
              aria-label={name}
              aria-pressed={id === by}
              onPress={() => player.seek(i)}
            >
              <Bot agent={id} size="rail" />
              <span>{name}</span>
            </PressButton>
          ))}
        </div>
        <div className="call-stage" aria-live={player.playing ? 'off' : 'polite'}>
          <div className="call-light" aria-hidden="true">
            {speakers.map(({ id }) => (
              <div key={id} data-speaking={id === by}>
                <Bot agent={id} size="speaker" active={id === by && player.playing} />
              </div>
            ))}
          </div>

          <div className="call-speaker">
            <span className="call-wave" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
              <i />
            </span>
            {speaker.name}
          </div>
          <div className="call-caption">
            <p key={by}>{line}</p>
          </div>
        </div>
      </div>
    </Stage>
  );
}
