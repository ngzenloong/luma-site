import { sources, storyLink } from '../../../.storybook/links';
import { Link } from '../../ui/link/Link';

export function CiGuide() {
  return (
    <main className="kit governance">
      <header className="kit-heading">
        <h1>What has to pass?</h1>
        <p>
          Every pull request runs Luma verification. New commits replace an older run in progress.
          GitHub runs the checks again on pushes to main. Maintainers can also start a run by hand.
        </p>
        <Link kind="external" href={sources.verification} label="Open GitHub Actions" />
      </header>
      <section className="review-checks">
        <h2>Four jobs, one workflow</h2>
        <p>
          Read “Chrome tests (2/4)” as the second group of browser cases. All four jobs run the
          steps below before starting their group. A failure in one job leaves the others running.
        </p>
        <dl>
          <div>
            <dt>Repository and downloads</dt>
            <dd>
              CI flags tracked files that match the project’s ignore rules. It unpacks each skill
              download and compares it with its source so readers get the version they reviewed.
            </dd>
          </div>
          <div>
            <dt>
              Clean install <code>npm ci</code>
            </dt>
            <dd>
              Each job starts on Ubuntu with Node 22 and installs the versions in the lockfile. The
              workflow has read-only access to repository contents.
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
              Tests check token usage, control ownership and touch targets. They also exercise copy
              validation, recovery from conflicting edits, conversation timing, chapter positions
              and the light renderer’s motion and idle behavior.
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
        <h2>What Chrome exercises</h2>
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
            <dt>Open tabs</dt>
            <dd>
              Switch stories across a deployment. If a requested module disappears, the page checks
              for a new build and returns to the selected story. A missing file in the same build
              must surface an error without a reload loop.
            </dd>
          </div>
          <div>
            <dt>System parity</dt>
            <dd>
              Open every story, follow internal links and compare shared controls, typography,
              colors and motion with the site. Check the skill links and downloads.
            </dd>
          </div>
          <div>
            <dt>Reading and motion</dt>
            <dd>
              Reload, follow a deep link, reverse a scroll and resize mid-transition. Check the
              actual scroll position, menu, chapter labels and workspace stay together.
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
        <Link {...storyLink('governance--chat')} label="Try the draft retention check" />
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
          The pull request must be up to date with main, all four GitHub checks must pass and review
          threads must be resolved. These rules also apply to admins. Main blocks force pushes and
          deletion.
        </p>
      </section>
    </main>
  );
}
