## What changed

Describe what changed and which behavior must stay intact. Link the relevant story or chapter in the PR preview.

## How to review

- Reproduce the original behavior, then repeat on the preview.
- In the Checks tab, open the run summary for this commit. Point to the case that protects the behavior and compare the phone, tablet and desktop screenshots.
- For interaction changes, interrupt the action, reverse it and try it with the keyboard. For visual changes, compare the component with its live use.

For a control change, explain why it belongs in the layout, a shared variant or a separate interaction. Switch there and back in one story. Check the accessible name, keyboard behavior and Code after each change.

Record any remaining limits on devices, motion or rendering. [Review guide](https://luma.zhenlong.design/storybook/?path=/story/governance--review)
