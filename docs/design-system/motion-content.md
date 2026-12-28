# Motion system — stage 3: state swaps and directional resize

Control and segment profile B remain unchanged. After the visual review the user specifically requested a more visible overshoot when a local surface grows, while preserving the previous preparation when shrinking. Growth now has its own token `--motion-resize-grow-bounce: .35` (previously .16 in both directions). Shrink keeps .16 and 80ms preparation, 8% of the size difference capped at 6px. Both use a physical Motion spring with visual duration 340ms. CSS reduced motion sets the new token to zero, and imperative preferences override local candidate scopes.

## Implementation and boundaries

- `vContentResize` is an opt-in directive on BaseButton, keyed by semantic content rather than transient hover. It captures the current layout width before Vue changes content, measures the real natural target within the same render turn, and animates the actual width. It does not derive CSS sizes from transformed client rectangles (important for zoom and stacked panels). Growth uses the stronger spring, shrink explicitly prepares then crosses the target. Stale callbacks are invalidated, the original inline size is restored on completion, and rapid toggles/reduced-motion/resize/unmount clear constraints. The native action/focus remains immediate.
- `ControlContent` provides one tokenized visual opacity swap; it is used only within a parent control with an explicit accessible name. Old/new visual layers are presentation-only. IconButton state glyph, PodcastPlayButton text/glyph, PDF download label, filter/date trigger label, content status retry/load label and mobile-menu glyph use it. Changing text buttons opt in to width resize. Busy/disabled opacity fades while the true blocked state and cursor change immediately.
- MultiSelect's checkmark fades on a stable reserved space instead of appearing/disappearing abruptly. Compact calendar/filter/pagination controls use the existing restrained CSS color feedback and preserve their dense geometry. No spring is added to plain text links, true progress values or scroll.
- The PDF toolbar, hot-bar and podcast-player fixed controls remain fixed-width; PDF reader canvas/fullscreen, flip, scroll, cover tilt and player-stack algorithms are unchanged. Only the local download button label can resize.
- Existing showcase compares independent control/segment/size profiles and displays both growth and shrink bounce values. The actual shared components are testable in the atoms/real scenario sections.

## Verification

Direction-specific unit contracts, actual text playback width/accessible-name transition, natural width release, interrupted updates, reduced-motion cleanup, row-wide playback and preview growth beyond the target all have tests. The stage-3 targeted run passed 56 browser checks across desktop/mobile, including the actual playback width and showcase growth checks. Full clean regression: 168/168 browser tests passed (3.6 min), including the new production resize, release-row and reader regressions.

Design-system scan: 61 components (ControlContent registered), 186 central tokens (one growth token added), 39 prior documented literal allowances, zero unused/unresolved central tokens. Typecheck, lint, 50 unit tests, production and showcase builds passed. No dependency changes in stage 3. Initial JS entry is 350.24 kB / 129.88 kB gzip (+2.78 kB / .68 kB vs stage 2); aggregate production JS 1,372,975 B / 432,928 B gzip, CSS 99,810 B / 22,411 B gzip. These are build artifacts, not real-device timing measurements.

## Review

- Compare growing and shrinking local surfaces on `/showcase.html#motion`. The current default soft candidate retains the approved controls/segment B and stronger growth .35. Try rapid reversals, actual text/icon PodcastPlayButton states, filter/date and PDF download.
- Check keyboard focus, touch, normal and reduced-motion behavior, real Safari/Firefox, both covers and internal spreads of the reader, mode/fullscreen transitions, hot-bar/player coexistence and page position. The tested Chromium desktop/Pixel 7 profiles do not establish native Safari/Firefox behavior.
- Do not close the motion issue or merge main until manual visual acceptance and the subsequent rollout decision.
