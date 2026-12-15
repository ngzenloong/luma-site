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
    description: 'Shape, color and timing let a voice feel familiar before you read its name.',
    links: [
      ['Design intent', 'foundations-brand--identity'],
      ['Drawing with light', 'foundations-brand--agent-signatures'],
    ],
  },
  {
    name: 'Experiences',
    description: 'Follow a brief into the workspace. Change a decision and inspect the result.',
    links: [
      ['Team chat', 'product-workbench--team-chat'],
      ['Review a change', 'product-workbench--pull-request'],
    ],
  },
  {
    name: 'Agent workflow',
    description: 'Give an agent repeatable design instructions, then try an edit.',
    links: [
      ['Spatial composition', 'skills--spatial-composition'],
      ['Light forms', 'skills--luma-light-forms'],
      ['Copy editor', 'content--editor'],
    ],
  },
  {
    name: 'Governance',
    description:
      'Try a change that looks right but fails a rule. See what still needs human review.',
    links: [
      ['Guardrails', 'governance--review'],
      ['CI and merge checks', 'governance--ci'],
      ['Site quality', 'governance-site-quality--site-quality'],
    ],
  },
  {
    name: 'Foundations',
    description: 'See how the same grid becomes a pinned tour or a continuous page.',
    links: [
      ['Resize the grid', 'foundations--grid'],
      ['Explore motion', 'foundations-motion--easing-curves'],
    ],
  },
  {
    name: 'Components',
    description:
      'Compare how the site and the product use the same controls at different densities.',
    links: [
      ['Across surfaces', 'brand-surfaces--across-surfaces'],
      ['Button', 'components-button--primary'],
      ['Link', 'components-link--external'],
    ],
  },
  {
    name: 'Patterns',
    description: 'Trace a choice through the plan, the files and the drawing.',
    links: [
      ['Agent handoff', 'components-field--plan-answers'],
      ['Command line', 'components-field--terminal'],
    ],
  },
] as const;

export const Overview: StoryObj<typeof meta> = {
  render: () => (
    <main className="kit system-overview">
      <header>
        <h1>
          <BrandText animate /> Design system
        </h1>
        <div className="kit-line">
          <Link {...storyLink('governance--review')} label="Guardrails" />
          <Link {...storyLink('site--tour')} label="Try the demo" />
        </div>
      </header>
      <div className="system-intro">
        <h2>Can light show attention?</h2>
        <p>
          I wanted intelligence to feel present without giving it a face. A light leans toward your
          pointer, then takes a moment to settle. That response became the starting point for luma’s
          identity, its website and the interface inside it.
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
