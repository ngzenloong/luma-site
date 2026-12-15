import { installCommand as command } from '../../app/site';
import { timeline } from '../../demo/rhythm';

import { useFadeValue } from '../../ui/useFadeValue';
import { memo, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Button, PressButton } from '../../ui/button/Button';
import { Navigation, useProject } from '../../workspace/Project';
import { titleLayout } from '../type-entry/title-morph';
import { TypeEntry } from '../type-entry/TypeEntry';
import { PlatformMark } from './PlatformMark';
import { BrandReel } from './BrandReel';
import type { LandingCopy } from '../../content/schema';
import './platforms.css';

const platforms = ['Terminal', 'macOS', 'Web', 'GitHub'] as const;
const instructions = {
  Terminal: [command, 'Example install command for the luma CLI.'],
  macOS: ['Download for macOS', 'Desktop preview for Apple silicon and Intel.'],
} as const;

export function OpeningLead({
  description,
  enter,
  feedback,
  hideFeedback,
}: {
  description: string;
  enter: boolean;
  feedback?: string;
  hideFeedback?: boolean;
}) {
  return (
    <div className="lead opening-lead" data-enter={enter || undefined} aria-live="polite">
      <p>{description}</p>
      {feedback && (
        <span className="platform-notice" data-fading={hideFeedback}>
          {feedback}
        </span>
      )}
    </div>
  );
}

export const Platforms = memo(function Platforms({
  hero,
  visible,
  firstEntry,
}: Pick<LandingCopy, 'hero'> & { visible: boolean; firstEntry: boolean }) {
  const { openDemo, covered } = useContext(Navigation);
  const { held } = useProject();
  const [{ presented, origin }, setPresentation] = useState<{
    presented?: keyof typeof instructions;
    origin?: ReturnType<typeof titleLayout>;
  }>({});
  const { value: descriptionPlatform, exiting: switching } = useFadeValue(presented);
  const copyAttempt = useRef(0);
  const [notice, setNotice] = useState<{ text: string }>();
  const { value: feedback, exiting: hideFeedback } = useFadeValue(
    notice?.text ?? '',
    !notice ? switching : true,
  );
  const group = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const title = presented ? instructions[presented][0] : hero.first + ' ' + hero.second;
  const description = descriptionPlatform ? instructions[descriptionPlatform][1] : hero.description;
  function select(next?: keyof typeof instructions) {
    copyAttempt.current++;
    setNotice(undefined);
    const source = heading.current?.querySelector<HTMLElement>('.reveal-source');
    const origin =
      source && !matchMedia('(prefers-reduced-motion:reduce)').matches
        ? titleLayout(source)
        : undefined;
    setPresentation({ presented: next, origin });
  }

  useLayoutEffect(
    () => () => {
      copyAttempt.current++;
    },
    [visible, covered],
  );

  useEffect(() => {
    if (!notice) return;
    const id = window.setTimeout(() => setNotice(undefined), timeline.noticeMs);
    return () => window.clearTimeout(id);
  }, [notice]);

  useEffect(() => {
    if (!presented || !visible) return;
    const hero = group.current!.closest('.showcase')!;
    function dismiss() {
      select(undefined);
    }
    function outside(event: Event) {
      const target = event.target;
      if (
        !(target instanceof Element) ||
        target.closest(
          'button, a, input, select, textarea, h1, .lead, .guest-workspace, .preview-terminal, .brand-reel',
        )
      )
        return;
      if (window.getSelection()?.isCollapsed === false) return;
      dismiss();
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return;
      if (
        event.target instanceof Element &&
        event.target.closest('.guest-workspace, [role=dialog]')
      )
        return;
      if (document.activeElement?.closest('[data-title-action]')) {
        group.current
          ?.querySelector<HTMLButtonElement>('[aria-pressed=true]')
          ?.focus({ preventScroll: true });
      }
      dismiss();
    }
    hero.addEventListener('click', outside);
    window.addEventListener('keydown', escape);
    return () => {
      hero.removeEventListener('click', outside);
      window.removeEventListener('keydown', escape);
    };
  }, [presented, visible]);

  async function activate() {
    if (presented === 'macOS') {
      setNotice({ text: 'Download preview' });
      return;
    }
    const attempt = ++copyAttempt.current;
    try {
      await navigator.clipboard.writeText(command);
      if (attempt === copyAttempt.current) setNotice({ text: 'Copied' });
    } catch {
      if (attempt !== copyAttempt.current) return;
      const node = heading.current?.querySelector('.reveal-source');
      const selection = window.getSelection();
      if (!selection || !node) return;
      const range = document.createRange();
      range.selectNodeContents(node);
      selection.removeAllRanges();
      selection.addRange(range);
      setNotice({ text: 'Copy selected text' });
    }
  }

  return (
    <div
      className="deck-copy"
      data-visible={visible}
      data-switching={switching}
      data-platform={presented}
    >
      <div className="deck-title" data-follow-caret={presented || undefined}>
        <h1 className="opening-headline" ref={heading} aria-label={title}>
          <TypeEntry
            active
            emphasize={!presented}
            morphFrom={origin}
            delay={presented ? 0 : timeline.copy.startMs}
          >
            {title}
          </TypeEntry>
        </h1>
        {presented && (
          <div data-title-action="">
            <Button
              label={presented === 'Terminal' ? 'Copy' : 'Download'}
              aria-label={
                presented === 'Terminal' ? 'Copy install command' : 'Download for macOS (preview)'
              }
              onPress={activate}
            />
          </div>
        )}
      </div>
      <OpeningLead
        description={description}
        enter={firstEntry && !presented}
        feedback={feedback}
        hideFeedback={hideFeedback}
      />
      <div className="entry-row">
        <div className="platforms" ref={group} role="group" aria-label="Choose a platform">
          {platforms.map((item) => {
            const label = (
              <>
                <PlatformMark name={item} />
                <span className="control-label">{item}</span>
              </>
            );
            if (item === 'Web' || item === 'GitHub')
              return (
                <PressButton
                  layout="inline"
                  key={item}
                  aria-haspopup="dialog"
                  data-platform={item}
                  onPress={() => openDemo?.(item === 'Web' ? 'web' : 'github')}
                >
                  {label}
                </PressButton>
              );
            return (
              <PressButton
                layout="inline"
                key={item}
                data-platform={item}
                aria-pressed={item === presented}
                onPress={() => {
                  select(presented === item ? undefined : item);
                }}
              >
                {label}
              </PressButton>
            );
          })}
        </div>
        <BrandReel visible={visible && !covered && !held} />
      </div>
    </div>
  );
});
