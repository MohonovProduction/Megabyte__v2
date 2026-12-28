# Motion system — stage 0 baseline

Reference: `3ce6214934771af8b1716e1f92be83c24ba21908` (main, 2026-12-28). This checkpoint records the existing behavior before adding Motion for Vue. Nothing in application source changes in this commit.

## Inventory and ownership

| Role | Current owners | Direction |
| --- | --- | --- |
| Control feedback | BaseButton, IconButton, BaseChip, SegmentedControl, PodcastPlayButton; DatePicker, MultiSelect, CatalogFilters, FilterPopover | Token-driven Motion spring on the visual layer; retain CSS color, focus and native interactions. |
| Control consumers | SiteHeader, MobileMenu, AnchorHeading, ContentPagination, ArticleContents, ArticleGallery, DialogSheet, PdfDownloadButton, PdfReader, PdfSheet, ContentStatus, PageStatus, PodcastPlayer, EpisodeCard, PodcastChartRow, PodcastChart, PodcastReleases, PodcastRail, PodcastPage, FeedSection, HeroSection, HeroSectionTabs, LatestReleaseHero, LatestPaper, HomePage, NewspaperPage, NewspapersPage, AboutPage, AppLayout | Inherit shared control behavior rather than adding page-specific springs. Check native controls separately. |
| Local content/size | PodcastPlayButton, MotionSwap, EditorialList, HeroSectionTabs, PodcastRail, LatestReleaseHero, archive categories, PodcastPage sort | Evaluate real content size vs. visual layout projection; shrink anticipation+spring only for approved local containers. Preserve slots, mounted playback and page position. |
| Colors, opacity, shadows, progress | motion.css, editorial.css, editorial-controls.css, header.css, reader.css, reader-controls.css, player.css, AppIcon, DecodedImage, PdfSheet, PodcastTimeline, PodcastChartRow, ArticleGallery, AnchorHeading, BaseChip, EpisodeCard, AboutPage, ArticlesPage | CSS/time-based, monotonic where position or alpha must be exact; no global spring. |
| Menus, panels, route reveal | SiteHeader, MobileMenu, DialogSheet, FilterPopover, ArticleContents, AppLayout, motion.css | Calm spatial roles; migrate only when a later stage demonstrates benefit. |
| Specialized/guarded | PdfReader sheet snapshots, opaque handoff, native fullscreen and fallback, 3D flip/shadow/cover, PdfReader scroll anchoring; PodcastPlayer/reader floating-panel stack; EditorialCover/coverTilt; pageScroll.ts, wheelScroll.ts (Lenis) | Keep existing rendering and gesture algorithms. No new spring over these surfaces; verify regression. |

Baseline source search found CSS transition/animation declarations in 23 CSS/Vue files (including Tailwind theme) and WAAPI/requestAnimationFrame/scroll calls in 7 Vue/TypeScript files. The sources of timing are `tokens.css` (feedback 180ms, list 320ms, panel 400ms, flip 560ms; reduced motion zeros these), `motion.css`, `utils/motion.ts` (measured height and duration parsing), and scoped/domain rules. `wheelScroll.ts` also consumes the current easing; changing it globally would change scroll. No production module imports Motion for Vue yet.

## Reproducible checks

Run from the reference checkout using Node 24 and its lockfile:

```sh
npm ci
npm run check:ds
npm run typecheck
npm run lint
npm test
npm run build
npm run showcase:build
npx playwright install chromium
npm run test:ui -- --workers=2
```

Measured locally at reference (Node 24.24, Chromium desktop and Pixel 7 emulation, two workers; no claim of real Safari/Firefox):

- Design-system scan: 60 components, 170 central tokens, 39 documented literal allowances, zero missing registry entries, unresolved variables, or unexpected/stale allowances.
- Typecheck, lint, production build and showcase build passed.
- 46/46 unit tests; 146/146 browser tests (2.8 min). Existing browser suite includes frame/opacity checks for PDF reader mode/fullscreen handoff, scroll position, flip interruption, stack behavior, keyboard focus, touch, reduced motion and responsive screenshots at 375/768/1440. Baseline screenshots were captured in the local test results; fixtures rather than live production APIs.
- Initial production JS entry reported by Vite: 259.24 kB / 96.26 kB gzip. Aggregate artifact JS and CSS below, in decimal bytes, each file gzipped separately (Python gzip default compression, not network transfer or initial payload).

| Output | JS bytes / gzip | CSS bytes / gzip |
| --- | ---: | ---: |
| Production | 1,279,287 / 398,249 | 95,461 / 21,637 |
| Showcase | 1,237,681 / 370,834 | 97,206 / 18,291 |

Compare both the aggregate bytes and entry/route chunks after each implementation stage. Compare frame times on the same fixtures/viewports and use real Safari/Firefox for manual acceptance. No CPU/GPU improvement is claimed from file sizes alone.

## Migration gates

Stage 1 is foundation and free showcase comparison only: CSS semantic motion tokens, typed access, prefers-reduced-motion policy, localized examples using `motion-v`. No Studio/Motion+ or production adoption yet. Approve the interaction, indicator and resize motion separately. Subsequent commits introduce production control behavior and content swaps, then review the remaining application surfaces. Preserve the existing reader/page flip/scroll algorithms and their tested geometry.
