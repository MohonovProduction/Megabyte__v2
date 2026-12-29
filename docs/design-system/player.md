# Floating podcast player

The managed mini-player follows the supplied desktop mockup (29 December 2026): one rounded white surface, accent play control, neutral next and close controls, a two-line text block, and timeline in a single row. The compact viewport retains two rows, with the full-width timeline below the controls and text.

## Geometry

- Desktop: `--player-width` is 50rem (800px at the existing root scale), `--player-control-size` is 48px, and the surface uses 16px padding versus 12px gaps. This is close to the mockup's roughly 810px panel and 48px buttons, adjusted to the requested padding > gap rule.
- At the existing shell breakpoint (800px), controls retain the 44px shared tap target, with 12px padding and 4px gaps. The smaller gap gives the title room beside the fixed menu even at 320px.
- The title uses the compact type role and the series uses the metadata role. Both are intrinsically single lines with ellipsis; the grid, not the text, owns the width. There is no reserved third status line. Error replaces the complete copy with centrally aligned «Нет аудио», and a persistent visually hidden status reports loading/error.
- The viewport reserve is calculated from actual control rows, timeline tap height, row gap, vertical padding, edge and existing clearance. The panel stack retains ownership of its outer placement, and cookie clearance continues to follow painted geometry. The article contents dialog keeps its prior 46rem width via its independent token.
- The existing shared buttons, timeline, player store and managed WAAPI reveal remain their respective owners; no change to playback or the PDF hot bar.

Browser acceptance exercises real podcast route playback with local silent audio, delayed media and failed media, long titles, geometry at 320/390/1440px, accessible keyboard focus, retry, and viewport clearance.

## Loading surface

The whole panel has a persistent, rounded, pointer-inert skeleton layer behind its opaque controls and text. It reuses the editorial shimmer sweep, its existing duration, and the shared viewport/tab visibility observer. A lightly mixed skeleton surface keeps neutral controls visually distinct from the background. Loading alone raises layer opacity; success, cancellation and error all return it to zero through the existing image-reveal motion token. The sweep pauses at its current phase during fade-out or while idle. Reduced motion retains a static loading tint, with neither moving gradient nor fade.

The layer's opacity and its pseudo-element transform each have one CSS owner; the managed player's own WAAPI transform/opacity and the outer PDF stack continue independently. No status row, second panel animation, or playback-state changes are introduced.

## Managed reveal synchronization

The first integrated mobile WebKit run reproduced one real overlap between the cookie and player during entry: a sampled frame placed the cookie bottom at 573.4px while the panel top was already at 555.1px. The compositor advanced independently of the observer's previous measurement. One registered, inherited reveal progress value is now animated by WAAPI on a boxless overlay root (not the whole document). The player transform and opacity and the cookie lift use the identical native progress sample. The natural target is measured synchronously before entry; the existing geometry observer still handles the outer stack and reader. Duration, easing and final pose remain unchanged. No overshoot is introduced in this iteration (#38 is separate).

The regression samples actual player and notice positions immediately after native animation seeks, before allowing a measurement RAF, as well as across real-time frames and final handoff.
