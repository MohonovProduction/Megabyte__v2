# NewTone on the home page

## Contract and ownership

The home print section uses the existing 4/8/12-column page grid, with 4+4
tablet / 5+5 centered desktop tracks (outer tracks left empty) and stacked phone
layout (model first, copy below), section typography and spacing roles. Only the title/3D row is inset;
the archive button and 5/4/2 issue grid retain the full page width. On desktop
the 512×576 rotation stage aligns to the inner edge of its five columns rather
than centering a square canvas. A 1.25× preferred neutral size and a small
framing shift keep the cover close to the copy. A fixed camera distance and
focal scale are chosen once per viewport using the whole rotation envelope;
only screen-space framing can pan when a projected edge approaches the canvas.
The camera never zooms during rotation, idle or return. Tablet and phone preserve their former scale. On the
homepage, the existing section gap role is 96/112/144 px on phone/tablet/desktop,
including the newspaper-to-NewTone gap; heading/content spacing is unchanged. The supplied wireframe is implemented as an editorial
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

The Three.js scene is the sole rotation owner. Match the supplied perspective
reference with a 70° camera, the top receding and right edge closer, slight
counterclockwise roll; fit projected model bounds at any rotation. The original Blender Softbox/Strip/Rim rectangular
emitters are recreated from their actual positions, rotations and dimensions,
converting Z-up to Y-up and calibrating radiance for Three.js rather than treating
Blender watts as Three intensity. Diffuse fill preserves the bright lettering
and the existing .3 roughness/normal map gives natural specular highlights.
No new geometry or baked highlights.

Before interaction, a gentle ±6° yaw rocks with a 4.8 s period, only in the actual
viewport. On touch, drag or keyboard focus the hint stops
at its current pose; it never interrupts manual control. After release and
coasting, wait 3 s of inactivity, then return via the shortest yaw arc with
a smooth 800 ms ease-in-out and resume the idle hint. Holding a pointer, a new
gesture, or keyboard input cancels a pending/active return. Drag uses reduced sensitivity and a 65 ms damped angular follower for weight,
then measured angular velocity and an exponential coast with a 230 ms time
constant, speed cap, and imperceptible stop threshold. The vertical axis is
relative to the viewer, so it remains consistent on the back of the magazine.
A new gesture stops inertia immediately. Motion roles are exposed via
the central motion-token bridge; prefers-reduced-motion disables the automatic
hint, coasting and return but retains direct rotation. The custom RAF loop exists only
while visible and moving, pauses when the page is hidden/offscreen, and is
cancelled on disposal. There is no competing Motion-v transform. Respond to
keyboard arrows and Home (initial angle), resize and viewport re-entry; touch
keeps native vertical page scrolling and pinch zoom, horizontal drag rotates. Tap/Enter opens the currently featured issue;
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
  work; Arrow keys and Home work. Idle hint pauses out of view, coast settles
  without navigation, the delayed return resumes the hint, and reduced motion
  disables automatic movement. No PDF fetch.
- Check normal and reduced motion and blocked WebGL/original texture.
- Inspect actual device Safari/iOS, in addition to automated Chromium
  and Linux WebKit. Confirm the lighting and initial view visually.
