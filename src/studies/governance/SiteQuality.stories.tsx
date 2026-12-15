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
        <h1>SEO, accessibility and page size</h1>
        <p>
          This preview uses the landing page’s Open Graph image, title and description. CI reads
          them from the initial HTML with JavaScript disabled.
        </p>
      </header>
      <section className="review-pair">
        <img src={'./' + sharePath} alt={shareAlt} width="1200" height="630" />
        <div className="review-inputs">
          <h2>{copy.title}</h2>
          <p>{copy.description}</p>
          <div className="kit-line">
            <Link kind="external" href={homeUrl + 'sitemap.xml'} label="Sitemap" />
            <Link kind="external" href={homeUrl + 'robots.txt'} label="robots.txt" />
          </div>
        </div>
      </section>
      <section className="review-checks">
        <h2>What CI checks</h2>
        <dl>
          <div>
            <dt>Search</dt>
            <dd>
              The sitemap lists the landing page and Storybook. Playwright checks their canonical
              URLs, the landing page’s JSON-LD and the <code>noindex</code> tag on Storybook’s
              iframe.
            </dd>
          </div>
          <div>
            <dt>Link previews</dt>
            <dd>
              Both pages must reference the same 1200 × 630 PNG. The test checks Open Graph tags,
              image alt text and the Twitter card type. Check the crop in the app where you share
              the link.
            </dd>
          </div>
          <div>
            <dt>Accessibility</dt>
            <dd>
              Playwright tests keyboard navigation, touch targets and reduced motion. Axe checks
              selected screens. In the preview, press Escape to close the workspace and check where
              focus returns. Use a screen reader to check the order of chat messages.
            </dd>
          </div>
        </dl>
      </section>
      <section className="review-inputs">
        <h2>First load size limits</h2>
        <p>
          Playwright records scripts and styles until the chat input appears. CI measures their gzip
          sizes and counts preloaded font bytes separately. Exceeding any limit fails the test.
        </p>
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
          <Link kind="external" href={sources.verification} label="GitHub Actions" />
        </div>
      </section>
    </main>
  ),
};
