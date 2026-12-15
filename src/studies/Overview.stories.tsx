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
    description: 'How light gives each agent a voice.',
    links: [
      ['Identity', 'foundations-brand--identity'],
      ['Agent signatures', 'foundations-brand--agent-signatures'],
      ['Studies in light and space', 'foundations-brand--studies'],
      ['Experience design', 'foundations-brand--experience-design'],
      ['Reading rhythm', 'foundations-brand--rhythm'],
    ],
  },
  {
    name: 'Foundations',
    description: 'The rules behind the page and the product.',
    links: [
      ['Grid', 'foundations--grid'],
      ['Color', 'foundations--color'],
      ['Typography', 'foundations--typography'],
      ['Space and shape', 'foundations--space-and-shape'],
      ['Responsive scale', 'foundations-responsive-scale--desktop'],
      ['Motion', 'foundations-motion--easing-curves'],
    ],
  },
  {
    name: 'Components',
    description: 'Inspect a control, change its props and try it.',
    links: [
      ['Button', 'components-button--primary'],
      ['Link', 'components-link--external'],
      ['Choice', 'components-choice--text'],
      ['Slider', 'components-slider--percentage'],
      ['Text field', 'components-text-field--labeled'],
      ['View switcher', 'components-view-switcher--selection'],
      ['Bot', 'product-bot--expressions'],
      ['Status', 'components-status--running'],
    ],
  },
  {
    name: 'Patterns',
    description: 'How controls work together to complete a task.',
    links: [
      ['Input flows', 'components-field--message'],
      ['Plan answers', 'components-field--plan-answers'],
      ['Toolbar', 'components-toolbar--workspace'],
      ['Developer tools', 'product-tools--history'],
    ],
  },
  {
    name: 'Experiences',
    description: 'Follow one brief from the first message to review.',
    links: [
      ['Landing page', 'site--tour'],
      ['Workbench', 'product-workbench--team-chat'],
      ['Landing copy', 'content--editor'],
    ],
  },
  {
    name: 'Skills',
    description: 'Design guidance you can give a coding agent.',
    links: [
      ['Spatial composition', 'skills--spatial-composition'],
      ['Light forms', 'skills--luma-light-forms'],
    ],
  },
  {
    name: 'Governance',
    description: 'See which changes CI blocks and what reviewers check by hand.',
    links: [
      ['How changes ship', 'governance--review'],
      ['CI and merge checks', 'governance--ci'],
      ['Spacing rules', 'governance--spacing'],
      ['Copy validation', 'governance--copy'],
      ['Chat verification', 'governance--chat'],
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
        <div className="system-lights" aria-hidden="true">
          {forms.map(({ agent }) => (
            <LightPrint key={agent} agent={agent} />
          ))}
        </div>
      </header>
      <nav aria-label="Design system">
        {sections.map(({ name, description, links }) => (
          <section key={name} data-section={name}>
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
