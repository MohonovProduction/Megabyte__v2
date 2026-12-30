# Home hero: latest materials

## Scope and design contract

The default home hero (`HeroSectionTabs`) uses the same page grid, header, BaseChip controls and motion roles as the rest of the site. The old `?hero=old` comparison, the sections below the hero, PDF reader and player stack are unchanged.

- One latest item and up to five subsequent articles, six stories or six podcast episodes on desktop (≥1200px); tablet and phone retain three subsequent items. Articles use the latest catalog page (stable server order on equal dates); podcasts use the shared collected episode data filtered to published releases, not a second API call or audio probe (the five-item carousel remains unchanged); stories use the temporary editorial catalog with verified descriptions (#29, pending #28 API).
- A featured landscape 16:10 cover for articles and stories, square 1:1 for podcasts. On desktop all three primary covers have equal height; square covers are centered within the primary column. Links on the right open their actual article/story or existing podcast series route. In the podcast state, the featured button sits by the title; each right row has a separate icon playback button. Switching tabs has no playback side effects.
- Desktop 7/5 and tablet 4/4 column spans use the existing 1280px page container and 16/24/48 gutters. Chips and the right column stay at the same grid coordinates through content changes. Mobile reads chips, main material, then the three text rows. This and the 720px desktop height are working acceptance parameters specified when implementation was approved.
- Desktop first-screen budget at ordinary windows 1200px wide or more and 720px high or more: the cover is constrained by viewport minus existing header and spacing tokens, two title lines and up to three lead lines. Desktop right rows use the existing compact title role, 12px row gaps and 4px content gaps in shorter windows; from 900px height the ordinary title role, 16px row gaps and two description lines return. Tablet and phone preserve existing spacing and typography. Article date and all playback tap targets are retained. The skeleton matches each responsive count and compact text role. The whole title remains link text and in the accessibility tree. No fixed clipping/small-window scroll trap; lower windows use natural document scrolling. Tests check the absolute bottom (not just the viewport-relative rectangle).
- Existing `ArticleCard` featured/text styles, `ArchiveCard` featured/text variants, `EpisodeCard` hero variant, `EditorialCover`/`PodcastCover`, `PodcastPlayButton` and `EditorialSkeleton` are composed without a second component library or private colors/spacing.

## Motion and state ownership

Both sides use `MotionSwap` keyed from one selected/loading state. The chips live outside the animated panels. Departure remains inert and out of layout (including the no-motion frame on WebKit). Under reduced motion the old layer is immediately hidden. Natural sizing and bounded motion remain the shared measured-height role. Skeletons reserve the same cover aspect, text roles and playback tap target. Empty and error/retry states respect API results; stories remain locally available.

## Manual acceptance

1. Desktop at 1200×720 / 1280×720 / 1440×900: all three states fit above the first fold with header, same chips/list position and cover height, and no clipped controls. Verify with real long headings and descriptions.
2. Phone and tablet: chips remain discoverable, no horizontal overflow, normal vertical scroll, square and landscape covers retain aspect ratio.
3. Click article/story links and episode title (opens its current series route); click the episode playback icon separately. Changing tab during play must not restart, pause or replace the queue.
4. Try fast reversals, keyboard focus, reduced motion and delayed API. Loading placeholder → ready/error should not stack two layouts or leave inaccessible controls active.

`tests/browser/hero-redesign.spec.ts` covers these contracts with controlled responses, including an unpublished future podcast, actual silent audio, API failure/retry, empty and shape checks across desktop/tablet/mobile. `hero-chips.spec.ts` preserves shared chip metrics. The dedicated WebKit gate includes the new browser spec, and the showcase contract verifies the same composite with local fixture assets.
