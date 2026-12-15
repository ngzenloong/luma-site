import type { Meta, StoryObj } from '@storybook/react-vite';
import { storyLink } from '../../.storybook/links';
import { Link } from '../ui/link/Link';
import { BrandText } from '../ui/Wordmark';
import { LightPrint } from '../rendering/light-forms/LightPrint';
import { forms } from '../rendering/light-forms/light-forms';
import './overview.css';

const meta = { title: 'Overview', parameters: { controls: { disable: true } } } satisfies Meta;
export default meta;

const sections = [
  {
    name: 'Brand',
    description: 'See how light gives each voice a recognizable shape and a way to respond.',
    links: [
      ['Design intent', 'foundations-brand--identity'],
      ['Drawing with light', 'foundations-brand--agent-signatures'],
      ['Art references', 'foundations-brand--studies'],
    ],
  },
  {
    name: 'Experiences',
    description: 'Follow a feature from the brief to the pull request. Open any stage on its own.',
    links: [
      ['Team chat', 'product-workbench--team-chat'],
      ['Interactive preview', 'product-workbench--preview'],
      ['Review changes', 'product-workbench--pull-request'],
    ],
  },
  {
    name: 'Agent workflow',
    description:
      'Download the briefs I give coding agents for layout and light, or try editing the page copy.',
    links: [
      ['Spatial composition', 'skills--spatial-composition'],
      ['Light forms', 'skills--luma-light-forms'],
      ['Copy editor', 'content--editor'],
    ],
  },
  {
    name: 'Governance',
    description: 'Try a component fix, read the regression test and see what can block a merge.',
    links: [
      ['Component governance', 'governance--components'],
      ['How changes ship', 'governance--review'],
      ['Test a spacing rule', 'governance--spacing'],
      ['CI and merge checks', 'governance--ci'],
      ['Site quality', 'governance-site-quality--site-quality'],
    ],
  },
  {
    name: 'Foundations',
    description:
      'Resize the page to see where the grid changes. Follow the light from one chapter to the next.',
    links: [
      ['Resize the grid', 'foundations--grid'],
      ['Chapter transitions', 'foundations-brand--rhythm'],
      ['Explore motion', 'foundations-motion--easing-curves'],
    ],
  },
  {
    name: 'Components',
    description: 'Compare a large link on the website with a compact button in the workspace.',
    links: [
      ['Across surfaces', 'brand-surfaces--across-surfaces'],
      ['Button', 'components-button--primary'],
      ['Link', 'components-link--external'],
    ],
  },
  {
    name: 'Patterns',
    description: 'Choose a gesture and watch the plan, the hint and the light change together.',
    links: [
      ['Plan answers', 'components-field--plan-answers'],
      ['Command line', 'components-field--terminal'],
    ],
  },
] as const;

export const Overview: StoryObj<typeof meta> = {
  render: () => (
    <main className="kit system-overview">
      <header>
        <h1>
          <BrandText variant="masthead" animate /> Design system
        </h1>
        <div className="kit-line">
          <Link {...storyLink('site--tour')} label="View landing page" />
          <Link {...storyLink('foundations-brand--experience-design')} label="Why this layout?" />
          <Link
            {...storyLink('brand-surfaces--across-surfaces')}
            label="Compare site and product"
          />
        </div>
      </header>
      <div className="system-intro">
        <h2>Can light show attention?</h2>
        <p>
          I designed a landing page for a fictional AI coding tool. Light gives each agent a voice
          in the demo. On the page, it steps back so you can follow the work.
        </p>
      </div>
      <div className="system-lights">
        {forms.map(({ agent, name }) => (
          <figure key={agent}>
            <LightPrint agent={agent} />
            <figcaption>{name}</figcaption>
          </figure>
        ))}
      </div>
      <nav aria-label="Design system">
        {sections.map(({ name, description, links }) => (
          <section key={name}>
            <h2>{name}</h2>
            <p>{description}</p>
            <ul>
              {links.map(([label, id]) => (
                <li key={id}>
                  <Link {...storyLink(id)} label={label} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </nav>
    </main>
  ),
};
