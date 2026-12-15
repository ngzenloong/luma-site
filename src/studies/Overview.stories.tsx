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
    description: 'A silhouette identifies a speaker. How it moves tells you it’s listening.',
    links: [
      ['Design intent', 'foundations-brand--identity'],
      ['Drawing with light', 'foundations-brand--agent-signatures'],
    ],
  },
  {
    name: 'Experiences',
    description:
      'Compare the chapter gallery, the tool grid and the closing call on the live page.',
    links: [
      ['One thing at a time', 'foundations-brand--experience-design'],
      ['Reading rhythm', 'foundations-brand--rhythm'],
      ['Inside the demo', 'product-workbench--team-chat'],
    ],
  },
  {
    name: 'Agent workflow',
    description: 'Read the instructions I give a coding agent for layout and light.',
    links: [
      ['Spatial composition', 'skills--spatial-composition'],
      ['Light forms', 'skills--luma-light-forms'],
      ['Copy editor', 'content--editor'],
    ],
  },
  {
    name: 'Governance',
    description: 'Two gaps can look identical. Change the icon size to find out which one holds.',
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
    description: 'See how Try luma fits into the header, the mobile menu and a reply.',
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
          <Link {...storyLink('foundations-brand--experience-design')} label="Why this layout?" />
          <Link {...storyLink('site--tour')} label="View landing page" />
        </div>
      </header>
      <div className="system-intro">
        <h2>Can light show attention?</h2>
        <p>
          When a light leans toward my pointer, I get the feeling something has noticed me. On
          luma’s landing page, I also had to decide when that light should recede so I could follow
          the demo.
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
