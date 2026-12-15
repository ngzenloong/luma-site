import { useLayoutEffect, useRef } from 'react';
import { CopyEmphasis } from '../CopyEmphasis';
import { morphTitle, type titleLayout } from './title-morph';
import { revealText } from './text-reveal';
import './type-entry.css';

type Props = {
  lines?: string[];
  children?: string;
  active?: boolean;
  delay?: number;
  emphasize?: boolean;
  morphFrom?: ReturnType<typeof titleLayout>;
};

export function TypeEntry({ lines, children, active, emphasize, morphFrom, delay = 0 }: Props) {
  const text = useRef<HTMLSpanElement>(null);
  const trail = useRef<HTMLSpanElement>(null);
  const animation = useRef<ReturnType<typeof revealText>>(undefined);
  const chunks = lines ?? [children ?? ''];
  const content = chunks.join('\n');
  useLayoutEffect(() => {
    const source = text.current!;
    const cursor = trail.current!;
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    const pending = !source.hasAttribute('data-ready');
    if (active === false) return;
    animation.current?.stop();
    animation.current = undefined;
    let observer: IntersectionObserver | undefined;
    const unwatch = () => {
      observer?.disconnect();
      delete source.dataset.waiting;
    };
    const stop = () => {
      animation.current?.stop();
      animation.current = undefined;
      unwatch();
    };
    const show = () => {
      if (preference.matches) return;
      if (pending) {
        const fallback = source
          .getAnimations()
          .find(
            (motion) => motion instanceof CSSAnimation && motion.animationName === 'wait-for-entry',
          );
        if (!morphFrom && fallback && (fallback.effect?.getComputedTiming().progress ?? 0) > 0) {
          const settle = () => source.setAttribute('data-ready', '');
          if (fallback.playState === 'finished') settle();
          else fallback.finished.then(settle, () => {});
          return;
        }
        source.setAttribute('data-ready', '');
      }
      animation.current = morphFrom
        ? morphTitle(source, cursor, morphFrom)
        : revealText(source, cursor, delay);
    };
    if (preference.matches) {
      if (pending) source.setAttribute('data-ready', '');
      return;
    }
    if (active) {
      show();
    } else {
      // The observer runs after layout. Reserve the text without first painting it in full.
      source.dataset.waiting = '';
      observer = new IntersectionObserver((entries) => {
        if (entries.at(-1)?.isIntersecting) {
          unwatch();
          show();
        }
      });
      observer.observe(source);
    }
    preference.addEventListener('change', stop);
    return () => {
      animation.current?.freeze();
      unwatch();
      preference.removeEventListener('change', stop);
    };
  }, [content, active, delay, morphFrom]);

  return (
    <span className="type-entry">
      <span className="reveal-source" ref={text}>
        {chunks.map((line, i) => (
          <span key={i} className="phrase">
            {emphasize ? <CopyEmphasis>{line}</CopyEmphasis> : line}
            {i < chunks.length - 1 ? ' ' : ''}
          </span>
        ))}
      </span>
      <span className="type-caret" ref={trail} aria-hidden="true" />
    </span>
  );
}
