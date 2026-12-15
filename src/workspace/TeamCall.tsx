import { useEffect, useRef, useState } from 'react';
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

const seats = call.map(({ by }, step) => ({
  ...agents.find(({ id }) => id === by)!,
  step,
}));

export function TeamCall() {
  const reduced = useReducedMotion();
  const player = useJourney('call', { autoPlay: !reduced });
  const feeds = useRef<HTMLDivElement>(null);
  const speaker = seats[player.step];
  const [order, setOrder] = useState(seats);
  if (order[0] !== speaker) {
    const next = [...order];
    next[order.indexOf(speaker)] = order[0];
    next[0] = speaker;
    setOrder(next);
  }
  useEffect(() => {
    if (player.playing && !reduced && feeds.current) faceSpeaker(feeds.current, speaker.id);
  }, [speaker, player.playing, reduced]);

  return (
    <Stage title="Team call" player={player}>
      <div className="app-window team-call">
        <Toolbar title="Team call" surface="tool" player={player} />
        <div className="call-stage">
          {/* Keep the canvases with their agents and keyboard focus on the chosen seat. */}
          <div className="call-feeds" ref={feeds} aria-hidden="true">
            {order.map(({ id }, index) => (
              <div key={id} className="call-feed">
                <div className="call-light">
                  <Bot
                    agent={id}
                    size="speaker"
                    active={index === 0 ? player.playing : undefined}
                  />
                </div>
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
          <div className="call-caption" aria-live={player.playing ? 'off' : 'polite'}>
            <p key={speaker.id}>{call[player.step].line}</p>
          </div>
          <div className="call-listeners" role="group" aria-label="Choose a speaker">
            {order.slice(1).map(({ name, step }, seat) => (
              <PressButton
                key={seat}
                data-ui="call-tile"
                aria-label={name}
                onPress={() => player.seek(step)}
              >
                <span>{name}</span>
              </PressButton>
            ))}
          </div>
        </div>
      </div>
    </Stage>
  );
}
