import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { sources, storyLink } from '../../../.storybook/links';
import { LightPrint } from '../../rendering/light-forms/LightPrint';
import { Link } from '../../ui/link/Link';
import { ViewSwitcher } from '../../ui/view-switcher/ViewSwitcher';
import { SpacingRules } from './SpacingRules';
import { CopyValidation } from './CopyValidation';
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
    subject: 'Types',
    agent: 'engineering',
    request: '“Give this button a custom style.”',
    response:
      'Button rejects an inline style at type-check time. Choose a shared variant and size, or review the missing use case in Button itself.',
    label: 'Inspect the button API',
    story: 'components-button--primary',
  },
  {
    subject: 'Variants',
    agent: 'design',
    request: '“Use just the LinkedIn mark in the footer.”',
    response:
      'The destination stays a link. The icon changes its appearance. Choose icon, then text in the same story. The label and URL must survive both changes, and Code must drop the icon and alignment when you return to text.',
    label: 'Switch link variants',
    story: 'components-link--external',
  },
  {
    subject: 'Lint',
    agent: 'security',
    request: '“Let Button open the workspace itself.”',
    response:
      'The workspace imports Button. Importing the workspace back into Button creates a cycle that Oxlint catches. Pass the action through onPress instead.',
    label: 'See the service button',
    story: 'components-button--service',
  },
  {
    subject: 'Spacing',
    agent: 'design',
    request: '“Match the gap to the icon size.”',
    response:
      'A gap tied to icon size grows with the icon. The spacing rule flags that dependency even when the two values happen to match.',
    label: 'Test the spacing rule',
    story: 'governance--spacing',
  },
  {
    subject: 'Copy',
    agent: 'content',
    request: '“Make the headline more descriptive.”',
    response:
      'The content schema rejects a line that exceeds its budget. A reviewer still has to decide whether the shorter version reads well.',
    label: 'Edit a draft',
    story: 'governance--copy',
  },
  {
    subject: 'Chat',
    agent: 'qa',
    request: '“Keep the conversation moving while I type.”',
    response:
      'Playwright sends a message, then starts another. After a full playback loop, the first message must appear exactly once and the second must still be in the composer.',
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
          A small request to a coding agent can affect every screen. Pick a request to see the risk,
          the check that catches it and a working example.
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
        <h2>Where a change belongs</h2>
        <p>
          The page places the control. The component owns its appearance and interaction. Start with
          an existing size or variant. Add a variant when the same action needs a distinct
          presentation, like the menu trigger. Keep task-specific choices, such as file and
          checkpoint rows, together in their tool.
        </p>
        <p>
          When the action itself changes, check the semantics. Opening a profile needs a link.
          Opening the chapter menu needs a button. They can share a hit area and still behave
          differently.
        </p>
        <Link {...storyLink('brand-surfaces--across-surfaces')} label="Compare the live controls" />
      </section>
      <section className="review-checks">
        <h2>Reading a pull request</h2>
        <p>
          Four required checks run in parallel. Each verifies the source and builds both the landing
          page and Storybook. Only the Chrome cases are divided among them.
        </p>
        <p>
          If a check fails, I give the agent the failing case and the behavior to preserve. Once the
          fix passes, I use the preview to judge what a test can miss, like a sudden flash as a
          chapter changes.
        </p>
        <div className="kit-line">
          <Link {...storyLink('governance--ci')} label="Walk through every check" />
          <Link kind="external" href={sources.verification} label="See runs on GitHub" />
        </div>
      </section>
    </main>
  );
}

export const Review: Story = { name: 'How changes ship', render: () => <ReviewGuide /> };
export const Ci: Story = { name: 'CI and merge checks', render: () => <CiGuide /> };
export const Spacing: Story = { name: 'Spacing rules', render: () => <SpacingRules /> };
export const Copy: Story = { name: 'Copy validation', render: () => <CopyValidation /> };
export const Chat: Story = { name: 'Chat verification', render: () => <ChatVerification /> };
