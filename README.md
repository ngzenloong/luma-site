# luma.

A design engineering study of how light and space shape attention.

[Experience the site](https://luma.zhenlong.design/) · [Explore the design system](https://luma.zhenlong.design/storybook/) · [Read the design studies](https://luma.zhenlong.design/storybook/?path=/story/foundations-brand--studies)

## What shape could intelligence take?

A slight turn of the head can tell you someone is listening. I wondered how much of that recognition I could keep if I took the face away.

[![Halo, Prism, Flare, Flux and Bloom, drawn from a single spectrum of light.](.github/living-light.png)](https://luma.zhenlong.design/storybook/?path=/story/foundations-brand--identity)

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

[GitHub Actions](https://github.com/ngzenloong/luma-site/actions/workflows/verify.yml) builds both surfaces, exercises the interactions in Chrome and saves phone, tablet and desktop screenshots for review.

## Run locally

Requires Node.js 22.x (22.15+) and Google Chrome.

```sh
npm ci
npm run dev
```

[Local site](http://127.0.0.1:3000/) · `npm run storybook` for the system · `npm run check` for verification

Download the design skills · [Spatial composition](https://luma.zhenlong.design/storybook/skills/spatial-composition.zip) · [Light forms](https://luma.zhenlong.design/storybook/skills/luma-light-forms.zip)
