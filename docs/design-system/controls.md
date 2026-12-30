# Interactive primitives

- BaseButton renders a native button, anchor or RouterLink custom anchor. `to` and `href` select link semantics; prefer `to` for internal routes. Native type defaults to button; use submit explicitly. Variants primary, secondary, ghost, quiet, segment; sizes sm/md/lg/icon. The icon size is the canonical square target (44px) with no padding; IconButton delegates geometry to this variant. `disabled` disables native buttons or removes link activation, `busy` blocks repeat activation while preserving focus. Supply accessible text or label.
- IconButton is a BaseButton with the icon size and required accessible label. AppIcon uses `sm` (16), `nav` (18), `md` (20), `search` (22), `lg` (26), `xl` (32); numeric sizes are a compatibility escape hatch.
- BaseChip owns its own focus and selected styles; use filter or segment explicitly. Removal is an action, not an aria-pressed toggle. Segment groups use SegmentedControl with a typed model and mutually exclusive options; routed choices stay actual links and `aria-current`.
- Showcase tests exercise standalone controls, selected/removable state, busy blocking, keyboard focus and desktop/mobile. Existing editorial-button selectors temporarily support nonmigrated legacy callers; do not extend those patterns in new code.

## Диалоги, списки и состояния

- `DialogSheet` owns native dialog lifetime, backdrop, Escape, focus return and scroll lock. `BottomSheet` is the filters adapter; contents navigation intentionally focuses its destination instead of its trigger.
- `ContentStatus` owns retry/loading/empty/end/more UI. Callers own resource state, pagination and observation; use `keepAction` to preserve focus during automatic loading.
- `PageStatus` owns terminal page states and the recovery navigation.
- `EditorialList` owns the grid and accessible list; page-level layout classes define placement only.

## Навигация и подкасты

- `SearchInput variant="header"` and catalog share the same search input contract; the header owns submission and focus return. Native navigation links retain normal link semantics. The fixed mobile-menu trigger is a specialized disclosure, including Escape and focus return.
- `PodcastPlayButton` supports icon and text presentations using one exhaustive `PlaybackStatus` mapping. Release rows use their own layout variant; parent sections no longer reach into row internals.
- The release stack's perspective, angle, movement and scale are intentionally component-local tokens. Motion obeys OS reduced-motion and hover/fine-pointer capabilities; touch users get the same navigation without tilt.

- EditorialCover owns the frame aspect: landscape by default and square for PodcastCover. Do not attach two competing aspect-ratio utilities to a cover.

## ContentPagination: first-page navigation

At the existing content breakpoint (768 px and above), the first page shows
`1 2 3 … N` when more than five pages exist; for at most five pages, display
every page rather than an ellipsis for one missing page. The shared component
owns this logic, so numbered feeds and archives stay consistent. The phone
layout keeps only the current page and previous/next controls via the existing
responsive CSS. Infinite feeds and PDF reader navigation are unaffected.
