# Token contract

`tokens.css` contains the existing palette, scale, responsive grid and typography. `tokens.semantic.css` gives these values independent visual roles; `tokens.components.css` contains shared geometry (player, menu clearance, sheets, TOC, paper and header). New colors, typography, spacing, surfaces and global stacking roles should consume an appropriate role. Keep old primitives available for existing consumers during migration.

- A semantic role can initially alias the same primitive as another role: control and skeleton surfaces differ in meaning even when they match visually.
- `--color-accent`/`--color-accent-hover` may vary inside `.reader-page` or `.series-page`; aliases are re-declared at those scopes. Any future theme override must update the scope policy (see browser test).
- Shared breakpoints: content `< 768px`/`>= 768px`, content wide `>= 1200px`, shell compact `<= 800px`, TOC compact `<= 960px`, social-nav `<= 1180px`. The CSS and `utils/breakpoints.ts` contract tests avoid fractional width gaps. CSS custom properties do not work in media query conditions.
- Local runtime inputs (progress, measured photo sizes, offsets, intrinsic ratios, tilt, direction) are not visual palette tokens. Document where they are set; keep measurements local. Also keep zero/percentages, grid fractions, icon path geometry, `@font-face`, and isolated stacking layers local when purposeful.
- `--color-music` and `--shadow-card` were removed in the final cleanup after checking all production references. `--font-heading`, `--space-28`, and `--catalog-page-size` have indirect/CSS-in-JS consumers; do not remove based on direct counts.
- Overlay variants preserve existing backdrop contrast and height. Native dialog uses top layer, not a higher arbitrary z-index. Global header/sticky/TOC/player/mobile-menu layers use semantic roles.
- Do not use blanket CSS literal bans. Check meaningful new literals, approve exceptions, and migrate consumers by component instead of mass replacement.

## Regression gate

`npm run check:ds` fails if a production component is missing or duplicated in the registry, a registry entry has no component, a CSS custom property has no declaration/runtime source, or a new candidate literal appears outside the reviewed allowlist. It also fails on obsolete allowlist entries: remove exceptions as they are migrated. The scanner includes SFC style declarations and CSS variable strings in Vue/TS, and excludes the showcase itself and @font-face declarations from production-literal review.

The allowlist is an explicit **maximum occurrence count**, not a blanket exemption. It records file, exact property/value and reason; no line-number churn. Re-run `node tests/design-system-scan.mjs --candidates` to investigate. Do not copy all candidate rows automatically into the committed allowlist: use an existing role where meaningful and add a focused explanation only for true local geometry. The check is static and cannot establish every runtime CSS scope; computed-style and interaction tests cover that separately.

The showcase imports all three central token sheets as raw source to enumerate declared names, then reads computed values from the actual CSS. New tokens automatically appear. API-dependent examples install a showcase-only Axios adapter; audio state and PDF data are synthetic, so no production API or analytics calls are needed.

Icon rendering is offline: the project's licensed Material Symbols subset is loaded locally, supplemented by five rounded SVG geometry fallbacks for names not included in the subset. All sizes map to named icon tokens; the brand mark also uses the existing local asset.
