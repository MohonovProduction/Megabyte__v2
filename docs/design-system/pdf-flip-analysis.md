# PDF page-turn analysis

## Observed defect

The existing book mode rotates the outgoing sheet through 180 degrees and makes the rest of the outgoing spread fade. The destination spread becomes the layout base before the animation starts. This is not a two-sided physical leaf: its back is hidden, the destination left/right images are already underneath it, and there is no shared moving spine between the outgoing and incoming spreads. The centered single-cover layout changes the hinge location rather than smoothly opening the book.

The reader also uses the editorial cover perspective token (800px) for the full book. A local Chromium inspection of the six-page showcase at a 1440px viewport measured a 458 × 641px page and a 928px book. At 50% of the existing rotation its projected bounding-box height was about 1500px in both directions. The clipped rendering and perspective distortion are therefore reproducible independently of the PDF content. For a cover, the hinge is at x=599px (when opening the front) rather than the spread's right-page x=834px. The immediate destination spread layout and independent hinge account for the abrupt shift. Existing tests verify a rotation exists and navigation reaches the correct spread; they do not verify its intermediate frames.

## Candidates

| Engine | Source / license | Advantages | Costs for this project |
| --- | --- | --- | --- |
| StPageFlip (page-flip 2.0.7) | [Repository and MIT license](https://github.com/Nodlik/StPageFlip), [demo](https://nodlik.github.io/StPageFlip/) | Separate front cover, true front/back leaf, folding and shadow, portrait mode, no runtime npm dependencies. Browser JS in inspected package: 44,058 bytes uncompressed. | Fixed book geometry, hard-cover setting and internal page/DOM ownership; [newspaper soft-cover limitation](https://github.com/Nodlik/StPageFlip/issues/20). [Spread grouping source](https://github.com/Nodlik/StPageFlip/blob/master/src/Collection/PageCollection.ts) pairs odd-length final pages. Need a PDF.js adapter, explicit lazy rendering/cleanup, and checks for cloned canvas content: DOM canvas cloning does not copy bitmap pixels. Last registry update in May 2022. |
| flipbook-vue 1.0.0-beta.4 | [Repository, usage and live demo](https://github.com/ts1/flipbook-vue) ([demo](https://ts1.github.io/flipbook-vue/)); npm package declares MIT | Vue 3 component with cover centering, curved segmented surfaces, swipe and slot controls. | Expects image URLs with uniform aspect ratios, not existing PDF canvas components; conversion, object URL lifetime, cache and mixed-size policy needed. Beta package last registry update January 2023. |
| pdflip | [Repository and BSD-3-Clause license](https://github.com/WapplerSystems/pdflip) | PDF.js directly, lazy loading, optional recognition of pages containing two printed pages; a more complete viewer. | Would duplicate much of the existing viewer: PDF.js lifecycle, page mapping, accessibility and toolbar. Its own controls/theme and split-spread semantics would have to be disabled or adapted. Not selected without a separate integration prototype. |
| Turn.js | [Repository](https://github.com/blasten/turn.js) | Established book effect; book centering in newer version. | Requires jQuery. Repository describes third release as noncommercial BSD; fourth release separately distributed. Inappropriate dependency/licensing choice here. |

Inspected documentation/source and downloaded npm package metadata for the first two. No external runtime dependency added; third-party browser/device performance is not yet verified.

## Recommendation: a dedicated two-sided leaf renderer

Keep PDF.js, PdfSheet's lazy loading, current page number model, three reader modes, accessible IconButton toolbar, breakpoint, and tokens. Refactor only the flip-mode stage (a dedicated component and pure transition model). Use the StPageFlip/flipbook-vue demos as visual references; do not make a library choice before comparing a short local prototype. A native two-sided renderer is the best first prototype because a full viewer replacement is disproportionate to this defect.

- Freeze both source and destination geometry at turn initiation. Use a two-slot book coordinate system and keep a shared spine; translate the entire book by the necessary amount as a centered cover opens/closes. Never reflow the grid or switch the base height before the animation.
- Forward inner leaf: front = old right page; back = next left page. Old left page stays visible; next right page lies underneath. Reverse is the exact inverse. Use two correctly oriented faces with backface visibility and correct stacking; avoid cross-fading entire pages.
- Front opening: page 1 starts centered, rotates around its left edge and reveals page 2 on its reverse; page 3 is the right sheet. Animate the spine/whole stage from the centered-cover location to the open-spread location. Closing back to page 1 is the inverse.
- Back closing: right side of the final spread turns over, with last page as reverse, while the spine/whole stage moves smoothly to the centered last-page position. Opening from the back cover is the inverse. Example even count: [1] -> [2,3] -> [4,5] -> [6].
- Compact mode is a single-page turn, with no transient second-page slot or horizontal overflow. Mixed formats fit their own slot; preserve aspect ratio and avoid scaling a canvas by perspective near a camera plane. Geometry-derived perspective or orthographic/weak perspective should be tested rather than reusing the 800px editorial card token.
- Preserve at most six document-page canvases (active and adjacent spreads); only inexpensive temporary face surfaces if needed. Do not fetch or rasterize entire journals. Wait for both visible faces, handle slow/error loads without deadlock, clean up on mode/size/route transitions. The PDF storage CORS range issue remains independent.
- Existing motion duration/easing tokens, reduced motion without intermediate transforms, and intentional shadows on the leaf only; no toolbar shadow, new raw design values or second design system. Keep complex animation styles owned by the book component rather than general layout CSS.

## Confirmed pagination policy

The printed issues use an even number of physical PDF pages: first and last are single covers, all interior pages are paired. No virtual blank sheets or changes to the archive pagination are required. The model still handles an unexpected odd or one-page PDF safely without inventing pages.

## Acceptance and development sequence

1. Produce isolated six-page color/numbered demo comparing the current behavior, a native two-sided prototype and StPageFlip if useful. Inspect forward/back plans and still frames at 0/25/50/75/100%. The back face must show the correct next or previous physical page, not a mirrored duplicate.
2. Implement cover opening, inner turns and back closing as explicit separate transition kinds, with mirrored reverse paths. Test stable spine and continuous stage position/height. No flash, clipped giant page, blank frame, or jump between states. Keep counter and current page change synchronized with animation completion.
3. Add deterministic geometry/transition tests for counts 0,1,2,3,5,6,8,54, mixed dimensions, and at least 3–4 repeated rapid or canceled turns. Assert render count, actual face identity, navigation and no overflow in addition to screenshot frames; resize or mode switch must retain active page.
4. Verify desktop and phone, touch horizontal vs vertical scroll, keyboard, reduced motion and Safari/Firefox as available, then replay original newspaper #291 (8 pages), NewTone #283 (54 pages) and a long issue such as #273. Compare first/last transitions and middle turns, memory/canvas count and perceived smoothness; no regressions in one/two-page modes.
5. Keep implementation in a separate commit and review the visual result before merge.

## Implementation and verification

The selected implementation is the native two-sided leaf, not a new viewer dependency. The StPageFlip 2.0.7 HTML prototype navigated a six-page fixture as 1, 2–3, 4–5, 6, but the last cover occupied the left slot of the 800px book instead of centering; integrating PDF canvas lifecycles and custom centering would add complexity. The native implementation uses one stage translated from -25% (front cover) through 0% (interior spreads) to +25% (back cover). Each page stays the same slot width and aspect ratio. Adjacent slots meet at the spine in book mode only; the two-page scrolling mode retains its token gap.

Both physical faces share the same hinge and 180-degree turn. They have opposite backfaces, not a duplicated or mirrored page. Orthographic rotation intentionally avoids the prior perspective blow-up; the existing motion and paper-shadow tokens remain in use. This is a hinged turn rather than a full deformable-paper curl. The stage height interpolates for differently sized PDFs; compact mode turns one visible page and reduced motion skips animations. A slow or failed page navigates to its loading/error state instead of animating an unavailable canvas. Buffers use spread opacity (a loaded child canvas can override inherited visibility), preventing unrelated pages from appearing during closure.

Chromium inspection compared frames at 15/40/60/85% for front and back covers in each direction; all four sequences showed only their intended pages after the buffer correction. Automated frame checks sample 0/25/50/75/99%, assert aligned projected faces, stable page height, stage shift, face orientation and bounded canvas allocation. The original issue #291 (8 pages, 2.7MB) and NewTone #283 (54 pages, 49MB) were downloaded from the public API/storage and replayed against the local app. Their first and last turns, both directions, had correct physical faces and counters, no page exceptions, and at most five canvases in those cover transitions. This is testing local delivery of the original PDFs, not a production CORS or range-network test. Safari/Firefox and a physical phone remain manual acceptance checks.

Toolbar hint and shadow removal were a separate earlier fix. This implementation changes flip mode only; no new dependencies or backend changes.
