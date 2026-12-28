# Paper reader follow-up — stage 2

Baseline: paper-materials at 34f7ff0, accepted two-sided page turn. The follow-up leaves physical PDF page ordering, API, route compatibility and the first/last single covers unchanged.

## Agreed interaction and layout

- Newspaper and NewTone archives: caption title and date aligned to the actual visible cover's left edge and width, not centered text or the left of the grid cell. Existing 8/4px token gaps, natural wrapping and skeleton frame retained; home/non-paper variants unchanged.
- Common 960px reader width on large screens for back, heading, download, toolbar and paper; responsive content container on narrow screens. All route navigation buttons audited; paper back had an actual 160px misalignment at 1920px. Other measured buttons already matched their grids and were left alone. See paper-reader-layout.md.
- Shared toolbar skeleton through API, asynchronous component and PDF metadata loading, 68px geometry before/after; failure exits placeholder. Toolbar remains in document flow without floating shadow.
- A shared icon-only variant of SegmentedControl with exclusive selected state, labels, keyboard navigation and 44px targets; text variant unchanged.
- Turning-sheet shadow rises and falls with the existing motion token. Physical front/back faces, page order, shared spine and clipping are unchanged.
- The PDF navigation hot bar is fixed bottom center only while the PDF area is visible. Its entrance/exit animate on existing tokens; the app shell reserves space without changing scroll extent as visibility toggles.
- When a podcast player is active, the two panels form a shared stack. Inactive panel peeks beneath the active one; mouse hover previews it and raises/shrinks the active panel, click swaps. Touch swaps with one tap; rear controls are inert. Audio continues; fullscreen hides the app stack visually without stopping it. Mobile safe-area and menu collision handling use shared geometry/tokens.
- Document page navigation uses Lenis when available (motion duration and easing from tokens); native smooth nested scrolling in fullscreen. New mode layout maintains the physical active page/reading anchor. Short-lived snapshots of at most two visible already-rendered page canvases animate to the new geometry while preserving real PDF rendering/lazy allocation; interruption cancels animations and releases snapshots.
- Fullscreen opens with existing IconButton/Material Symbols or any clicked page/spread (swipe/scroll does not trigger it). Current mode, adaptive single/spread layout and page are preserved; native Fullscreen API where available, fixed viewport fallback otherwise. Only PDF and lower bar, with an explicit exit button, Escape support and restored position/focus.

## Additional verified PDF rendering defect

Actual NewTone #283 page 54 contains a JPX/JPEG 2000 image. Before this follow-up, PDF.js output only the flat background because the bundled worker lacked its auxiliary decoder URL. Now Vite serves/emits the existing installed pdfjs-dist WASM decoder files and JS fallback, including their license notices, under the deployment base. No new dependencies or external CDN requests. A synthetic red/green JPX PDF regression asserts actual rendered pixels, not merely a ready canvas. The real issue's last page visibly renders the 15th anniversary illustration after the fix.

## Acceptance

- 128 browser regressions passed in one full Chromium run before the auxiliary decoder fix. Two additional Chromium tests verified JPEG 2000 image pixels and local asset retrieval. The normal and responsive full-screen paths, 320/390/768/1440/1920 layouts, player stack with real audio, loading stages, six forward/back shadow transitions, reduced motion and mode changes were covered.
- 46 unit tests (including geometry), design-system scanner, typecheck, lint, production build with GitHub Pages base and showcase build. Design-system scanner: 60 components, 170 central tokens, no missing references or unexpected literals.
- Replayed original issue #291 (8 pages, 2.7MB) and #283 (54 pages, 49MB) from downloaded public PDFs/API metadata in Chromium. Native fullscreen at 1440×900, spreads fit viewport with lower bar, last cover visible, exit retains page, reverse flip uses no more than six canvases. No page exceptions. This verifies original files and local delivery, not remote browser range/CORS behavior.
- Manual acceptance remains physical iPhone Safari (especially safe area, touch, fullscreen fallback, rotation) and desktop Safari/Firefox. Check the real archive captions at different cover widths, the hot bar while playing a podcast, mode switches around 4–5 and 52–53, and the final NewTone cover. Issue #20 about all other button state transitions remains separate.

## Visual polish after review

- Fullscreen entry/exit reuses the visible sheet snapshot morph and the shared panel/motion tokens. The opening surface/hot bar fade in; on closing, a temporary pointer-transparent surface fades away while visible pages return to their document geometry. Native browser chrome transitions remain browser-owned; the same reader animation works in the viewport fallback. Reduced motion skips snapshots and motion.
- The counter reserves the widest spread label for the issue, with tabular digits, so cover, inner, one-/two-digit page labels do not change hot-bar width (including the measured stacking geometry).
- Physical flips no longer scroll the document to the next leaf. App shell header scroll detection disregards PDF-driven navigation/compensation while keeping normal upward/downward user scrolling unchanged. Programme-driven layout shifts do not change the header's current visibility.

## Flicker-free snapshot handoff

The last 180ms of the mode/fullscreen morph used reciprocal snapshot and destination opacity animations. Source-over composition of two partly transparent PDF surfaces exposed the background (measured coverage 77%, theoretical minimum 75% for opaque PDF content). Now the snapshot remains opaque until the new PDF sheet reports ready (or a real render error), the destination is restored fully underneath it, and only the upper snapshot fades with the existing feedback token. No fixed timeout can expose an unfinished canvas; cancellation, navigation, reload, reduced motion and component disposal release the pending observer/snapshot. No new tokens, dependencies or changes to the morph geometry. Frame-level regressions assert full coverage, slow rendering past the former timeout, and safe interruption.

## Fullscreen surface synchronization

A frame-level native fullscreen capture showed the new page/skeleton and hot bar arriving about 80ms before the morph. Then the opening animation reset the already-visible bar and fullscreen surface to zero opacity. The fresh page area is now gated from the first fullscreen layout frame until the captured sheets' handoff masks are installed. Native fullscreen keeps its theme-matched opaque surface; the CSS viewport fallback retains a single monotonic background fade, prepared before the layout change. The real hot bar stays visible during entry instead of disappearing and reappearing. On exit, its inert, aria-hidden visual copy remains above the existing veil until the real bar has returned to the app stack and the veil is gone; only that copy then fades on the existing feedback token. Interruption and reduced motion remove all temporary layers. Existing page morph geometry, native/fallback choice, real controls and playback are unchanged. Regressions deliberately delay the native request and sample foreground/background opacity, and verify fallback monotonicity and outgoing bar layering.
