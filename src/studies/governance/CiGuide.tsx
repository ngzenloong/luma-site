import { sources, storyLink } from '../../../.storybook/links';
import { Link } from '../../ui/link/Link';

export function CiGuide() {
  return (
    <main className="kit governance">
      <header className="kit-heading">
        <h1>CI and merge checks</h1>
        <p>
          Every PR runs four parallel jobs. Each installs dependencies, checks the source and builds
          the site and Storybook. Only the Playwright tests split across jobs.
        </p>
        <div className="kit-line">
          <Link kind="external" href={sources.verification} label="GitHub Actions" />
          <Link kind="external" href={sources.workflow} label="Workflow YAML" />
        </div>
      </header>
      <section className="review-checks">
        <h2>What runs in every job</h2>
        <dl>
          <div>
            <dt>Files and downloads</dt>
            <dd>
              Fail if Git tracks a file that matches <code>.gitignore</code> or a skill ZIP differs
              from its source directory.
            </dd>
          </div>
          <div>
            <dt>
              Install <code>npm ci</code>
            </dt>
            <dd>
              Install the versions in <code>package-lock.json</code> on Ubuntu with Node 22.
            </dd>
          </div>
          <div>
            <dt>
              Lint and format <code>npm run lint</code>
              <code>npm run format:check</code>
            </dt>
            <dd>
              Oxlint checks React Hook usage, missing dependencies, self-imports and circular
              imports. Warnings fail the job. Prettier checks formatting.
            </dd>
          </div>
          <div>
            <dt>
              Unit and design system tests <code>npm test</code>
            </dt>
            <dd>
              Trace spacing tokens through aliases. Reject private CSS overrides and single-option
              radio controls in Storybook. Also test copy validation, scroll calculations and
              playback.
            </dd>
          </div>
          <div>
            <dt>
              Type check and build <code>npm run build</code>
            </dt>
            <dd>
              TypeScript checks component props. The system tests also check props passed with JSX
              spreads. The build validates the page copy, generates the landing page HTML and builds
              Storybook.
            </dd>
          </div>
        </dl>
      </section>
      <section className="review-checks">
        <h2>What Playwright tests in Chrome</h2>
        <p>
          “Chrome tests (2/4)” runs the second group of tests with one worker. If it fails, the
          other groups keep running. To run all groups locally, run{' '}
          <code>npm run test:browser</code> after the build.
        </p>
        <dl>
          <div>
            <dt>HTML and page size</dt>
            <dd>
              With JavaScript off, check the headline, metadata, sitemap and robots.txt. On a
              separate page load, measure scripts, styles and fonts against the{' '}
              <Link {...storyLink('governance-site-quality--site-quality')} label="size limits" />.
            </dd>
          </div>
          <div>
            <dt>Stale Storybook tabs</dt>
            <dd>
              Simulate a missing JS chunk. If a new build exists, reload the selected story once. If
              the build is unchanged, show the error and stop retrying.
            </dd>
          </div>
          <div>
            <dt>Shared components</dt>
            <dd>
              Open every story and check internal links. Compare controls with the live page. Switch
              Link from text to icon and back. Its URL and accessible name must stay the same.
            </dd>
          </div>
          <div>
            <dt>Scroll and navigation</dt>
            <dd>
              Jump from Review to Plan, then scroll. The active chapter, progress bar and workspace
              must match the page’s scroll position, even after a resize.
            </dd>
          </div>
          <div>
            <dt>Workspace and editor</dt>
            <dd>
              Check that playback preserves drafts and that plan changes reach the preview, code and
              review. Test CLI commands, file search, draft recovery and conflicting saves.
            </dd>
          </div>
          <div>
            <dt>Rendering</dt>
            <dd>
              Check that pointer movement changes the output in WebGL, Canvas 2D and SVG. Disable
              WebGL and verify that the fallback keeps the selected plan.
            </dd>
          </div>
          <div>
            <dt>Accessibility</dt>
            <dd>
              Test keyboard focus, touch targets and reduced motion. Run axe on the landing page and
              selected stories, including the overview and code diff.
            </dd>
          </div>
        </dl>
        <div className="kit-line">
          <Link {...storyLink('governance--components')} label="Component governance" />
          <Link {...storyLink('governance--chat')} label="Test a chat draft" />
          <Link {...storyLink('brand-surfaces--across-surfaces')} label="Compare shared controls" />
        </div>
      </section>
      <section className="review-checks">
        <h2>Reviewing a pull request</h2>
        <dl>
          <div>
            <dt>Find a failure</dt>
            <dd>
              Open the failed job in GitHub Actions. Expand the suite in the run summary to find the
              test. If Chrome never started, check the first failed step.
            </dd>
          </div>
          <div>
            <dt>Inspect a failed test</dt>
            <dd>
              A failed Chrome test also produces a trace. Download the trace artifact from the job
              summary, unzip it and run <code>npx playwright show-trace path/to/trace.zip</code>{' '}
              locally.
            </dd>
          </div>
          <div>
            <dt>Visual review</dt>
            <dd>
              GitHub keeps screenshots and traces for seven days. Compare phone, tablet and desktop
              layouts. Use the Vercel preview to check focus, spacing and interrupted transitions.
            </dd>
          </div>
          <div>
            <dt>Merge into main</dt>
            <dd>
              Update the branch, resolve all review threads and pass all four jobs on the latest
              commit. These rules apply to admins too. GitHub blocks force pushes and deletion of
              main.
            </dd>
          </div>
        </dl>
        <p>A new push cancels the previous PR run. After merge, CI runs again on main.</p>
      </section>
    </main>
  );
}
