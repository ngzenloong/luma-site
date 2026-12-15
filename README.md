# luma.

A design study of how light can signal attention across a website and a software interface.

[Experience the site](https://luma.zhenlong.design/) · [Design system](https://luma.zhenlong.design/storybook/) · [Drawing with light](https://luma.zhenlong.design/storybook/?path=/story/foundations-brand--agent-signatures) · [How changes ship](https://luma.zhenlong.design/storybook/?path=/story/governance--review)

## What shape could intelligence take?

A slight turn of the head can tell you someone is listening. I wondered how much of that recognition I could keep if I took the face away.

[![Halo, Prism, Flare, Flux and Bloom, drawn from a single spectrum of light.](.github/living-light.png)](https://luma.zhenlong.design/storybook/?path=/story/foundations-brand--identity)

The prints above are studies in a shared visual language. To give a new voice its own identity, I keep the spectrum and change the silhouette.

Bring your pointer close to [Halo](https://luma.zhenlong.design/storybook/?path=/story/foundations-brand--identity). It leans in. Pull away and it takes a little longer to settle. That difference in timing is the gesture luma grew from.

## Where the eye goes next

Once you start reading, the light belongs at the edges. In Tadao Ando’s *Church of the Light*, the bare wall draws the eye to a single opening. I used the space around each question the same way.

James Turrell’s *Dividing the Light* suggested a way to signal change without moving the subject. In the coding demo, watch [Build give way to Refine](https://luma.zhenlong.design/storybook/?path=/story/foundations-brand--rhythm). The light shifts from Glacier to Amber. The workspace stays where you were looking.

## From gesture to system

| Design intent | Implementation | Verification |
| --- | --- | --- |
| Recognition at a glance | [Code draws each silhouette](src/rendering/light-forms) from a shared spectrum. | [Distinct canvas output](tests/browser/dispatch.spec.ts) |
| A clear reading path | The [page grid](src/landing/tour) pairs each caption with its workspace, side by side or stacked. | [Responsive reading](tests/browser/reading.spec.ts) |
| Consistent interactions | The site, [demo](src/workspace) and Storybook share [tokens and controls](src/ui). | [Component parity](tests/browser/design-system.spec.ts) |
| A usable first visit | The [document](src/app/document.tsx) ships readable HTML and a share card. Keyboard users can skip the tour. | [Search, accessibility and loading](https://luma.zhenlong.design/storybook/?path=/story/governance-site-quality--site-quality) |

In the demo, [change a plan](https://luma.zhenlong.design/storybook/?path=/story/components-field--plan-answers) and watch the drawing and instructions change together. In [Across surfaces](https://luma.zhenlong.design/storybook/?path=/story/brand-surfaces--across-surfaces), start a draft from the marketing page and reopen it from a conversation.

## Review a change

A useful prompt tells a coding agent what must stay true. [Governance](https://luma.zhenlong.design/storybook/?path=/story/governance--review) shows how that promise is checked.

- [Enlarge an icon](https://luma.zhenlong.design/storybook/?path=/story/governance--spacing). See why two identical gaps get different verdicts.
- [Edit a headline](https://luma.zhenlong.design/storybook/?path=/story/governance--copy). Try the content rule that runs before the page is built.
- [Interrupt a conversation](https://luma.zhenlong.design/storybook/?path=/story/governance--chat). Send one message and keep typing while the reply arrives.

[CI and merge checks](https://luma.zhenlong.design/storybook/?path=/story/governance--ci) explains the four required jobs. Each checks the repository and downloads, runs lint, formatting and system tests, then type-checks and builds both surfaces. Only the Chrome tests are split. Expand a suite in the [run summary](https://github.com/ngzenloong/luma-site/actions/workflows/verify.yml) to see individual cases. Review the screenshots and Vercel preview for visual balance and motion.

## Run locally

Requires Node.js 22.x (22.15+) and Google Chrome.

```sh
npm ci
npm run dev
```

[Local site](http://127.0.0.1:3000/) · `npm run storybook` for the system · `npm run check` for verification

Download the design skills · [Spatial composition](https://luma.zhenlong.design/storybook/skills/spatial-composition.zip) · [Light forms](https://luma.zhenlong.design/storybook/skills/luma-light-forms.zip)
