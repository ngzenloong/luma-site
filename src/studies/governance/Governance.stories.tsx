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
      'TypeScript rejects an inline style on Button. Ask the agent to use a shared variant and size. If neither fits, review the change in the component first.',
    label: 'Inspect the button API',
    story: 'components-button--primary',
  },
  {
    subject: 'Lint',
    agent: 'security',
    request: '“Let Button open the workspace itself.”',
    response:
      'The workspace already uses Button. Importing the workspace back into Button creates a cycle. Oxlint catches the circular import. Pass the action from the page through onPress.',
    label: 'See the service button',
    story: 'components-button--service',
  },
  {
    subject: 'Spacing',
    agent: 'design',
    request: '“Match the gap to the icon size.”',
    response:
      'Two tokens can look identical today. The spacing check catches a gap that would grow the next time someone enlarges an icon.',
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
          Give a coding agent a request and a behavior to preserve. Try a change below, then follow
          it through automated checks and human review.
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
        <h2>Reading a pull request</h2>
        <p>
          Four required checks run in parallel. Each verifies the source and builds both the landing
          page and Storybook. Only the Chrome cases are divided among them.
        </p>
        <p>
          If a check fails, give the agent the failing case and the behavior to preserve. Verify the
          fix on the next commit, then try it yourself in the preview.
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
