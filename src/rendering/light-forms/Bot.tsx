import { useEffect, useRef, useState } from 'react';
import thumbnails from './agent-thumbnails.json';
import { followLight } from './light-motion';

import type { AgentId } from '../../demo/gallery';
import './bot.css';

type BotProps = {
  agent: AgentId;
  size: 'rail' | 'participant' | 'message' | 'choice' | 'summary' | 'task';
  active?: boolean;
};

export function Bot(props: BotProps) {
  return <LightIcon key={props.agent} {...props} />;
}

function LightIcon({ agent, size, active }: BotProps) {
  const node = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const host = node.current;
    if (!host || !canvas.current) return;
    let handoff = 0;
    const dispose = followLight(host, canvas.current, agent, () => {
      handoff = requestAnimationFrame(() => {
        const cover = host.querySelector('img');
        if (!cover) return;
        const finish = () => {
          if (cover.isConnected && host.dataset.agent === agent && host.dataset.rendered)
            setLoaded(true);
        };
        Promise.allSettled(cover.getAnimations().map((a) => a.finished)).then(finish);
      });
    });
    return () => {
      cancelAnimationFrame(handoff);
      dispose();
    };
  }, [agent, size]);
  return (
    <span
      ref={node}
      className="bot-slot"
      data-agent={agent}
      data-size={size}
      data-active={active || undefined}
      aria-hidden="true"
    >
      <canvas width={64} height={64} ref={canvas} />
      {!loaded && <img src={thumbnails[agent]} alt="" width={64} height={64} draggable={false} />}
    </span>
  );
}
