# Token contract

`tokens.css` contains the existing palette, scale, responsive grid and typography. `tokens.semantic.css` gives these values independent visual roles; `tokens.components.css` contains shared geometry (player, menu clearance, sheets, TOC, paper and header). New colors, typography, spacing, surfaces and global stacking roles should consume an appropriate role. Keep old primitives available for existing consumers during migration.

- A semantic role can initially alias the same primitive as another role: control and skeleton surfaces differ in meaning even when they match visually.
- `--color-accent`/`--color-accent-hover` may vary inside `.reader-page` or `.series-page`; aliases are re-declared at those scopes. Any future theme override must update the scope policy (see browser test).
- Shared breakpoints: content `< 768px`/`>= 768px`, content wide `>= 1200px`, shell compact `<= 800px`, TOC compact `<= 960px`, social-nav `<= 1180px`. The CSS and `utils/breakpoints.ts` contract tests avoid fractional width gaps. CSS custom properties do not work in media query conditions.
- Local runtime inputs (progress, measured photo sizes, offsets, intrinsic ratios, tilt, direction) are not visual palette tokens. Document where they are set; keep measurements local. Also keep zero/percentages, grid fractions, icon path geometry, `@font-face`, and isolated stacking layers local when purposeful.
- `--color-music` and `--shadow-card` are reserved legacy roles until confirmed unnecessary. `--font-heading`, `--space-28` have indirect use; do not remove based on direct counts.
- Overlay variants preserve existing backdrop contrast and height. Native dialog uses top layer, not a higher arbitrary z-index. Global header/sticky/TOC/player/mobile-menu layers use semantic roles.
- Do not use blanket CSS literal bans. Check meaningful new literals, approve exceptions, and migrate consumers by component instead of mass replacement.
