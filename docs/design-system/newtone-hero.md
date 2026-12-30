# NewTone on the home page

## Contract and ownership

The home print section uses the existing 4/8/12-column page grid, with 4+4
tablet / 6+6 desktop tracks and stacked phone layout, section typography and
spacing roles. The supplied wireframe is implemented as an editorial
description, one featured issue, the existing BaseButton archive link and a
single paginated row of older issues. A component token
`--newtone-archive-columns` sets both the visual column count and logical page
size (2 / 4 / 5 at the shared 768/1200 breakpoints). The row reuses
ArchiveSection, EditorialList, ArchiveCard (8/4 caption spacing), and
ContentPagination. The dedicated archive stays incremental.

NewTone metadata comes from `GET /api/papers/newton/`. The current catalogue
is small (58 entries at inspection); collect its paginated metadata without
prefetching the covers/PDFs, deduplicate IDs, exclude invalid/unpublished
releases, sort by date then ID, and reserve the latest for 3D. Page change
and responsive row resizing never change the featured issue or reset its
scene. Newspaper and podcast carousels keep their original interaction.

## Physical model and WebGL

`src/assets/models/newtone.glb` is the supplied Blender export (716,424
bytes, 215 × 270 × 5 mm). The exact asset is retained, including the
normal-map grain and one page-edge texture. Its glTF materials are
`cover_front`, `cover_back`, `spine`, `pages`; front UVs map the cover
without flipping, back UVs are independently oriented. The .blend source
is kept by the author; it is not needed in the web build.

Three.js and GLTFLoader are dynamically imported only near the model's
viewport. The front uses the selected issue's original storage image:
`/_next/image` currently lacks CORS and cannot supply a GPU texture (API #46).
The original is fetched once, downsampled to at most 1536 pixels on its
longest edge, uploaded as sRGB, and sampled at the binding edge to color the
spine and a solid back. The rear remains solid until a dedicated back-cover
URL is available (API #47); **the homepage never downloads a PDF**. The DOM fallback
and archive cards use the existing responsive optimizer. No new backend
or image proxy is introduced.

The Three.js scene is the sole rotation owner. No autoplay, inertial spin,
requestAnimationFrame loop, or Motion-v transform on the scene. Respond
to direct drag, keyboard arrows and Home (initial angle), resize and
viewport re-entry; touch keeps native vertical page scrolling and pinch
zoom, horizontal drag rotates. Tap/Enter opens the currently featured issue;
a drag must not navigate. Reduced motion does not disable direct control.
The canvas remains decorative to assistive technology; the link has an
accessible issue name. Renderer, geometry, textures, image bitmaps and
listeners are disposed on route exit. Unsupported WebGL, failed image/model
and context loss fall back to a normal optimized cover with the same link.

## Acceptance

- 320, 390, 767, 768, 1199, 1200, 1440 widths; row holds 2/4/5 cards
  at the agreed breakpoints, no overflow, name and date, loading geometry.
- Latest published issue only in 3D; other editions do not include it,
  next/last pages have correct IDs, pagination leaves the model angle intact.
- Rotate with mouse and mobile touch; vertical scrolling and subsequent taps
  work; Arrow keys and Home work. No automatic motion or PDF fetch.
- Check normal and reduced motion and blocked WebGL/original texture.
- Inspect actual device Safari/iOS, in addition to automated Chromium
  and Linux WebKit. Confirm the lighting and initial view visually.
