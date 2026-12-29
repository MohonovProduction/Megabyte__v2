# Floating podcast player

The managed mini-player follows the supplied desktop mockup (29 December 2026): one rounded white surface, accent play control, neutral next and close controls, a two-line text block, and timeline in a single row. The compact viewport retains two rows, with the full-width timeline below the controls and text.

## Geometry

- Desktop: `--player-width` is 50rem (800px at the existing root scale), `--player-control-size` is 48px, and the surface uses 16px padding versus 12px gaps. This is close to the mockup's roughly 810px panel and 48px buttons, adjusted to the requested padding > gap rule.
- At the existing shell breakpoint (800px), controls retain the 44px shared tap target, with 12px padding and 4px gaps. The smaller gap gives the title room beside the fixed menu even at 320px.
- The title uses the compact type role and the series uses the metadata role. Both are intrinsically single lines with ellipsis; the grid, not the text, owns the width. There is no reserved third status line. Error replaces the complete copy with centrally aligned «Нет аудио», and a persistent visually hidden status reports loading/error.
- The viewport reserve is calculated from actual control rows, timeline tap height, row gap, vertical padding, edge and existing clearance. The panel stack retains ownership of its outer placement, and cookie clearance continues to follow painted geometry. The article contents dialog keeps its prior 46rem width via its independent token.
- The existing shared buttons, timeline, player store and managed WAAPI reveal remain their respective owners; no change to playback or the PDF hot bar.

Browser acceptance exercises real podcast route playback with local silent audio, delayed media and failed media, long titles, geometry at 320/390/1440px, accessible keyboard focus, retry, and viewport clearance.
