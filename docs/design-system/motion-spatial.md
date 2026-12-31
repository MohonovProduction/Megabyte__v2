# Motion system — stage 5C: measured spatial transitions

Base: `1a8a1c7` (`motion-microinteractions`, [PR #24](https://github.com/MohonovProduction/Megabyte__v2/pull/24)). Separate stacked PR for section C. Control B, segment B and directional **local** resize springs remain unchanged. No paid tooling, additional runtime dependency, or global easing change.

## Spatial ownership

| Surface | Executor and decision |
| --- | --- |
| `MotionSwap`, hero tabs, PodcastRail, release caption, paper archive categories | Shared `useMeasuredHeight` in `src/motion/measuredHeight.ts`. Motion-v owns **actual logical block-size** with a bounded tween; neighbouring content moves in layout, not via parent-scale distortion. Vue/CSS owns opacity and translation of panels. The live slot and data are authoritative; original size and clipping are restored. Mounted alternate panels retain pagination and playback. Keyed outgoing surfaces are inert/aria-hidden, and an older departing surface is concealed if a rapid second change arrives. |
| Paper category URLs | Sibling newspaper/NewTone routes share the archive component key; switches use MotionSwap, not a simultaneous route-page fade and remount of the whole shell. Category content/request ownership and existing router scroll behavior remain intact. The protected paper-issue key and old URL compatibility remain unchanged. |
| `EditorialList` | Same measured Motion-v tween, using the list role. Existing WAAPI directional pagination/swipe remains: it is appropriate for two exact coordinated displaced grids. Capture current CSS translate + actual WAAPI transform **before** cancelling a prior animation. An inert, aria-hidden old-grid snapshot has no duplicate IDs; the live grid is the only interaction target. Remove the stale snapshot, retarget from the current visual offset, and clear snapshots/exits when reduced motion changes or the component unmounts. Retain skeleton→content fade and actual request/gesture behavior. Append-only archive/author lists use natural block size instead of a fixed old height, so the observer targets the real tail after insertion; existing numbered lists retain measured height and page transitions. |
| `PodcastPage` episode ordering | Existing Vue TransitionGroup FLIP, using the panel role; reorders real node identities with no spring/overshoot. Do not move to a second simultaneous layout transform executor. |
| `SiteHeader`, `MobileMenu`, route page | Keep current CSS choreography, native links, search focus restoration, header scroll suppression. Explicit spatial timing roles: list enter (320ms), exit (180ms), panel (400ms). Mobile menu uses its own bounded entry role below. Route-page is opacity-only. Leaving surfaces are marked inert/aria-hidden until removal or transition cancellation, not merely pointer-events:none. Header geometry uses existing calm tokens; no new width or scroll behavior. |
| `MobileMenu` surface and item reveal | Menu enters from 24px below using the shared surface reveal spring (see current profile below), with a local upward overshoot under 4px and monotonic opacity; leave remains unchanged. Plain links reveal upward 4px over 180ms, starting 80ms into entrance with 45ms staggering (the last completes at 440ms). A focused link is immediately painted; interrupted entrance retains in-progress item animation and never restarts it on close. Reduced motion is immediate. The toggle icon and native navigation/focus contract stay unchanged. |
| `FilterPopover` | Desktop stays anchored absolute overlay. On compact layout use a real in-flow wrapper, shared measured height (no snap in neighbouring filters). The dedicated local positional entrance spring and monotonic native exit are described in the follow-up below. Outgoing panel is inert/aria-hidden. |
| `DialogSheet`, `BottomSheet`, catalog filters, article TOC | Native dialog, not a custom overlay. Calm translate/opacity entry; desktop short exit, mobile dedicated 400ms exit with restrained anticipation and a later monotonic fade. With CSS overlay/discrete support (confirmed Chromium) close immediately releases modal/focus while CSS keeps a visual, inert exit. Linux WebKit supports discrete transitions but **not** CSS overlay; normal dismissal there first plays the actual exit while the native modal remains inert, then closes it and restores focus. No timeout guesses; use the actual transition promises and guard stale completion/reopening. Reduced motion closes immediately. Navigation (`close(false)`, such as TOC jump) always releases the native modal synchronously, including WebKit; on engines without overlay support this navigation exit may be instant rather than block the heading focus. Conditional BottomSheet mounts until its visual exit finishes, not a second accessible dialog. |
| TOC expanded/collapsed rail and heading links | Existing geometry and focus retained, use spatial list role for width/height/ink transitions. |
| Cover tilt and release art stack | Specialized physical geometry remains the single transform owner. Touch/pen horizontal swipes call the existing turn/flip once per gesture; native pan-y/pinch remains available, cover taps and keyboard/arrow buttons are retained. The next-frame swipe selection preserves native touchend before replacing a cover link; podcast playback remains independent. No competing transform or arbitrary overshoot added. |
| Player / PDF hot bar stack, scroll/Lenis, PDF canvas and fullscreen, page flip/shadow | Protected. No changes to PDF reader/physical turn, global easing, scroll controller or player stack algorithms. Section D is regression-only; control changes inside reading UI remain the accepted local behavior. |

## Measured layout contract

- CSS tokens: `--motion-spatial-panel` remains alias of 400ms panel; new aliases for list (320ms), exit (180ms) and spatial offset (existing spacing). Reduced motion follows the original zero durations. TypeScript resolves the existing monotonic cubic-bezier, validates its control points, and selects a Motion-v tween (never a spring for a large surface). No new global easing.
- Capture used block size before Vue updates; temporarily remove **only** the owned inline block-size constraint to measure the natural target in the same render turn. The MotionValue writes actual CSS block size. During the animation a direct-child ResizeObserver retargets from the current layout height to the newest natural target, using remaining time when possible, not a new anticipation effect. It does not observe its own animated host; it is disconnected when settled. Viewport listener exists only during an active resize.
- Release size and clip attribute after reaching the actual current target. Restore on interruption, disappearing route/component, viewport reflow, and live reduced-motion change. Multiple native controls and domain state never depend on animation completion.
- Preserve CSS and WAAPI when their ownership is already appropriate. In particular a generic FLIP/layout transform would only visually project height, leaving neighbouring content at the final position and stretching the panel, so measured height is more appropriate for this case. No new universal animation manager.
- Existing `utils/motion.ts` retains shared duration parsing used by the PDF reader and page WAAPI; its old one-shot height animation is replaced by the shared measured-height owner. No change to PDF parsing.

## Verification

New `motion-spatial.spec.ts` covers the production MotionSwap and actual routes: normal and interrupted real-height changes, async content retargeting, mounted and keyed panels, snapshot direction/reversal, reduced-motion cleanup, native dialog visual exit and focus (including WebKit without overlay), in-flow mobile filter, desktop overlay, rapid search/mobile menu state, episode FLIP, canonical archive-sibling swap without remount, and native TOC navigation before heading focus. Tests use actual CSS roles; a prolonged local test scope samples slow software WebKit without changing production values. Existing PDF, fullscreen masks, flip, hot bar, header focus, routes, image/fallback and playback regression suites are retained.

A diagnostic sampled actual 180ms sheet dismissal: Chromium kept a painted closed dialog and interpolated opacity/translate until hidden; WebKit's native immediate close initially hid it at once, so the capability-based fallback above was added. Repeated sampling confirmed a continuous opacity/translate exit in both engines, with WebKit native close occurring after its real transitions. This is native Linux WebKit with Safari-like emulation, not real macOS/iOS Safari.

Final Chromium regression: **212/212** (4.4 min, complete desktop/mobile including all protected PDF checks), followed by 2/2 targeted Chromium tests on the corrected selector. All 18 new spatial cases pass in both engines. In the first complete WebKit run, 71/72 passed; the mobile bottom-sheet assertion incorrectly required a dialog element to still exist just after its correct removal. Changed the assertion to count open dialogs (zero), without changing production code. Second complete WebKit run: 71/72, all new spatial tests green; the pre-existing showcase height-preview sampling test measured 107.8125px rather than a required peak above 108px for a 106px target. The approved B/.35 growth tuning and its production regression tests were unchanged. Original isolated desktop WebKit repeats were 2/3 (one shrink-undershoot sample also missed the existing fractional threshold). The preview test now first asserts exactly the production 340ms/.35/.16 tokens, then prolongs only its local showcase test scope to 850ms, preserving both original overshoot thresholds and the physical spring. Desktop WebKit repeats 3/3, mobile WebKit 1/1 and both Chromium profiles 2/2 passed on the updated sampling. The corrected bottom-sheet check also passed in both Chromium profiles and the second full WebKit run. All 72 distinct WebKit cases have therefore passed across runs; a single final clean full WebKit run with the two test-only improvements has not been claimed, and the PR CI runs that complete suite.

Static checks passed: 61 components, 192 central tokens, 39 documented pre-existing literal allowances, zero unexpected literals, unresolved or unused central tokens, or registry errors. Typecheck, lint, 50/50 unit tests, production and showcase builds passed. No package or lockfile change.

| Production artifact | 5B | 5C |
| --- | ---: | ---: |
| Initial JS (Vite, kB / gzip kB) | 351.72 / 130.45 | 352.84 / 130.79 |
| Recursive JS (B / gzip B) | 1,375,337 / 433,683 | 1,380,364 / 435,577 |
| Recursive CSS (B / gzip B) | 100,652 / 22,536 | 102,857 / 22,887 |

Initial entry adds 0.34 kB gzip; the cumulative compressed JS artifact grows by 1,894 bytes; CSS by 351 bytes. Same measurement method as 5B: recursive files compressed individually, worker `.mjs` excluded; not device performance. The shared runtime was already present.

Controlled headless Chromium comparison of the optimized showcase builds, 5B vs 5C: same actual PodcastRail, warmed fonts, six fast alternating tab actions (120ms apart), three 1.8-second samples per device profile. Median per-run p95 of RAF intervals and total observed long tasks:

| Profile | 5B p95 / max frame / long tasks | 5C p95 / max frame / long tasks |
| --- | ---: | ---: |
| Desktop | 17.8 / 29.1 ms / 0 | 18.2 / 50.7 ms / 2 |
| Pixel 7 emulation | 40.3 / 113.7 ms / 8 | 46.4 / 67.0 ms / 9 |

Median interval stayed ~16.7ms in all samples; median mobile frame count improved from 91 to 97 per sequence, but p95 and long-task counts are mixed. Both versions already have substantially slower outliers on the mobile-emulated heavy showcase in this stress scenario. Do not claim performance improvement from the new runtime or infer real iPhone behavior; real-device profiling is a useful follow-up. The reason for the measured-height migration is verified interruption, retargeting and cleanup correctness, not a promised frame-rate improvement.

## Manual acceptance

1. `/showcase.html#motion` → **07**: switch among three panel heights quickly, add/remove rows during growth, and verify reduced motion. There is no bounce on the large panel; it settles to its natural height.
2. Actual home: switch hero tabs and podcast series, load more and return to the playing releases. Verify playback and preserved mounted panel state.
3. `/paper-materials/newspaper` ↔ `/paper-materials/newtone`: one archive shell, smooth list/content swaps. Numbered-list controls and swipe/trackpad transitions are verified on the continuing numbered catalog routes; interrupt with a reverse direction or resize.
4. `/articles`: open/close header search, mobile menu and filters; use Escape and Tab, reopen quickly. Actual Safari/iOS: confirm native dialog exit, focus and article TOC navigation. Podcast-series page: change sorting repeatedly.
5. Check PDF single/spread/flip, both covers, fullscreen entry/exit, smooth scroll, and player/hot bar coexistence: their previously agreed behavior must be unchanged. Merge the stacked PRs only after acceptance.


## Follow-up — local filter reveal (approved 2026-12-29)

- The original filter-only entrance values (320ms visual duration, .4 bounce, 24px offset; now the shared `--motion-surface-reveal-*` tokens below) drive **only local vertical translation on opening**. Motion-v generates a spring sampled at 60Hz and WAAPI interpolates the small positional keyframes. Its first positive peak is approximately 2.3px beyond the final position, then it settles. It does not scale the panel, modify horizontal centering, or drive its actual layout height. Opacity stays monotonic (180ms); closing remains the existing 320ms positional/180ms opacity tween, with no overshoot. No new dependency or change to profile B, reader/fullscreen or global easing.
- `useFilterReveal` keeps one animation owner per surface. An interrupted enter freezes its computed pose before the calm exit; departing surfaces immediately become inert and aria-hidden. Both WAAPI animations retain their fill until the equivalent final inline state is installed, then release; on enter the final inline state is cleared, on leave the invisible state persists through Vue removal. Native WAAPI does not depend on CSS `linear()` support. A reproduced Linux WebKit frame trace of a CSS-only implementation showed a near-opaque frame returning just before removal; the WAAPI handoff is chosen to prevent that class-cleanup flash. The mobile measured-height wrapper still uses the shared bounded tween and clips during layout; resize does not spring the neighbours. Live reduced-motion preference finishes active transitions before releasing their owners.
- Showcase `#motion`, section 08 points to the actual catalog filter example. New regression samples the downwards overshoot, unit scale, monotonic opacity and mobile height, calm visible exit without rebrightening, rapid interruption, live reduced motion, focus/outside dismissal and compact↔desktop remount. Test verifies production tokens before locally extending time to compensate for sparse software-rendered WebKit frames. A targeted WebKit run of the WAAPI implementation passed all six filter and TOC cases (desktop/mobile); full CI remains the release gate.
- CI #52376458777: 210/212 Chromium passed, but both TOC checks encountered strict-mode ambiguity between “Оглавление” and “Закрыть оглавление”. The preceding separate test-only commit uses exact accessible-name matching, and preserves assertions for synchronous native closure, focus transfer and Escape restoration; no TOC production change.


## Soft landing refinement (2026-12-29)

Keep the accepted role-specific amplitudes and visual durations. The shared
motion tokens now specify physical spring rest thresholds separately for
unitless scale/progress and pixel geometry (`--motion-landing-scalar-*` and
`--motion-landing-pixel-*`). Apply them only to overshooting Motion-v
transitions (button release, horizontal segment indicator, content size and
filter entrance); monotonic hover/press, layout motion and reduced motion
remain unchanged. The generator is allowed to finish its small residual
movement instead of snapping to the target.

The CSS menu and sheet entrance curves have a horizontal tangent at their
endpoint (zero terminal velocity), preserving their prior measured overshoot
and 400ms duration. For the shared floating-player/reader scalar clock, the
4px crest now happens at 62% (248ms), leaving 152ms rather than 96ms to
return using the established symmetric easing. Cookie clearance still uses
that same clock; fullscreen entry/exit, physical page turns and ordinary
exit remain independent. Tested using actual native seeks near the end of
the curve and measured spring-generator residual distance/velocity.

## Shared surface reveal (next iteration)

The catalog `FilterPopover` is the reference, not an average of previous
menu/sheet/player curves. Its original Motion-v visual duration (320 ms),
bounce (.4), local offset (24 px), and scalar rest thresholds (.0002/.004)
are preserved as the semantic `--motion-surface-reveal-*` tokens.
`surfaceRevealFrames()` samples the single spring at 60 Hz. At the approved
values the actual sampled travel crosses the target at about 170 ms,
peaks around 233 ms (2.26 px for that 24 px offset; normalized peak 1.0942),
and reaches the quiet landing threshold around 866.7 ms. The latter is not
a fixed animation duration and includes the subpixel settling tail.

| Surface | One position owner | Entry / exit |
|---|---|---|
| Catalog FilterPopover | WAAPI transform via `useSurfaceReveal` | Downward 24 px, unchanged reference. Existing measured height, horizontal centering, opacity and exit remain independent. |
| MobileMenu | Same WAAPI surface hook | 24 px upwards. Sequential native link animations (80/45/180 ms) and focus-visible override are unchanged. Existing 8 px exit/180 ms symmetric curve. |
| DialogSheet / BottomSheet | Native WAAPI transform on entry; native CSS transition on exit | Use actual sheet travel, including TOC mobile safe-area edge. The native dialog owns top-layer display, backdrop, focus, Escape and exit anticipation in both native discrete-overlay and fallback lifecycle. |
| Managed PodcastPlayer | WAAPI position scalar + independent monotonic opacity on the existing overlay root | Measured offscreen travel. Same sample drives actual transform and the cookie clearance floor; exit remains monotonic 320 ms. |
| Normal PDF hot bar | WAAPI position scalar | Measured offscreen travel; CSS opacity unchanged, 400 ms symmetric exit unchanged. No change to fullscreen handoff/snapshots or the outer stack. |

For a 24 px or shorter local offset the raw sampled trajectory is unchanged.
For longer travel, the role limits the crest to the 4 px spacing token; near
the target the approach smoothly blends into the smaller displacement
scale, then the settling tail uses that same scale. This preserves the
peak timing and a curved (not flat/clipped) crest even for a tall sheet.
No spring drives layout sizing, scroll, or opacity. A leaving surface is
still inert; interrupted movement starts from its actual position. Native
animation fill is released only after the actual final style matches its
settled pose. Reduced motion bypasses or finishes the positional animation.

Scope: header search swaps content inside a fixed shell; it is not a new
floating surface. Cookie notice entry/exit remains its existing monotonic
fade (no new overshoot approved), and its follower keeps using actual panel
geometry and the shared native progress samples. Button/resize/segment
springs, page flip, fullscreen, Lenis and skeletons remain independent.
The inline managed player showcase uses the same production reveal hook;
see Motion Lab sections 08/09 and the linked component demonstrations.

Native-sheet interruption regression: WebKit initially coalesced the
WAAPI cancellation and native CSS owner change, starting the exit from the
underlying resting style rather than the visible entrance pose. Commit
the frozen computed transform before re-enabling native transform
transitions. The seek-based regression checks both enter→exit and
exit→enter continuity within 1 px, then focus and a live reduced-motion
switch. The filter regression seeks its actual WAAPI crest before
resuming the live entrance: sparse software WebKit RAF delivery can skip
the first positive lobe entirely, but the original position, monotonic
layout/opacity, cleanup and interruption checks remain.

### Mobile floating controls and stack

The solo PDF navigation and cookie notice share the burger's safe-area-aware bottom floor and 56px outer control height (44px tap targets). Keep each horizontally centered if it fits; when its edge would meet the burger, clamp only its horizontal position into the available lane. The playing podcast/reader stack reserves that lane, retaining its deliberate front-card lift and rear-card peek. Fullscreen keeps its independent PDF navigation.

Hover entry, hover exit, and panel exchange retarget the outer cards' native transform transitions from the actual current matrices. The same sampled catalog surface spring supplies the easing; the travel budget includes vertical displacement and scaled edges, limiting overshoot to the existing 4px crest and retaining the soft landing. The separate switch hit target/z-order and the inner native player/PDF reveal clocks remain independent. The unacknowledged cookie follows their painted geometry; its own local appearance uses the shared reveal spring and disappearance uses the existing anticipated sheet exit. If a reader/player is already visible the notice approaches/leaves from the free side, preserving clearance. Reduced motion removes local transitions without disabling navigation or dismissal.

The sticky site header uses the same bounded surface-reveal spring when
returning after user scroll, a route change, or keyboard focus. Its native CSS
transform transition retargets from the current painted matrix; hiding remains
monotonic and opacity/background retain their existing roles. The crest is
limited to the shared surface maximum (4 px) and reduced motion snaps. The
PDF reader's navigation and fullscreen guards continue to suppress unintended
header state changes during programmatic reading scroll.

The desktop article TOC measures its real natural expanded width and height in
an inert, invisible measuring rail; its native width/row-height transitions
use the same bounded surface spring on expansion, but a monotonic collapse.
The shared cap applies to the whole rail, not separately to every row. The
mobile TOC retains the native DialogSheet spring and has a 4px line gap;
inactive indicator fill mixes the previous muted color halfway toward paper.
