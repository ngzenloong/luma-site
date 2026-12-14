# Implementation

Read this after choosing a composition. Follow the project’s stack and interaction conventions. Check current official documentation for version-sensitive APIs.

## Translate relationships into layout

| Relationship | Preferred implementation | Check |
| --- | --- | --- |
| Common edge or axis | Columns, tracks or named areas on a shared parent | Alignment survives changes in viewport width. |
| Shared opening between sections | Group content and spacing at the parent | Child padding does not stack into dead space. |
| Different scales for text and imagery | Grid tracks, readable line lengths and intrinsic image ratios | Wrapping preserves hierarchy. |
| Detail and whole | An explicit crop and complete view of the same asset | All necessary information stays available. |
| Persistent object | Keep an element stable or label its counterpart clearly | Visual and DOM reading order agree. |

Name shared dimensions. Treat numeric choices as specific to this content and screen. Prefer fluid layout and keep absolute positioning local.

## Protect the reading position

Reserve space for images, video, fonts and asynchronous content. Check wrapping, anchors and the first interactive state after fonts load. Keep stable destinations clear of fixed navigation.

Let a deep link enter a usable section without replaying earlier scenes. On refresh or return, restore a position that matches real state. Tell the visitor when earlier progress cannot be restored.

## Make motion explain a relationship

Specify what moves, what triggers it, how it settles and what happens on interruption. Use natural scrolling where possible. Derive scroll-linked values from actual geometry and recompute when size or content changes.

Keep clicks, typing and scrolling available. A timeline cannot report real task progress. Reverse scrolling must preserve completed actions. Use fixed or sticky regions only for meaningful relationships. Check short screens, touch, keyboard and zoom. Release masks, listeners, animation frames and timers on completion or cancellation.

## Preserve a usable path

Use real links and controls. Provide visible focus, logical order, clear labels and a second cue for color. Provide the same information and actions under reduced motion. When a core script fails, offer a useful failure state. Decorative failures should leave the text readable.

## Verify delivery

Check actual risks. For layout, inspect wide and narrow screens and a key transition. For new interactions, cover relevant inputs and states. A small spacing repair rarely needs an elaborate test harness. Record viewport, content state, observation and limitation. Automated checks can catch overflow, absent targets and hidden controls. Visual judgment still needs a person to inspect the result.
