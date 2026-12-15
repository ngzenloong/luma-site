import type { Meta, StoryObj } from '@storybook/react-vite';
import { homeUrl, openingBudget, shareAlt, sharePath } from '../../app/site';
import { meta as copy } from '../../content/landing.json';
import { Link } from '../../ui/link/Link';
import { sources, storyLink } from '../../../.storybook/links';
import './governance.css';

const meta = {
  title: 'Governance/Site quality',
  parameters: { controls: { disable: true } },
} satisfies Meta;
export default meta;

export const SiteQuality: StoryObj<typeof meta> = {
  name: 'Site quality',
  render: () => (
    <main className="kit governance">
      <header className="kit-heading">
        <h1>Before the first click</h1>
        <p>
          This is the image and copy a shared link can show. CI checks what reaches the browser
          before the interactive demo loads.
        </p>
      </header>
      <section className="review-pair">
        <img src={'./' + sharePath} alt={shareAlt} width="1200" height="630" />
        <div className="review-inputs">
          <h2>{copy.title}</h2>
          <p>{copy.description}</p>
          <div className="kit-line">
            <Link kind="external" href={homeUrl + 'sitemap.xml'} label="Sitemap" />
            <Link kind="external" href={homeUrl + 'robots.txt'} label="Crawler rules" />
          </div>
        </div>
      </section>
      <section className="review-checks">
        <h2>What a reviewer can verify</h2>
        <dl>
          <div>
            <dt>Search and sharing</dt>
            <dd>
              Both the landing page and design system have public URLs. The story frames stay out of
              search. CI reads the HTML before JavaScript runs and checks the canonical links,
              structured data and share image. The final crop depends on the social app.
            </dd>
          </div>
          <div>
            <dt>Keyboard and touch</dt>
            <dd>
              Press Tab, then Enter to skip the tour. Open the workspace and press Escape to check
              where focus returns. CI checks target sizes, landmarks and reduced motion. Listen to
              the conversation with a screen reader to judge the reading order.
            </dd>
          </div>
          <div>
            <dt>First load</dt>
            <dd>
              The heading arrives in HTML. The browser loads its fonts alongside the workspace. CI
              enforces the download limits below. A real device still tells you how quickly the page
              responds.
            </dd>
          </div>
        </dl>
      </section>
      <section className="review-inputs">
        <h2>First load limits</h2>
        <dl className="budget-values">
          <div>
            <dt>Scripts, gzip</dt>
            <dd>{openingBudget.scripts} KiB</dd>
          </div>
          <div>
            <dt>Styles, gzip</dt>
            <dd>{openingBudget.styles} KiB</dd>
          </div>
          <div>
            <dt>Preloaded fonts</dt>
            <dd>{openingBudget.priorityFonts} KiB</dd>
          </div>
        </dl>
        <div className="kit-line">
          <Link {...storyLink('site--tour')} label="Try the landing page" />
          <Link kind="external" href={sources.verification} label="Check the latest run" />
        </div>
      </section>
    </main>
  ),
};
