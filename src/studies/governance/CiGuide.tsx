import { sources, storyLink } from '../../../.storybook/links';
import { Link } from '../../ui/link/Link';

export function CiGuide() {
  return (
    <main className="kit governance">
      <header className="kit-heading">
        <h1>What has to pass?</h1>
        <p>
          GitHub requires all four jobs to pass on the latest commit. The branch must be up to date
          with main and every review thread must be resolved.
        </p>
        <Link kind="external" href={sources.verification} label="Open GitHub Actions" />
      </header>
      <section className="review-checks">
        <h2>Four jobs, one workflow</h2>
        <p>
          Each job runs the same checks below. Only the browser tests split into groups. “Chrome
          tests (2/4)” means the second group. If one fails, the others keep running.
        </p>
        <dl>
          <div>
            <dt>Repository and downloads</dt>
            <dd>
              CI flags ignored files committed by mistake and compares each downloadable skill with
              its source.
            </dd>
          </div>
          <div>
            <dt>
              Clean install <code>npm ci</code>
            </dt>
            <dd>
              Each job installs the locked versions on Ubuntu with Node 22. The workflow only needs
              read access to the repository.
            </dd>
          </div>
          <div>
            <dt>
              Code quality <code>npm run lint</code>
              <code>npm run format:check</code>
            </dt>
            <dd>
              Oxlint catches broken hook rules, missing hook dependencies, self-imports and import
              cycles. Warnings fail the job. Prettier checks formatting separately.
            </dd>
          </div>
          <div>
            <dt>
              System tests <code>npm test</code>
            </dt>
            <dd>
              Tests flag page styles that reach into protected component selectors or write private
              sizing variables. They also reject single-option radio controls in story definitions
              and check copy, scrolling and playback.
            </dd>
          </div>
          <div>
            <dt>
              Types and build <code>npm run build</code>
            </dt>
            <dd>
              TypeScript checks component APIs. The build validates the copy, renders the landing
              page and packages the interactive site and Storybook for the browser tests.
            </dd>
          </div>
        </dl>
      </section>
      <section className="review-checks">
        <h2>What Chrome checks</h2>
        <p>
          Each job checks that Chrome is available and runs its share of Playwright cases with one
          worker. Run the whole browser suite locally with <code>npm run test:browser</code> after
          building. These examples span the four groups.
        </p>
        <dl>
          <div>
            <dt>Page delivery</dt>
            <dd>
              Read the initial HTML with JavaScript off. Check the sitemap, crawler rules, canonical
              URLs and social card. Measure the opening scripts, styles and preloaded fonts against
              the{' '}
              <Link {...storyLink('governance-site-quality--site-quality')} label="site budgets" />.
            </dd>
          </div>
          <div>
            <dt>After a deployment</dt>
            <dd>
              Switch stories across a deployment. If a requested module disappears, the page checks
              for a new build and returns to the selected story. A missing file in the same build
              must surface an error without a reload loop.
            </dd>
          </div>
          <div>
            <dt>System parity</dt>
            <dd>
              Open every story and check its links. Compare live controls at different widths.
              Switch the external link from text to icon and back without a reload. Verify its
              accessible name, destination, available controls and generated code.
            </dd>
          </div>
          <div>
            <dt>Reading and motion</dt>
            <dd>
              Reload, follow a deep link, reverse a scroll and resize mid-transition. Check the
              menu, selected chapter and workspace against the actual scroll position.
            </dd>
          </div>
          <div>
            <dt>Workspace and editor</dt>
            <dd>
              Type through playback, change a plan and check the resulting code, preview and review.
              Try the CLI and tools. Recover a damaged draft and prevent a stale save.
            </dd>
          </div>
          <div>
            <dt>Rendering</dt>
            <dd>
              Move the pointer and check that the drawing changes in WebGL, Canvas 2D and SVG.
              Verify that a device without WebGL keeps the plan and identifies its fallback.
            </dd>
          </div>
          <div>
            <dt>Accessibility</dt>
            <dd>
              Exercise keyboard focus, touch and reduced motion. Axe scans the Plan conversation,
              embedded gallery and code diff. A reviewer still needs to try the reading order and
              judge the motion.
            </dd>
          </div>
        </dl>
        <div className="kit-line">
          <Link {...storyLink('governance--chat')} label="Test draft retention" />
          <Link {...storyLink('brand-surfaces--across-surfaces')} label="Compare shared controls" />
        </div>
      </section>
      <section className="review-checks">
        <h2>From results to merge</h2>
        <p>
          Expand a suite in the run summary to see which cases ran. If Chrome never started, look
          for the first failed step. A new commit must pass the checks again.
        </p>
        <p>
          GitHub keeps screenshots for seven days, including phone, tablet and desktop views.
          Compare them by eye. Use the separate Vercel preview to judge pacing, spacing and focus
          during an interruption.
        </p>
        <p>
          A new commit supersedes a run in progress. GitHub checks main again after merge. The same
          rules apply to admins, and main blocks force pushes and deletion.
        </p>
      </section>
    </main>
  );
}
