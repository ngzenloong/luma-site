import { useLayoutEffect, useRef } from 'react';
import type { AgentId } from '../../demo/gallery';
import { drawPrint, watchPixels } from './light-geometry';
import './light-surface.css';

export function LightPrint({ agent }: { agent: AgentId }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    return watchPixels(el, (size, width) => {
      el.width = el.height = size;
      drawPrint(el, agent, width);
    });
  }, [agent]);
  return <canvas className="light-print" ref={ref} width={128} height={128} aria-hidden />;
}
