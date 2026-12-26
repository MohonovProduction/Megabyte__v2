# Design-system baseline and migration

Baseline: `00e94565bbf74e8f5ece66ac7663bd98e56b87c9` (`main`).

The project already uses Vue 3, TypeScript, Vite, CSS custom properties, and a showcase. The audit found 55 component files, 98 central custom properties (96 used directly or indirectly), 25 additional CSS custom properties, 50/55 components registered in the showcase, and 92 literal candidates in production CSS. These are historical metrics, not compliance scores: intrinsic geometry, @font-face, zero values and runtime measurements are legitimate exceptions.

## Migration commits

0. Baseline, fixture browser tests, repeatable contract scan.
1. Keyboard focus, display weight, unavailable tag filtering.
2. Semantic token aliases, shared roles, breakpoints/layers.
3. Independent controls and variants.
4. Editorial cards, covers and avatars.
5. Dialog shells, list/status/missing states.
6. Header/navigation, playback state, motion.
7. Complete showcase and enforce CI gates.
8. Remove verified obsolete styles/legacy artifacts; re-audit and document limitations.

## Test contract

Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run check:ds`, `npm run build`, `npm run showcase:build` on each migration. `npm run test:ui` runs isolated Chromium tests against Vite with fixture data; install Chromium using `npx playwright install chromium` (CI uses `--with-deps`). `npm run test:ui -- --update-snapshots` can create image snapshots for a chosen environment; only commit reviewed snapshots. Browser tests cover computed values, states and interaction, not merely CSS regex. Screenshot paths differ across OS; capture artifacts in CI rather than assuming pixels/fonts identical across platforms.

Baseline static checks (27 tests), ESLint, TypeScript and both builds passed. Published desktop inspection showed the actual 400 desktop display weight, suppressed focus on a filter and an article card, 32px/9px header targets, and different active fill for filter vs segment. The full local desktop/mobile screenshot baseline could not be captured at audit time (Chromium was missing and browser download returned HTTP 403). During the refactor baseline, fixture showcase browser tests passed at desktop and mobile using an isolated Chromium executable. Tests can attach screenshots; no pixel-perfect baseline snapshot is asserted or committed. Preserve fixture-based coverage and collect screenshots in CI; treat visual sign-off as distinct from a passing build.

## Rules

Retain current visual intent, including different control roles, intrinsic PDF/image proportions, dark footer, dynamically derived accent, and reduced motion. Do not equate any CSS literal with a violation. Token roles should describe meaning; geometry such as 0, 100%, 1fr, SVG paths, and runtime measured positions stay local. Keep compatibility aliases while callers migrate, verify cascade and computed styles, and never deploy the refactor branch to production.
