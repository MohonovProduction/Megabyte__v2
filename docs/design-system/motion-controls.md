# Motion system — stage 2: production controls

Approved on 2026-12-28: profile B for both control feedback and SegmentedControl. Controls use hover 1.025, press .97, visual release .24s / bounce .15; segment travel .28s / bounce .19. Candidate comparison remains available in the existing showcase. The separate resize profile is handled in the following stage.

## Ownership

- BaseButton and BaseChip share `vControlFeedback` from `src/motion/controlFeedback.ts`; IconButton inherits BaseButton. A single MotionValue controls the visual layer scale. The native button or anchor retains layout, hit target, native keyboard/form/link behavior, ARIA and focus. CSS paints the control surface via `::before` and animates color, not transform. Specialized color overrides use `--control-surface`.
- CSS and TypeScript read the same design tokens; no numbers duplicated in consumers. Hover requires a precise pointer; blocked/busy/disabled and reduced-motion surfaces remain at scale 1. Pointer end/cancel, keyboard release, blur, unmount and preference changes clear the animation. Quick taps before the first rendered press frame must cancel the pending spring (caught and fixed during mobile testing).
- SegmentedControl has one decorative indicator per instance. The true model and aria-pressed state change immediately. The horizontal position springs, while y/size remain calm, allowing wrapped equal/unequal text chips. Buttons themselves do not scale. Labels retain contrast over the moving pill; final colors are the original semantic roles. Reduced-motion/resize snaps to the target. Native arrow/Home/End focus for icon groups stays intact.
- Existing header, footer, filter, dialog, mini-player and podcast controls maintain their visual surface variants. The release row preserves the old row-wide pointer action using the native playback state handler while leaving series links and the actual button independent. No changes to PDF canvas/fullscreen, flip, hot-bar size, Lenis/scroll, or player stack motion algorithms.

## Verification

Design-system scan: 60 components, 185 tokens, 39 existing literal allowances and no new/stale allowances. Typecheck, lint, 50 unit tests, production/showcase builds passed. Six repeated mobile controls/segment tests passed after fixing the quick-tap race. Full clean regression suite: 162/162 browser tests passed (3.3 min), including all reader, flip, hot-bar and fullscreen regressions.

The tests that previously asserted background-color on the native button now examine the painted surface or actual indicator. They still assert token values, exact 44px geometry, target position, focus, state and behavior. No protected reader test is removed.

Production JS entry increased from 259.24 kB / 96.27 kB gzip to 347.46 kB / 129.20 kB gzip (+88.22 kB raw, +32.93 kB gzip). Aggregate production JS: 1,369,548 B / 431,904 B gzip; CSS: 98,658 B / 22,229 B gzip. Motion packages are tree-shaken through their imperative MotionValue/animate API; no Motion Studio dependency, no eager layout-feature wrapper. Lazy-loading the engine on the first input would risk a late response. Evaluate first-load cost and frame timing with real devices before a release; bundle size alone is not performance proof.

Manual check in Safari/Firefox: actual hover/press/release and rapid touch, focus ring, independent segment groups, label contrast during indicator travel, header search, playback, and PDF toolbar/fullscreen. Chromium tests use desktop and Pixel 7 emulation, not real Safari/Firefox.
