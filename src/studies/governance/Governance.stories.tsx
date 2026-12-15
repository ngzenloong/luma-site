import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { sources, storyLink } from '../../../.storybook/links';
import { LightPrint } from '../../rendering/light-forms/LightPrint';
import { Link } from '../../ui/link/Link';
import { ViewSwitcher } from '../../ui/view-switcher/ViewSwitcher';
import { SpacingRules } from './SpacingRules';
import { CopyValidation } from './CopyValidation';
import { ComponentGovernance } from './ComponentGovernance';
import { CiGuide } from './CiGuide';
import { ChatVerification } from './ChatVerification';
import './governance.css';

const meta = {
  title: 'Governance',
  parameters: { controls: { disable: true } },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const proposals = [
  {
    subject: 'Variants',
    agent: 'design',
    request: '“Show just the LinkedIn icon.”',
    response: (
      <>
        Use <code>Link</code> with <code>variant="icon"</code>. Switching back to text should
        preserve the URL and accessible name. Playwright tests both directions in the same tab.
      </>
    ),
    label: 'Try the link and see the test',
    story: 'governance--components',
  },
  {
    subject: 'TypeScript',
    agent: 'engineering',
    request: '“Make this button smaller.”',
    response: (
      <>
        Pass <code>size="sm"</code> to <code>Button</code>. TypeScript rejects <code>style</code>{' '}
        and <code>className</code> on the component.
      </>
    ),
    label: 'Try button sizes',
    story: 'components-button--primary',
  },
  {
    subject: 'Lint',
    agent: 'security',
    request: '“Open the workspace on click.”',
    response: (
      <>
        The workspace already imports <code>Button</code>. Oxlint catches the circular import if{' '}
        <code>Button</code> imports the workspace. Pass the click handler through{' '}
        <code>onPress</code>.
      </>
    ),
    label: 'Inspect the Try luma button',
    story: 'components-button--service',
  },
  {
    subject: 'Spacing',
    agent: 'design',
    request: '“Match the gap to the icon size.”',
    response: (
      <>
        Two tokens can have the same value. If <code>gap</code> uses an icon token, resizing the
        icon also changes the gap. CI flags that dependency.
      </>
    ),
    label: 'Test the spacing rule',
    story: 'governance--spacing',
  },
  {
    subject: 'Copy',
    agent: 'content',
    request: '“Make the headline more descriptive.”',
    response:
      'The editor and build use the same Zod schema. A long headline can fail validation. A valid one can still wrap badly on a phone.',
    label: 'Edit a draft',
    story: 'governance--copy',
  },
  {
    subject: 'Chat',
    agent: 'qa',
    request: '“Keep the conversation moving while I type.”',
    response:
      'Playwright sends one message and types a second. When the demo loops, the first message should appear once and the draft should stay in the input.',
    label: 'Try the chat check',
    story: 'governance--chat',
  },
] as const;

function ReviewGuide() {
  const [index, setIndex] = useState(0);
  const proposal = proposals[index];
  return (
    <main className="kit governance">
      <header className="kit-heading">
        <h1>How changes ship</h1>
        <p>
          The landing page and the demo share React components. Pick a change to see where to make
          it and which check would catch a mistake.
        </p>
      </header>
      <ViewSwitcher
        variant="filter"
        label="Change request"
        items={proposals.map((item) => item.subject)}
        selected={proposal.subject}
        onSelect={(_, i) => setIndex(i)}
      />
      <section className="review-request" aria-live="polite">
        <div className="review-form">
          <LightPrint agent={proposal.agent} />
        </div>
        <div>
          <h2>{proposal.request}</h2>
          <p>{proposal.response}</p>
          <Link {...storyLink(proposal.story)} label={proposal.label} />
        </div>
      </section>
      <section className="review-checks">
        <h2>Where should the code go?</h2>
        <dl>
          <div>
            <dt>Page layout</dt>
            <dd>
              The header positions the menu button. It leaves the icon size and hit area to{' '}
              <code>IconButton</code>.
            </dd>
          </div>
          <div>
            <dt>Shared component</dt>
            <dd>
              Reuse a prop first. Add a variant when the same action needs a different appearance,
              like a text link that shows only an icon.
            </dd>
          </div>
          <div>
            <dt>Feature</dt>
            <dd>
              Only the developer tools need file, checkpoint and task rows. Their{' '}
              <code>ToolRow</code> lives with those tools.
            </dd>
          </div>
        </dl>
        <Link {...storyLink('governance--components')} label="Component governance" />
      </section>
      <section className="review-checks">
        <h2>How I review a change from an agent</h2>
        <p>
          I give the agent the exact steps that failed. For the LinkedIn bug, that meant switching
          from text to icon and back in the same tab. A screenshot of each state would miss the bug.
        </p>
        <p>
          Once the regression test passes, I try the change in the PR preview with a keyboard and on
          a narrow screen.
        </p>
        <div className="kit-line">
          <Link {...storyLink('governance--ci')} label="CI and merge checks" />
          <Link kind="external" href={sources.verification} label="See runs on GitHub" />
        </div>
      </section>
    </main>
  );
}

export const Review: Story = { name: 'How changes ship', render: () => <ReviewGuide /> };
export const Components: Story = {
  name: 'Component governance',
  render: () => <ComponentGovernance />,
};
export const Ci: Story = { name: 'CI and merge checks', render: () => <CiGuide /> };
export const Spacing: Story = { name: 'Spacing rules', render: () => <SpacingRules /> };
export const Copy: Story = { name: 'Copy validation', render: () => <CopyValidation /> };
export const Chat: Story = { name: 'Chat verification', render: () => <ChatVerification /> };
