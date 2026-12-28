# Motion system — stage 4: control acceptance and regression gates

Scope: `motion-system` → `main`, first motion PR. See [baseline](motion-baseline.md), [foundation](motion-foundation.md), [controls](motion-controls.md), [content](motion-content.md). The approved control and segment B springs and the .35 growth bounce remain unchanged. No paid Motion Studio/Motion+ is introduced; stage 4 adds no runtime dependency beyond the approved Motion for Vue foundation.

## Fixed interruptions

- [#21](https://github.com/MohonovProduction/Megabyte__v2/issues/21): a moving segmented indicator used to switch blend mode while the underlying icon colors were still interpolating. The real buttons now have stationary normal-color ink. The opaque rounded indicator clips a decorative selected-color copy, counter-translated at the same time as the geometry updates. Therefore position and color do not depend on the instantaneous ARIA selection. There is one native button per option, one indicator, no blend mode, and no competing color transition. The decorative copy is hidden from accessibility and cannot accept input. The screenshot test checks actual ink pixels when indicator position and model disagree.
- [#22](https://github.com/MohonovProduction/Megabyte__v2/issues/22): a first audio start is idle → loading → playing, not just idle → playing. The compact visible loading action “Отмена” retains the immediate full accessible “Отменить загрузку: …” name and native cancel action. It receives a non-bouncy transient resize rather than an extra anticipation. An interrupted resize redirects the current value and velocity without starting another preparation; settled ordinary shrink and stronger ordinary growth retain their distinct approved motion.
- `ControlContent` keeps the real slot in normal layout at all times. Only one inert outgoing snapshot is allowed. Its opacity falls before the current value fades in; the slot and the accessible action update immediately, and old layers are cleared on interruption, unmount and reduced motion. The duration/easing are the existing shared tokens; no page defines new content-swap timings. The fade is managed by cancellable WAAPI animations instead of competing keyed leave transitions. Snapshot content is never another action.
- The player store, audio queue, download, filter and PDF reader domain algorithms are not modified. The existing controls that consume the shared content swap inherit the corrected behavior.

## Ownership contract for future components

| Role | Owner | Policy |
| --- | --- | --- |
| Color, background, opacity, simple reveals | CSS/Tailwind / shared content swap | Semantic colors, monotonic easing; do not spring alpha or color. |
| Hover/press/release | `controlFeedback.ts`, BaseButton / IconButton / BaseChip | Motion spring drives visual scale only. Native hit target, focus, state remain stable. |
| Segment selection | SegmentedControl | Geometry spring drives one indicator; two stationary semantic ink treatments. No scaling, blend mode or duplicate interaction. |
| Actual changing local width | `contentResize.ts` | Measure natural layout before paint, release inline size when settled. Use `{ key, transient: true }` only for short intermediate labels; no anticipation/bounce for those transitions. No value literals in consumers. |
| Panels, navigation, lists | Existing CSS / domain owner | Later stages assess calm layout/spatial roles. No global spring or global easing replacement. |
| PDF morph/fullscreen, flip, hot bar stack, scroll/Lenis, cover tilt | Existing specialized owners | Preserve approved geometry, opaque handoff, scroll anchoring, and native interaction; no new spring on protected surfaces. |

Use the same `src/assets/styles/tokens.motion.css` and typed `src/motion/` resolver. One animation executor owns a property on one element at a time; separate visual feedback from native layout. Keep state and accessible names authoritative in Vue/store; never gate the action behind an animation. Neither style transitions nor imperative animations may survive reduced-motion changes or component disposal.

## Showcase and CI

- `/showcase.html#motion`: independent candidate scopes; the segment comparison now uses **the actual production SegmentedControl**, not a second selection implementation. The new playback demonstration uses the actual PodcastPlayButton with deterministic fast/slow simulated loading (80/700 ms), allowing immediate cancel and repeated play/pause without external audio. Existing shared component matrix covers loading, error, disabled, busy and icon/text representations.
- `npm run test:ui -- --workers=2`: full Chromium desktop / mobile suite; includes PDF mode/cover/flip/fullscreen, scroll and floating stack regressions.
- `npm run test:motion:webkit -- --workers=2`: focused shared-controls, content, segment and showcase suite in Linux WebKit desktop Safari and iPhone profiles; CI installs that engine explicitly. This is cross-engine coverage **not** a substitute for real Safari on macOS/iOS.
- New frame samples use exact semantic ink/position, reversal, stable foreground colors, actual screenshot pixels, and native audio play promises backed by silent PCM fixtures. The 80/240/700 ms controlled loading cases check first-start size, the single visible layer, immediate cancellation, and a real audio error/retry. Existing tests continue to validate stronger growth, shrink anticipation, and reduced-motion cleanup.

## Verification results

Final local run, same source and Node 24.24: 182/182 Chromium browser tests (3.8 min), 42/42 focused WebKit tests (1.4 min), 50/50 unit tests, design-system scanner, typecheck, lint, production and showcase builds all passed. DS: 61 components, 186 central tokens, 39 pre-existing documented literal allowances, zero unexplained literals or missing/unused/unresolved tokens. The initial browser run had two strict-locator failures because the test selected both the live slot and the inert snapshot; the selector was corrected to address only the live slot, and the complete rerun passed. No reader domain code changed.

| Build measure | Baseline (main) | Stage 4 |
| --- | ---: | ---: |
| Initial production JS (Vite, kB / gzip kB) | 259.24 / 96.26 | 351.72 / 130.45 |
| Aggregate production JS (B / gzip B) | 1,279,287 / 398,249 | 1,375,222 / 433,703 |
| Aggregate production CSS (B / gzip B) | 95,461 / 21,637 | 99,891 / 22,438 |
| Aggregate showcase JS (B / gzip B) | 1,237,681 / 370,834 | 1,443,104 / 440,013 |
| Aggregate showcase CSS (B / gzip B) | 97,206 / 18,291 | 105,041 / 19,474 |

Same artifact method as the baseline: recursive `.js` / `.css`, individually gzipped, excluding worker `.mjs`. The stage 4 initial production entry adds 1.48 kB raw / 0.57 kB gzip versus stage 3; most of the cumulative 34.19 kB gzip increase is the approved runtime integration. The segmented-control chunk is 5.34 kB / 2.40 kB gzip. LazyMotion is not added to the imperative control implementation; revisit lazy feature loading for later declarative layout adoption rather than promising a reduction without a measured alternative.

Frame-time comparison on optimized showcase builds, baseline commit `3ce6214` versus stage 4, headless Chromium alone, 1440×900 and Pixel 7 profile. Three 1.2-second samples per scenario per profile; six fast actions at ~85 ms intervals, fonts ready, warmed view, RAF intervals and Long Tasks API. Median of the per-run p95 frame interval:

| Scenario | Baseline p95 | Stage 4 p95 | Stage 4 long tasks across 3 runs |
| --- | ---: | ---: | ---: |
| Desktop segment reversals | 16.9 ms | 16.9 ms | 0 |
| Desktop playback label toggles | 17.0 ms | 17.6 ms | 1 |
| Mobile segment reversals | 16.8 ms | 17.4 ms | 0 |
| Mobile playback label toggles | 17.1 ms | 17.3 ms | 0 |

All baseline runs had zero observed long tasks. The candidate had one desktop playback long task and a 66.5 ms worst frame in that scenario; the other candidate worst frames were 18.5–28.2 ms. Median frame intervals remained ~16.7 ms. This small, controlled benchmark does not prove a real-device performance improvement; monitor the one desktop outlier as adoption expands. It does establish the current measured bundle cost and frame timing rather than extrapolating from source size alone.

## Manual acceptance

1. On `/showcase.html#motion`, compare all three candidate roles. Keep B/stronger growth as agreed. Try switching text/icon segments quickly and in both directions. No flashing glyph at start, movement or rest.
2. On `/podcasts` and a podcast-series page, start fresh audio; repeat pause/resume, cancel while loading, throttle network if needed, and retry after error. The button must not expand to the long cancel label, show overlapping content or delay the action.
3. On actual desktop Safari and iOS, check hover/press/release, touch, keyboard focus, reduced motion and long labels. Check real Firefox separately if available.
4. On the newspaper/magazine reader, check cover, spread, flip, entering/leaving fullscreen and the hot bar while playing a podcast. No change to existing motion or page position is intended.
5. Review the first PR and CI. Only merge/close after acceptance; scale to application-wide micro and spatial transitions in later PRs, avoiding arbitrary overshoot on large surfaces.
