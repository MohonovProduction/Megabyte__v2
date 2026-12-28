# Motion system — stage 1: foundation and visual approval

Status: candidate values, not approved for production. See [Stage 0 baseline](motion-baseline.md).
The free Motion for Vue runtime is installed and pinned (`motion-v@2.15.0`, `@vueuse/core@15.1.0`). No Motion Studio, Motion+, paid UI, coding-agent SDK, or Vite editor plugin. The lockfile adds only the runtime/peer dependency graph; all previously locked package versions remain unchanged.

## Try it locally

```sh
git fetch origin motion-system
git switch motion-system
npm ci
npm run dev -- --host 127.0.0.1
```

Open `http://localhost:5173/showcase.html#motion` (use Vite's printed port if occupied). The **Motion** navigation item belongs to the existing showcase. The three selectors are independent; choose one candidate for each role:

1. Controls: hover, press, release. Primary, secondary, icon, disabled and busy examples use real BaseButton/AppIcon surfaces. Try quick interactions, mouse exit, Tab, Enter/Space and touch. The painted inner surface scales, not the native hit target.
2. Segments: one decorative indicator, no scale of the icon buttons. Select first/last then quickly reverse. The control updates `aria-pressed` immediately; arrow/Home/End navigation stays native to the group.
3. Local size: text playback changes its real width, and panel content its real height. On growth a spring can overshoot; on shrinking, first briefly increase from the current size, then cross the target slightly and settle. The no-bounce candidate also disables anticipation.
4. Calm spatial reference: a bounded layout-position change without overshoot; no changes to PDF fullscreen or scroll.

The preview shows live values, honors the system reduced-motion setting, and does not start audio or fetch live data. The samples are for tuning, not replacements of the production components; production focus guards, content handoff, responsive size constraints and reusable behavior will be integrated after approval. Playback state and accessible text change immediately; no delayed functional actions.

## Single source of truth; three executors

| File / layer | Responsibility |
| --- | --- |
| `src/assets/styles/tokens.css` | Existing compatibility entry point, imports `tokens.motion.css`; the previous list/panel/flip/progress/scroll timings and curves are unchanged. |
| `tokens.motion.css` | Candidate semantic control, segment, local resize, content swap and panel roles; reduced-motion overrides. |
| `src/motion/tokens.ts` | Validates CSS token values, maps time units to seconds, resolves values once per scope; no hidden numeric fallback and no per-frame computed style read. |
| `src/motion/presets.ts` | Typed role presets, reduced-motion instant override, separate shrink preparation; no numeric design values duplicated in application components. |
| `src/motion/preferences.ts` | Reactive media queries for reduced motion / precise hover; cleans up listeners on scope disposal. |
| `src/showcase/MotionLab.vue` and preview components | Exercises real Motion springs using the shared foundation. Temporary comparison overrides reside in showcase-only `motion-profiles.css`; they are not final tokens. |
| CSS / Tailwind | Color, opacity, focus, linear progress and simple transitions. |
| Specialized production code | PdfReader's opaque canvas/fullscreen handoff, first/last cover/3D flip, Lenis/scroll, reader/player stack and cover tilt: unmodified. |

Every property/surface has one animation owner. Vue state/store and native button behavior are always the source of truth. Motion springs animate only the presentation. Layout projection is a valuable option, but for actual width/height changes that affect neighbors the local preview measures natural geometry and animates the dimension instead. On completion remove the temporary size; on interruption start from the current presentation, discard stale callbacks, and clear constraints on reduced motion or disposal.

Apple-inspired approach uses a visual duration + bounce spring for feedback, segments and local resize; a physical spring can preserve the velocity of interrupted motion. The preview uses no bounce for opacity and progress, and no global spring default. Values do not claim identical trajectories to SwiftUI.

References: [Apple: Animate with springs](https://developer.apple.com/videos/play/wwdc2023/10158/), [Motion transition options](https://motion.dev/docs/vue-transitions), [Motion layout animation](https://motion.dev/docs/vue-layout-animations).

## Candidate values

These are intentionally provisional. The soft profile is the showcase default, not an accepted decision.

| Role | Calm | Soft | Lively |
| --- | --- | --- | --- |
| Control hover / press scale | 1.02 / .98 | 1.025 / .97 | 1.035 / .95 |
| Release visual duration / bounce | 200ms / 0 | 240ms / .15 | 270ms / .25 |
| Segment visual duration / bounce | 240ms / 0 | 280ms / .19 | 320ms / .28 |
| Size visual duration / bounce | 290ms / 0 | 340ms / .16 | 390ms / .24 |
| Shrink preparation | off | 80ms, 8% of change (max 6px) | 80ms, 8% of change (max 6px) |

A visual duration is not the time at which the spring is guaranteed to be fully at rest.

## Verification and impact

Targeted Chromium desktop + mobile: 12 new browser tests passed (profile independence, fixed button hit target, native keyboard activation, moving indicator, overshoot/preparation, width and height release, rapid reversals, live reduced-motion). Example sampled motion for the soft candidate on a desktop fixture: an indicator went from x=365 to x=461 and peaked at x≈462.24; a 54→106px panel peaked at ≈106.36px; shrinking 106→54px first reached ≈110.16px, then ≈53.61px, then settled. Actual overshoot is dependent on content distance, device and interruption. These are sample observations, not hardcoded target geometry.

Design-system scan: 60 production components, 185 central tokens (15 added), 39 prior documented literal allowances, zero unused/unresolved central tokens, no missing component registry. Typecheck, lint, 50 unit tests and both builds passed. Full clean regression rerun: **158/158 browser tests passed (3.6 min)**. The first run (while video capture competed for resources) passed 157/158; the existing desktop fallback test missed the transient exit veil. No reader code was changed. That exact test then passed three repetitions on desktop and three on mobile, and the full clean rerun passed, including both fallback cases. This documents the timing-sensitive check rather than hiding the initial failure.

| Build | Baseline JS bytes / gzip | Stage 1 JS bytes / gzip | Baseline CSS bytes / gzip | Stage 1 CSS bytes / gzip |
| --- | ---: | ---: | ---: | ---: |
| Production | 1,279,287 / 398,249 | 1,279,287 / 398,172 | 95,461 / 21,637 | 96,581 / 21,823 |
| Showcase | 1,237,681 / 370,834 | 1,432,651 / 437,900 | 97,206 / 18,291 | 102,557 / 19,048 |

Aggregate artifacts, decimal bytes with per-file gzip. The production JS size is unchanged because Motion is imported only by showcase samples; the CSS adds motion tokens. This is not a measurement of the future production runtime overhead. At stage 2, compare initial chunk cost, runtime frame time/long tasks and possible lazy loading. No claim is made about real Safari/Firefox performance before manual acceptance.

## Acceptance gate

Review the three role choices separately in the showcase, including interruptions and reduced motion. Agree on the style/parameters before integrating BaseButton/IconButton/SegmentedControl or replacing any current size transitions. Stage 1 does not change pdf-reader logic, scroll behavior, global easing, production buttons, player state, backend/API, or production hosting. Main remains unchanged.
