# luma.

A landing page for an AI coding tool, with an interactive demo built into the page.

[Visit luma](https://luma.zhenlong.design/) · [Experience design](https://luma.zhenlong.design/storybook/?path=/story/foundations-brand--experience-design) · [Design system](https://luma.zhenlong.design/storybook/) · [How changes ship](https://luma.zhenlong.design/storybook/?path=/story/governance--review)

## What shape could intelligence take?

A slight turn of the head can tell you someone is listening. I wondered how much of that recognition I could keep if I took the face away.

[![Light studies for luma.](.github/living-light.png)](https://luma.zhenlong.design/storybook/?path=/story/foundations-brand--agent-signatures)

Bring your pointer close to [Halo](https://luma.zhenlong.design/storybook/?path=/story/foundations-brand--identity). It leans in. Pull away and it takes a little longer to settle. That small delay is where luma began. [Read the design rationale](src/studies/identity.md).

## How long does a demo need?

Long enough to see what a click did. A bento grid is easy to scan, but it’s hard to follow one demonstration when the next tile has already started moving.

On desktop I gave Plan, Build, Refine and Review one window. As the [light changes around it](https://luma.zhenlong.design/storybook/?path=/story/foundations-brand--rhythm), the previous caption folds back into the accordion. Pick a chapter yourself and all four titles stay available. On a phone, each caption sits above its example and you scroll at your own pace.

I kept the grid for the [tools at the end](https://luma.zhenlong.design/#more). You can go straight to a checkpoint without watching a file search first.

The coding session runs in your browser. The project, customer logos and download prompts are illustrative.

## From gesture to system

| Design intent | Implementation | Verification |
| --- | --- | --- |
| Recognition at a glance | [Code draws each silhouette](src/rendering/light-forms) from a shared spectrum. | [Distinct canvas output](tests/browser/dispatch.spec.ts) |
| A clear reading path | The [page grid](src/landing/tour) pairs each caption with its workspace, side by side or stacked. | [Responsive reading](tests/browser/reading.spec.ts) |
| Consistent interactions | The site, [demo](src/workspace) and Storybook share [tokens and controls](src/ui). | [Component parity](tests/browser/design-system.spec.ts) |
| A usable first visit | The [document](src/app/document.tsx) ships readable HTML and a share card. Keyboard users can skip the tour. | [Search, accessibility and loading](https://luma.zhenlong.design/storybook/?path=/story/governance-site-quality--site-quality) |

In [Across surfaces](https://luma.zhenlong.design/storybook/?path=/story/brand-surfaces--across-surfaces), switch from desktop to phone to compare the page links and the review buttons. Then start a message from the header and reopen it from a reply. Both entry points share one draft.

## Where a change belongs

- **Layout** belongs to the page. A header can place the menu at the right edge. The icon button owns the glyph size, press feedback and hit area.
- **Appearance** belongs to the component. Reuse an existing prop first. If the job stays the same but the presentation changes, add a typed variant. Keep a pattern local when it only applies to one feature, like the file, checkpoint and task rows.
- **Behavior** determines the element. A profile is still a link when only its icon is visible. Opening a dialog is a button action.

[Component governance](https://luma.zhenlong.design/storybook/?path=/story/governance--components) traces three fixes from the original mistake to the check that protects it. Switch a profile link back to text, resize a menu icon and move a speaker into the agent list.

## Review a change

[Spatial composition](https://luma.zhenlong.design/storybook/?path=/story/skills--spatial-composition) guides a layout review. [Light forms](https://luma.zhenlong.design/storybook/?path=/story/skills--luma-light-forms) includes the Canvas recipes for the demo artwork. [Governance](https://luma.zhenlong.design/storybook/?path=/story/governance--review) shows what CI can check.

- [Enlarge an icon](https://luma.zhenlong.design/storybook/?path=/story/governance--spacing). See why two identical gaps get different verdicts.
- [Edit a headline](https://luma.zhenlong.design/storybook/?path=/story/governance--copy). Try the content rule that runs before the page is built.
- [Interrupt a conversation](https://luma.zhenlong.design/storybook/?path=/story/governance--chat). Send one message and keep typing while the reply arrives.

[CI and merge checks](https://luma.zhenlong.design/storybook/?path=/story/governance--ci) explains the four required jobs. Each checks the repository and downloads, runs lint, formatting and system tests, then type-checks and builds both surfaces. Only the Chrome tests are split. Expand a suite in the [run summary](https://github.com/ngzenloong/luma-site/actions/workflows/verify.yml) to see individual cases. Review screenshots and the Vercel preview for spacing and motion. If a Chrome case fails, download the trace artifact from the job summary. Unzip it and run `npx playwright show-trace path/to/trace.zip` locally.

[System tests](tests/design-system.test.mjs) flag private CSS overrides and single-option radio controls. [TypeScript checks](tests/controls.types.ts) fail if a component accepts invalid props. [Playwright](tests/browser/design-system.spec.ts) switches variants in the same story and checks the DOM and generated JSX.

## Run locally

Requires Node.js 22.x (22.15+) and Google Chrome.

```sh
npm ci
npm run dev
```

[Local site](http://127.0.0.1:3000/) · `npm run storybook` for the system · `npm run check` for verification

If you already have a production preview running on port 3000, run `LUMA_TEST_PORT=3000 npm run test:browser` to test that build. CI always starts its own preview.

Download the design skills · [Spatial composition](https://luma.zhenlong.design/storybook/skills/spatial-composition.zip) · [Light forms](https://luma.zhenlong.design/storybook/skills/luma-light-forms.zip)
