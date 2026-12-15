import { checkStatuses } from '../../demo/check-status';
import { ActivityLine } from '../../workspace/conversation/Conversation';
import { useEffect, useState } from 'react';
import { Button } from '../../ui/button/Button';
import { BrandText } from '../../ui/Wordmark';
import { Status } from '../../ui/status/Status';
import { BrandReel } from '../opening/BrandReel';
import { useReducedMotion } from '../../ui/useReducedMotion';
import { rhythm, timeline } from '../../demo/rhythm';
import { readingShare } from '../tour/stage';
import { milliseconds } from '../../ui/foundations/css-values';

const groups = [
  {
    title: 'Opening',
    rows: [
      {
        action: 'Headline reveal and command morph',
        duration: timeline.copy.titleMs + ' ms / ' + timeline.copy.morphMs + ' ms',
        ease: 'Letter reveal / power3.out',
        purpose: 'Keep the line in place while it appears or changes.',
      },
      {
        action: 'Lead and platform entry',
        duration: '--copy-entry',
        secondary: '--entry-step',
        suffix: ' stagger',
        ease: '--ease',
        purpose: 'Read the explanation before choosing an entry point.',
      },
      {
        action: 'Aurora and window',
        duration: '--light-entry',
        secondary: '--window-entry',
        ease: '--ease-light / --ease',
        purpose: 'Build the light before bringing the workspace forward.',
      },
    ],
  },
  {
    title: 'Chapter travel',
    rows: [
      {
        action: 'Opening aperture and header',
        duration: 'Scroll progress',
        ease: 'Shared fold value',
        purpose: 'Move the header with the aperture as space opens for the guide.',
      },
      {
        action: 'Guide text and fold',
        duration: 'First ' + readingShare * 100 + '% of the chapter',
        ease: 'Scroll-driven light',
        purpose: 'Brighten the text as you scroll. Review folds at the end of the tour.',
      },
      {
        action: 'Aurora camera',
        duration: rhythm.plan.travel + ' ms in Plan',
        ease: 'lightProgress()',
        purpose: 'Give the same light field a new viewpoint.',
      },
      {
        action: 'Workspace chapter reveal',
        duration: timeline.chapter.reveal * 1000 + ' ms + stagger',
        ease: timeline.ease,
        purpose: 'Fade in the active title or tab as the work changes.',
      },
    ],
  },
  {
    title: 'Product and feedback',
    rows: [
      {
        action: 'Control feedback',
        duration: '--control-time',
        ease: '--control-ease',
        purpose: 'Keep hover and press quick enough to feel immediate.',
      },
      {
        action: 'Dialog enter and exit',
        duration: '--surface-time',
        secondary: '--swap-time',
        ease: '--timing-ease-out / --timing-ease-in',
        purpose: 'Settle on entry, then clear the surface when it closes.',
      },
      {
        action: 'Conversation and panels',
        duration: '--item-entry',
        secondary: '--panel-entry',
        ease: '--ease',
        purpose: 'Bring new activity and selected content into view.',
      },
      {
        action: 'Agent handoff and thinking',
        duration: '--handoff-time',
        secondary: '--thinking-time',
        ease: '--ease / --timing-ease-in-out',
        purpose: 'Show who is working and when the next reply is coming.',
      },
      {
        action: 'Developer tools stagger',
        duration: '--entry-step',
        ease: '--ease-light / --ease',
        purpose:
          'Lights sweep left to right, then the windows follow. Titles use the same interval. Stacked tools play once as you reach them.',
      },
      {
        action: 'Tool focus',
        duration: '--tool-expand',
        ease: '--ease',
        purpose: 'Move the window and caption with the light while their dimensions stay steady.',
      },
    ],
  },
] as const;

export function MotionTokens() {
  const style = getComputedStyle(document.documentElement);
  const reduced = useReducedMotion();
  const [check, setCheck] = useState<'baseline' | 'pending' | 'passed'>('baseline');
  const spin = style.getPropertyValue('--spin-time').trim();
  const spinTime = milliseconds(spin);
  useEffect(() => {
    if (check !== 'pending') return;
    const timer = window.setTimeout(() => setCheck('passed'), reduced ? 0 : 2 * spinTime);
    return () => window.clearTimeout(timer);
  }, [check, reduced, spinTime]);

  return (
    <div className="motion-tokens">
      <section>
        <h2>Feedback in the workspace</h2>
        <p>
          This timing preview shows the checking state for two turns of the spinner. Reduced motion
          skips the spin.
        </p>
        <div className="motion-check">
          <Button
            label="Run checks"
            size="sm"
            variant="secondary"
            isDisabled={check === 'pending'}
            onPress={() => setCheck('pending')}
          />
          {check === 'pending' && <ActivityLine text="Testing idle draws" />}
          <Status {...checkStatuses[check]} />
        </div>
      </section>
      <section>
        <h2>Brand rhythm</h2>
        <div className="motion-signals">
          <div>
            <div className="signal-wordmark">
              <BrandText animate />
            </div>
            <p>Period blink · {milliseconds(style.getPropertyValue('--period-time'))} ms</p>
          </div>
          <div>
            <div className="signal-reel">
              <BrandReel visible />
            </div>
            <p>{timeline.reelMs} ms between marks</p>
          </div>
        </div>
      </section>
      {groups.map(({ title, rows }) => (
        <details key={title}>
          <summary>{title}</summary>
          <dl>
            {rows.map((row) => (
              <div className="motion-token-row" key={row.action}>
                <dt>{row.action}</dt>
                <dd>
                  <code>
                    {row.duration}
                    {'secondary' in row && ' / ' + row.secondary}
                  </code>
                  {row.duration.startsWith('--') && (
                    <span>
                      {milliseconds(style.getPropertyValue(row.duration))} ms
                      {'secondary' in row &&
                        ' / ' + milliseconds(style.getPropertyValue(row.secondary)) + ' ms'}
                      {'suffix' in row && row.suffix}
                    </span>
                  )}
                  <span>{row.ease}</span>
                </dd>
                <dd>
                  <p>{row.purpose}</p>
                </dd>
              </div>
            ))}
          </dl>
        </details>
      ))}
    </div>
  );
}
