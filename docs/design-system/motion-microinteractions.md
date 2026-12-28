# Motion system — stage 5B: monotonic microinteractions

Base: `92e810a` (`motion-system`, [PR #23](https://github.com/MohonovProduction/Megabyte__v2/pull/23)).
This separate stage implements section B of the approved motion plan. It does not merge or replace stage 4, add a dependency, install Motion Studio, or change the approved B springs. Spatial transitions (lists, panels, route transitions) belong to the next stage. Existing CSS is the right executor for simple color/opacity/progress; do not make those properties spring.

## Ownership and audit

| Surface / components | Result |
| --- | --- |
| Card titles (`ArticleCard`, `SeriesCard`, archive cards), footer, ordinary article links, navigation, About links, episode and release metadata | Explicit semantic ink transitions; color (and background where the actual control changes it) only. Card titles react to focus-visible and precise hover, no sticky touch hover. Removed the broad list of properties in `motion.css` and the page-level override of native/shared button transitions in `editorial.css`. Header links own their color/background; BaseButton retains its opacity and visual-layer spring. Descendant AppIcon inherits currentColor without a second tween. |
| `PodcastChartRow`, chart and release lists | One local, registered `--chart-action-reveal` drives two mutually exclusive opacity ranges: number fades out before the decorative glyph and its hover surface fade in. Native button, hit target, focus, accessible name and playback state are unchanged. During keyboard focus, active playback/attempt or selection the glyph is shown. Touch always displays the glyph. Unsupported interpolation falls back to a clean discrete switch. |
| `DecodedImage`, `EditorialCover`, article figures, archive covers | The existing image opacity transition consumes its explicit reveal role; transparent-at-rest paper frames and article figures gradually remove the placeholder instead of immediately removing it under a partly transparent image. Existing intrinsic/reserved geometry, responsive sources and fallback behavior remain. Ignoring stale native errors from replaced image nodes prevents a new image from being treated as failed. |
| `PdfSheet` image → canvas | Audit only: DecodedImage's semantic reveal aliases the exact existing timing; the separate PDF cover exit and canvas readiness/visibility logic remain unchanged. No opacity change to canvas, handoff, fullscreen, physical turn, or shadow. |
| Skeleton and shimmer | Preserve the existing `--skeleton-duration` and single viewport/tab visibility observer. CSS loop is linear and paused outside the viewport; reduced motion has no animation. No Motion runtime for loading surfaces. |
| `PodcastTimeline` | Linear progress/position timings use the explicit progress role. During pointer preview both fill and thumb are immediate (no tween), clamped to the real range; on keyboard or playback updates transition is linear and does not overshoot. Thumb opacity uses ink timing. No changes to player state, media duration, or seeking. |
| Article gallery and TOC | Gallery retains existing monotonic pagination timing for the marker width and scroll snapping, with opacity assigned to the ink role. TOC indicator width uses progress timing and color uses ink timing. Actual active state comes from scroll position, not animation. TOC expansion and gallery panel geometry unchanged. There is no separate scalar reading progress component in the current app. |
| Non-micro trajectories | Cover tilt, route/list reveals, search/menu/dialog opening, floating panel stack, reader modes/fullscreen/flip, Lenis and smooth scroll remain owned by existing implementations. |

## Semantic CSS roles

`tokens.motion.css` extends the existing contract with aliases; all start at the existing feedback timing (180ms, zero under reduced motion). No separate magic duration in pages.

- `--motion-ink`: color, background, opacity of a low-amplitude visual mark, existing monotonic easing.
- `--motion-image-reveal`: decoded image opacity and corresponding transient placeholder surface, existing monotonic easing.
- `--motion-progress`: actual position/indicator feedback. Linear for media time, monotonic easing for known discrete TOC marker endpoints. Gallery width retains `--motion-pagination` (320ms).
- Existing `--motion-content-swap` controls the rank/play reveal, not a spring. The registered number is a local interpolation value, not a central design token.
- Existing `--motion-feedback`, B control and segment springs and directional resize tokens remain unchanged. No replacement of `--motion-easing`, which is shared by protected spatial behavior and scrolling.

## Verification

New `motion-microinteractions.spec.ts` covers real shared components and routes in desktop/mobile Chromium and the WebKit gate: semantic transition ownership, chart opacity and native geometry through reversals, actual timeline position during drag and keyboard, delayed real image response with placeholder continuity, shimmer running/paused/reduced, gallery marker bounds and real article TOC selection. Where frame sampling requires it, the test verifies the actual 180ms computed duration, then stretches only the local test scope to sample intermediate frames on slower software WebKit; production values remain unchanged.

Final clean browser run: **194/194 Chromium** (3.8 min; full desktop/mobile regression, including PDF canvas, mode transitions, fullscreen, physical turns, shadow, and panel stack) and **54/54 WebKit** (1.8 min; complete focused desktop/mobile motion suite). The 12 new tests pass on each engine. WebKit runs on Linux with Safari-like profiles, not physical macOS/iOS devices.

Static checks passed: design-system scan (61 components, 189 central tokens, 39 documented pre-existing literal allowances, zero unexpected literals, unresolved or unused central tokens, or registry errors), typecheck, lint, 50/50 unit tests, production and showcase builds. No package or lockfile change.

| Production artifact | Stage 4 | Stage 5B |
| --- | ---: | ---: |
| Initial JS (Vite, kB / gzip kB) | 351.72 / 130.45 | 351.72 / 130.45 |
| Recursive JS (B / gzip B) | 1,375,222 / 433,703 | 1,375,337 / 433,683 |
| Recursive CSS (B / gzip B) | 99,891 / 22,438 | 100,652 / 22,536 |

The CSS roles add 98 compressed CSS bytes; aggregate compressed JS is 20 bytes smaller in this build. The initial entry is unchanged at Vite's output precision. As in [stage 4](motion-acceptance.md), each file is compressed individually, worker `.mjs` excluded; these are artifact measurements, not proof of device-level speed.

## Manual acceptance

Open `/showcase.html#motion` → section 06, which links to actual chart, timeline, covers and article body examples (no duplicate implementations).

1. On desktop hover/Tab over several idle podcast rows rapidly, then move focus elsewhere. The number and play glyph must not overlap. On mobile the glyph is always visible; cancel/pause/retry remains available.
2. On the catalog or article, load images over a throttled connection. The placeholder should remain until the image begins revealing, without a sudden background flash. Skeleton should animate only while visible, and not with reduced motion.
3. Drag the audio timeline continuously, then press Home/End; the indicator must not lag behind the pointer while dragging or pass beyond either endpoint. Choose photos and scroll article headings; markers track actual slide/section.
4. Links and cards change colors softly, with no added bouncing or geometry change. Check actual Safari/iOS, and confirm the previously accepted PDF transitions still look identical.
5. The next stage is C (spatial transitions), after accepting this stage. No PDF spring is added.
