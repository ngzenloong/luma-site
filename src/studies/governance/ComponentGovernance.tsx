import { useLayoutEffect, useRef, useState } from 'react';
import { sources, storyLink } from '../../../.storybook/links';
import { author, linkedInProfile } from '../../app/site';
import copy from '../../content/landing.json';
import { chapters } from '../../demo/chapters';
import { ChapterMenu } from '../../landing/tour/ChapterMenu';
import { SpatialLight } from '../../rendering/aurora/SpatialLight';
import { Bot } from '../../rendering/light-forms/Bot';
import { BrandText } from '../../ui/Wordmark';
import { Button } from '../../ui/button/Button';
import { Link } from '../../ui/link/Link';
import { ViewSwitcher } from '../../ui/view-switcher/ViewSwitcher';
import { GuestProject } from '../../workspace/GuestProject';

function ProfileLink() {
  const [appearance, setAppearance] = useState<'Text' | 'Icon'>('Icon');
  const profile =
    appearance === 'Icon'
      ? ({ variant: 'icon', icon: 'linkedin', align: 'end' } as const)
      : ({ variant: 'text' } as const);
  const frame = useRef<HTMLDivElement>(null);
  return (
    <figure>
      <div className="ownership-preview" ref={frame}>
        <SpatialLight scene="desktop" frame={frame} />
        <div className="ownership-credit">
          <span>
            Made by <Link kind="external" {...author} />
          </span>
          <Link kind="external" {...linkedInProfile} {...profile} />
        </div>
      </div>
      <figcaption>
        <ViewSwitcher
          variant="segmented"
          label="Link appearance"
          items={['Text', 'Icon']}
          selected={appearance}
          onSelect={setAppearance}
        />
        <span>Name · {linkedInProfile.label}</span>
      </figcaption>
    </figure>
  );
}

function MobileMenu() {
  const [index, setIndex] = useState(-1);
  const [scale, setScale] = useState<'Phone' | 'Tablet'>('Phone');
  const [dimensions, setDimensions] = useState('');
  const frame = useRef<HTMLDivElement>(null);
  const header = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const button = header.current?.querySelector('button');
    const mark = button?.querySelector('svg');
    if (!button || !mark) return;
    const observer = new ResizeObserver(() => {
      const glyph = getComputedStyle(mark).width;
      setDimensions(`Icon ${glyph} · Target ${button.offsetWidth} × ${button.offsetHeight}px`);
    });
    observer.observe(button);
    observer.observe(mark);
    return () => observer.disconnect();
  }, []);
  return (
    <figure>
      <div className="ownership-preview" ref={frame} data-control-scale={scale.toLowerCase()}>
        <SpatialLight scene={chapters[index]?.key ?? 'desktop'} frame={frame} />
        <div className="ownership-menu" ref={header}>
          <BrandText />
          <GuestProject copy={copy}>
            <ChapterMenu index={index} navigate={setIndex} />
          </GuestProject>
        </div>
        <span className="ownership-chapter" aria-live="polite">
          {chapters[index]?.title ?? 'Overview'}
        </span>
      </div>
      <figcaption>
        <ViewSwitcher
          variant="segmented"
          label="Menu scale"
          items={['Phone', 'Tablet']}
          selected={scale}
          onSelect={setScale}
        />
        <output>{dimensions}</output>
      </figcaption>
    </figure>
  );
}

function AgentAvatar() {
  const [place, setPlace] = useState<'Speaker' | 'Agent list'>('Speaker');
  const [active, setActive] = useState(false);
  return (
    <figure>
      <div className="ownership-preview">
        {place === 'Speaker' ? (
          <Bot agent="content" size="speaker" active={active} />
        ) : (
          <div className="kit-line">
            <Bot agent="content" size="rail" /> Content
          </div>
        )}
      </div>
      <figcaption>
        <ViewSwitcher
          variant="segmented"
          label="Avatar placement"
          items={['Speaker', 'Agent list']}
          selected={place}
          onSelect={(next) => {
            setPlace(next);
            if (next === 'Agent list') setActive(false);
          }}
        />
        {place === 'Speaker' ? (
          <Button
            variant="secondary"
            size="sm"
            label={active ? 'Stop speaking' : 'Start speaking'}
            onPress={() => setActive(!active)}
          />
        ) : (
          <span>No speaking state</span>
        )}
      </figcaption>
    </figure>
  );
}

