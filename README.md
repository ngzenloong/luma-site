# luma.

[Open the demo](https://luma.zhenlong.design/) · [Explore the design system](https://luma.zhenlong.design/storybook/) · [See the latest checks](https://github.com/ngzenloong/luma-site/actions/workflows/verify.yml)

## What shape could intelligence take?

Give a robot two eyes and it’s easy to tell when it’s looking at you. I wanted to see how little of that face I could keep and still give you the feeling that someone had noticed you.

I started with light. Bring the pointer near an agent and its light leans toward you. Move away and it takes a little longer to settle. That small difference in timing is the gesture I built luma around.

[![The Build chapter. A conversation between the agents sits beside a live preview of Halo, surrounded by a green aurora.](.github/living-light.png)](https://luma.zhenlong.design/#build)

## One conversation, five agents

Luma is an interactive product demo. Engineering, Design, Content, Security and QA work on a small gallery called **Living Light**. The conversation is scripted. Your choices change the running preview, the example files and the checks, all in your browser.

Start in [Plan](https://luma.zhenlong.design/#plan) and choose Prism. In Build, drag across the light and open the code beside it. In Refine, replay the same gesture with a softer release. Then watch what happens in Review after the light comes to rest. The last design decision is whether the renderer can stop drawing.

### Where to look

| Design decision | Working example | Implementation |
| --- | --- | --- |
| Give each agent a recognizable silhouette at conversation size | [Agent signatures](https://luma.zhenlong.design/storybook/?path=/story/foundations-brand--agent-signatures) | [Light geometry](src/rendering/light-forms/light-geometry.ts) |
| Keep the workspace still while the surrounding light changes | [Space and light](https://luma.zhenlong.design/storybook/?path=/story/foundations-brand--studies) | [Aurora camera](src/rendering/aurora/aurora-camera.ts) |
| Let the reader move at their own pace | [Responsive grid](https://luma.zhenlong.design/storybook/?path=/story/foundations--grid) | [Chapter stops](src/landing/tour/stage.ts) and [touch reading](src/landing/tour/reading.ts) |
| Make the return feel different from the approach | [Easing curves](https://luma.zhenlong.design/storybook/?path=/story/foundations-motion--easing-curves) | [Pointer response](src/rendering/light-forms/light-motion.ts) |

## Design engineering

**One physical scroll position.** On desktop, selecting Plan at the end of Review moves the document back to Plan’s actual position. The ruler reads that same distance. The next wheel movement has a full chapter to travel. Touchscreens and short windows present the chapters in document order.

**One project across views.** [Project](src/workspace/Project.tsx) owns the plan, conversation and revision. [Playback](src/workspace/playback) advances the script. Inspecting a file temporarily holds that view. A check belongs to the revision it tested, so a late result can’t approve a newer edit.

**One set of controls.** The marketing page, workbench and Storybook import the same [controls and tokens](src/ui). The control owns focus, density and internal spacing. Its parent decides where it sits. Stories live with their components. [Patterns](https://luma.zhenlong.design/storybook/?path=/story/components-field--message) show how those components work together.

**A static deployment.** [Vite builds](scripts/build.mjs) the initial HTML and browser bundle. React hydrates the page. Storybook ships alongside it at `/storybook/`. The demo needs no account, API key or model service.

## Run locally

Use Node.js 22.15 or later in the 22.x line and Google Chrome.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://127.0.0.1:3000/). Run `npm run storybook` in a second terminal for [localhost:6006](http://127.0.0.1:6006/).

| Command | Purpose |
| --- | --- |
| `npm run check` | Lint, formatting, unit checks, types, production build and browser tests |
| `npm run build` then `npm start` | Serve the static site and Storybook together from `out/` |
| `npm run edit` after building | [Edit landing copy locally](http://127.0.0.1:6010/?path=/story/content--editor) |

The [copy schema](src/content/schema.ts) validates [landing content](src/content/landing.json). Only the loopback editor can save to disk. Brand essays live in [identity.md](src/studies/identity.md). After editing the agent geometry, run `node scripts/agent-thumbnails.mjs` to refresh the small prints shown while the canvases initialize.

## Reviewing a change

[Verify](.github/workflows/verify.yml) runs on pull requests and on main. Open the **screenshots** artifact on a [workflow run](https://github.com/ngzenloong/luma-site/actions/workflows/verify.yml) to compare the opening at phone, tablet and desktop sizes. For a motion change, also check the live preview at normal speed and with reduced motion.

| When changing | Reproduce this interaction | Regression coverage |
| --- | --- | --- |
| Navigation | Jump from Review to Plan, scroll a little, reverse, then resize | [Transitions](tests/browser/transitions.spec.ts) · [Reading](tests/browser/reading.spec.ts) |
| Rendering | Reload mid-tour, interrupt the entrance and try the fallback renderer | [Startup](tests/browser/startup.spec.ts) · [Gallery](tests/browser/gallery.spec.ts) |
| Controls | Compare the story with the product, then repeat with the keyboard | [Parity](tests/browser/design-system.spec.ts) · [Geometry](tests/browser/geometry.spec.ts) |
| Collaboration | Change the plan during playback and rerun the checks after an edit | [Handoffs](tests/browser/build.spec.ts) · [Review](tests/browser/review.spec.ts) |

## Design resources

[Spatial composition](.storybook/resources/spatial-composition/SKILL.md) · [Download ZIP](https://luma.zhenlong.design/storybook/skills/spatial-composition.zip)

[Luma light forms](.storybook/resources/luma-light-forms/SKILL.md) · [Download ZIP](https://luma.zhenlong.design/storybook/skills/luma-light-forms.zip)

The [reference studies](https://luma.zhenlong.design/storybook/?path=/story/foundations-brand--studies) credit the photographs and films. Downloadable packages live beside their source in [.storybook/resources](.storybook/resources).
