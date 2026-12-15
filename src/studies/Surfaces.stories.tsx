import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { overviewHref, storyLink } from '../../.storybook/links';
import copy from '../content/landing.json';
import { checkStatuses } from '../demo/check-status';
import type { AgentId } from '../demo/gallery';
import { call } from '../demo/team-call';
import { galleryFiles } from '../demo/gallery-files';
import { Invitation } from '../landing/Invitation';
import { Bot } from '../rendering/light-forms/Bot';
import { forms } from '../rendering/light-forms/light-forms';
import { Button } from '../ui/button/Button';
import { Link } from '../ui/link/Link';
import { Status } from '../ui/status/Status';
import { ViewSwitcher } from '../ui/view-switcher/ViewSwitcher';
import { Author, Faces } from '../workspace/conversation/Conversation';
import { GuestProject } from '../workspace/GuestProject';
import { CheckList } from '../workspace/output/Checks';
import { demoButtons, useDemoAction, useDrawCheck, useProject } from '../workspace/Project';
import './surfaces.css';

const meta = {
  id: 'brand-surfaces',
  title: 'Brand/Across surfaces',
  parameters: { controls: { disable: true } },
} satisfies Meta;
export default meta;

function Review() {
  const project = useProject();
  useDrawCheck(project.plan, true);
  return (
    <div className="test-run">
      <div className="test-meta">
        <span>Living Light · Demo PR</span>
        <Status {...checkStatuses[project.checkStatus]} />
      </div>
      <CheckList plan={project.plan} files={galleryFiles(project.plan)} pr onRun={project.rerun} />
    </div>
  );
}

// Inspect the control in each live example, including when its size changes.
function Readout({ host }: { host: RefObject<HTMLDivElement | null> }) {
  const [size, setSize] = useState('');
  useEffect(() => {
    const primary = host.current?.querySelector<HTMLElement>('[data-variant="primary"]');
    if (!primary) return;
    const observer = new ResizeObserver(() => {
      const style = getComputedStyle(primary);
      setSize(
        [
          primary.tagName === 'A' ? 'Link' : 'Button',
          primary.dataset.size,
          style.height + ' high',
          style.fontSize + ' label',
        ].join(' · '),
      );
    });
    observer.observe(primary);
    return () => observer.disconnect();
  }, [host]);
  return <span className="surface-readout">{size}</span>;
}

const scales = ['Auto', 'Desktop', 'Tablet', 'Phone'] as const;

function ActionPair() {
  const [scale, setScale] = useState<(typeof scales)[number]>('Auto');
  const [inspect, setInspect] = useState(false);
  const page = useRef<HTMLDivElement>(null);
  const review = useRef<HTMLDivElement>(null);
  return (
    <section aria-label="Compare actions">
      <div className="scale-picker">
        <span>Control scale</span>
        <ViewSwitcher
          label="Control scale"
          variant="filter"
          items={scales}
          selected={scale}
          onSelect={setScale}
        />
      </div>
      <div
        className="surface-pair"
        data-control-scale={scale === 'Auto' ? undefined : scale.toLowerCase()}
      >
        <figure>
          <figcaption>
            Landing page <Readout host={page} />
          </figcaption>
          <div className="surface-invitation" ref={page}>
            <Invitation frame={page} heading={copy.access.heading} systemHref={overviewHref} />
          </div>
          <p>Both links open a new tab. The white fill draws the eye to the design system first.</p>
          <Link {...storyLink('components-link--external')} label="Explore link styles" />
        </figure>
        <figure>
          <figcaption>
            Workspace <Readout host={review} />
          </figcaption>
          <div className="surface-review" ref={review}>
            <Review />
          </div>
          <p>
            Compact buttons leave room for the results. Run the checks again and notice when
            approval becomes available.
          </p>
          <Link {...storyLink('product-workbench--pull-request')} label="Open the full review" />
        </figure>
      </div>
      <div className="surface-inspect">
        <Button
          size="sm"
          variant="secondary"
          label={inspect ? 'Hide shared tokens' : 'Inspect shared tokens'}
          aria-expanded={inspect}
          aria-controls="surface-tokens"
          onPress={() => setInspect(!inspect)}
        />
        <div id="surface-tokens" hidden={!inspect}>
          <p>
            Both pairs use <code>--ink</code> for the primary fill, <code>--soft</code> for the
            secondary fill and <code>--radius</code> for the corners. The heights above come from
            the rendered controls.
          </p>
          <div className="kit-line">
            <Link {...storyLink('components-button--primary')} label="Button controls" />
            <Link {...storyLink('foundations--space-and-shape')} label="Spacing and corners" />
            <Link {...storyLink('foundations--typography')} label="Type in context" />
          </div>
        </div>
      </div>
    </section>
  );
}

const placements = [
  ['header', 'Header', 'The dot shows that the service is running.'],
  ['menu', 'Phone menu', 'The menu uses the large service button.'],
  ['reply', 'Chat reply', 'An inline action keeps the reply easy to read.'],
] as const;

function Entrances() {
  const action = useDemoAction();
  if (!action) return null;
  return (
    <section className="surface-continuity">
      <h2>Three ways back to one draft</h2>
      <p>
        Start a message from the header. Close the workspace, then reopen it from the reply. Your
        draft stays with the project.
      </p>
      <div className="surface-actions">
        {placements.map(([place, title, note]) => (
          <figure key={place}>
            <figcaption>{title}</figcaption>
            <div>
              <Button {...action} {...demoButtons[place]} />
            </div>
            <p>{note}</p>
          </figure>
        ))}
      </div>
      <Link {...storyLink('components-button--service')} label="Inspect the service variant" />
    </section>
  );
}

function Signature() {
  const [agent, select] = useState<AgentId>('design');
  const form = forms.find((shape) => shape.agent === agent)!;
  const speech = call.find((line) => line.by === agent)!;
  return (
    <section className="surface-continuity">
      <h2>The same voice at three sizes</h2>
      <p>
        Pick an agent from the list. Follow the shape into the team call and look for it beside the
        speaker’s words.
      </p>
      <div className="surface-forms instance">
        <Faces hero active={agent} selected={agent} select={select} />
        <figure>
          <div className="call-light">
            <Bot agent={agent} size="speaker" active />
          </div>
          <figcaption>Team call · {form.name}</figcaption>
        </figure>
        <div className="entry" aria-live="polite">
          <Author by={agent} />
          <p>{speech.line}</p>
        </div>
      </div>
      <Link
        {...storyLink('foundations-brand--agent-signatures')}
        label="See how the shapes are drawn"
      />
    </section>
  );
}

export const AcrossSurfaces: StoryObj<typeof meta> = {
  name: 'Across surfaces',
  render: () => (
    <main className="kit surfaces">
      <header className="kit-heading">
        <h1>One system, two interfaces</h1>
        <p>
          On the landing page, a link opens the design system. In the workspace, a button approves a
          change. Change the control scale to see how links and buttons share a visual hierarchy.
        </p>
      </header>
      <GuestProject copy={copy}>
        <ActionPair />
        <Entrances />
      </GuestProject>
      <Signature />
    </main>
  ),
};
