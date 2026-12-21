import { installCommand as command } from '../../app/site';
import { createPortal } from 'react-dom';
import { timeline } from '../../demo/rhythm';

import { useFadeValue } from '../../ui/useFadeValue';
import { memo, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from '../../ui/link/Link';
import { Button, PressButton } from '../../ui/button/Button';
import { Navigation, useProject } from '../../workspace/Project';
import { titleLayout } from '../type-entry/title-morph';
import { TypeEntry } from '../type-entry/TypeEntry';
import { PlatformMark } from './PlatformMark';
import { BrandReel } from './BrandReel';
import type { LandingCopy } from '../../content/schema';
import type { OpeningPhase } from './useOpening';
import './platforms.css';

export function OpeningLead({
  description,
  enter,
  reserve,
}: {
  description: string;
  enter: boolean;
  reserve?: string;
}) {
  return (
    <div
      className="lead opening-lead"
      data-reserve={reserve}
      data-enter={enter || undefined}
      aria-live="polite"
    >
      <p>{description}</p>
    </div>
  );
}

export const Platforms = memo(function Platforms({
  hero,
  systemHref,
  visible,
  phase,
}: Pick<LandingCopy, 'hero'> & {
  systemHref: string;
  visible: boolean;
  phase: OpeningPhase;
}) {
  const { openDemo, covered } = useContext(Navigation);
  const { held } = useProject();
  const [{ presented, origin }, setPresentation] = useState<{
    presented?: 'Terminal';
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
  const title = presented ? command : hero.first + ' ' + hero.second;
  const description = descriptionPlatform
    ? 'Example install command for the luma CLI.'
    : hero.description;
  function select(next?: 'Terminal') {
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

  if (notice && (!visible || covered)) setNotice(undefined);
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
      if (document.activeElement?.closest('[data-platform-action][data-platform=Terminal]')) {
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

  async function copyCommand() {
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
      <div className="deck-title">
        <h1 className="opening-headline" ref={heading} aria-label={title}>
          <TypeEntry
            active={phase !== 'pending'}
            emphasize={!presented}
            morphFrom={origin}
            delay={presented ? 0 : timeline.copy.startMs}
          >
            {title}
          </TypeEntry>
        </h1>
      </div>
      <OpeningLead
        reserve={descriptionPlatform ? hero.description : undefined}
        description={description}
        enter={phase !== 'done' && !presented}
      />
      <div className="entry-row">
        <div className="platform-actions">
          <div data-platform-action="" data-platform={presented ?? 'macOS'}>
            <div className="platform-option" aria-hidden={!!presented}>
              <Button
                label="Download for Mac"
                aria-label="Download for Mac (preview)"
                onPress={() =>
                  setNotice({ text: 'Luma is a concept. Select Try luma to explore the demo.' })
                }
              />
            </div>
            <div className="platform-option" aria-hidden={!presented}>
              <Button label="Copy command" onPress={copyCommand} />
            </div>
          </div>
          <div data-platform-action="" data-platform="docs">
            <Link kind="external" href={systemHref} variant="secondary" label="Read docs" />
          </div>
        </div>
        <div className="platforms" ref={group} role="group" aria-label="Choose a platform">
          <PressButton
            layout="inline"
            data-platform="Terminal"
            aria-pressed={!!presented}
            onPress={() => select(presented ? undefined : 'Terminal')}
          >
            <PlatformMark name="Terminal" />
            <span className="control-label">Terminal</span>
          </PressButton>
          <PressButton
            layout="inline"
            data-platform="GitHub"
            aria-haspopup="dialog"
            onPress={() => openDemo?.('github')}
          >
            <PlatformMark name="GitHub" />
            <span className="control-label">GitHub</span>
          </PressButton>
        </div>
        <BrandReel visible={visible && !covered && !held} />
      </div>
      {feedback &&
        visible &&
        !covered &&
        createPortal(
          <div role="status" className="platform-notice" data-fading={hideFeedback}>
            {feedback}
          </div>,
          document.body,
        )}
    </div>
  );
});