const cases = [
  {
    label: 'Profile link',
    title: 'The link got stuck in icon mode',
    problem:
      'Selecting LinkedIn hid the variant picker. The old test opened a fresh story for each state, so it passed.',
    decision: (
      <>
        Switch between Text and Icon. <code>Link</code> renders an anchor in both cases. Its
        accessible name and URL stay the same.
      </>
    ),
    example: ProfileLink,
    before: "icon: { control: 'inline-radio', options: ['linkedin'] }",
    after:
      "variant: { control: 'inline-radio', options: ['text', 'primary', 'secondary', 'icon'] }",
    rule: sources.radioRule,
    test: sources.linkCheck,
    story: 'components-link--external',
    action: 'Inspect Link controls',
    source: (
      <>
        CI flags radio controls with a single option. TypeScript rejects the <code>icon</code> prop
        on a text link.
      </>
    ),
    browser:
      'Switch to icon and back without reloading. Check the URL, accessible name and generated JSX after each change.',
    review:
      'Can you recognize the destination from the icon alone? If the mark is unfamiliar, keep the label visible.',
  },
  {
    label: 'Mobile menu',
    title: 'Who sets the icon size?',
    problem:
      'The header set a private CSS variable on the menu button. The test had an exception for that stylesheet.',
    decision: (
      <>
        The header now passes <code>size="menu"</code> to <code>IconButton</code>. Switch between
        Phone and Tablet. The icon changes size. The hit area stays the same.
      </>
    ),
    example: MobileMenu,
    before: '[data-ui="menu-trigger"] { --control-icon-size: var(--menu-mark); }',
    after: '<IconButton aria-label="Menu" size="menu">…</IconButton>',
    rule: sources.menuRule,
    test: sources.menuCheck,
    story: 'site--tour',
    action: 'Open landing page',
    source: (
      <>
        <code>npm test</code> fails if a stylesheet outside <code>button.css</code> sets{' '}
        <code>--control-icon-size</code>.
      </>
    ),
    browser: 'Change the icon token, reopen the menu and measure the glyph and button separately.',
    review:
      'Check the right edge against the page margin. Open the menu and press Escape. Can you see where focus returns?',
  },
  {
    label: 'Agent avatar',
    title: 'The list avatar ignored the switch',
    problem: (
      <>
        Storybook showed an <code>active</code> switch for every avatar. It only affected speakers
        and chat participants.
      </>
    ),
    decision:
      'Start speaking, then switch to Agent list. The speaking control disappears. Switch back and the speaker starts at rest.',
    example: AgentAvatar,
    before: '<Bot agent="content" size="rail" active={false} />',
    after: '<Bot agent="content" size="rail" />',
    rule: sources.botProps,
    test: sources.botCheck,
    story: 'product-bot--participant',
    action: 'Inspect Bot controls',
    source: (
      <>
        TypeScript rejects <code>active</code> on a list avatar, even if you pass <code>false</code>
        .
      </>
    ),
    browser: (
      <>
        Select <code>rail</code> in the Bot story. The <code>active</code> prop should disappear
        from Controls and Code. Switch back and it should be off.
      </>
    ),
    review: 'During a call, can you tell who is speaking while you read the captions?',
  },
] as const;

export function ComponentGovernance() {
  const [index, setIndex] = useState(0);
  const [showCode, setShowCode] = useState(false);
  const change = cases[index];
  const Example = change.example;
  return (
    <main className="kit governance">
      <header className="kit-heading">
        <h1>Component governance</h1>
        <p>
          Try three fixes from Luma. Each example links to the rule, the browser test and the
          original pull request.
        </p>
      </header>
      <ViewSwitcher
        variant="filter"
        label="Component case"
        items={cases.map((item) => item.label)}
        selected={change.label}
        onSelect={(_, i) => setIndex(i)}
      />
      <section className="review-pair ownership-case" aria-label={change.label}>
        <div className="review-inputs">
          <h2 aria-live="polite">{change.title}</h2>
          <p>{change.problem}</p>
          <p>{change.decision}</p>
          <div className="kit-line">
            <Button
              label={showCode ? 'Hide code' : 'Show code'}
              size="sm"
              variant="secondary"
              aria-expanded={showCode}
              aria-controls="case-diff"
              onPress={() => setShowCode((visible) => !visible)}
            />
            <Link {...storyLink(change.story)} label={change.action} />
          </div>
        </div>
        <div id="case-diff" className="ownership-diff" hidden={!showCode}>
          <div>
            Previous approach<code>{change.before}</code>
          </div>
          <div>
            Shipped change<code>{change.after}</code>
          </div>
        </div>
        <Example />
      </section>
      <section className="review-checks">
        <h2>How to verify the fix</h2>
        <ol className="ownership-path">
          <li>
            <h3>Static checks</h3>
            <p>{change.source}</p>
            <Link kind="external" href={change.rule} label="View the rule" />
          </li>
          <li>
            <h3>Playwright</h3>
            <p>{change.browser}</p>
            <Link kind="external" href={change.test} label="View the test" />
          </li>
          <li>
            <h3>Manual review</h3>
            <p>{change.review}</p>
            <Link kind="external" href={sources.componentReview} label="Review PR #12" />
          </li>
        </ol>
        <p>
          All four GitHub jobs must pass. The PR preview lets you check the interaction yourself.
        </p>
        <div className="kit-line">
          <Link {...storyLink('governance--ci')} label="CI and merge checks" />
          <Link kind="external" href={sources.componentRun} label="CI results for PR #12" />
        </div>
      </section>
    </main>
  );
}
