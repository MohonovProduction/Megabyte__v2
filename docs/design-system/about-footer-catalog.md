# About, footer, stories and catalog

The new card and footer examples are in the design-system registry, based on the real /about route and existing footer showcase. Media sources are recorded in [project-media.md](project-media.md).

- `--about-team-group-gap` derives 72px from the existing 24px spacing token without changing the people grid or other about sections.
- Footer's brand and decorative art use dedicated geometry and ink aliases. Ten supplied ASCII files are kept in content; only blank outer padding is removed for rendering. The common visibility-aware ASCII clock also drives 404, using the existing motion token. Route path changes select a different mask; hash changes do not. Reduced motion resets to the exact original mask.
- /stories uses the same section heading token as the paper archive and the existing ArchiveCard description.
- Catalog uses the page's shared 8- and 12-column tracks (≥768px); search, selectors and selected chips span the centered six columns (2–7 on tablets and 4–9 on desktops). Icon sorting remains right-aligned: on the 8-column grid it uses its own row below the filters, and on the 12-column grid it uses columns 10–12 alongside the selectors. On four-column grids (<768px), native bottom sheets retain keyboard focus and the inline filter reveal. All catalog controls use the existing content breakpoint. The shared BaseChip's compact-leading option applies to author chips only; 8px vertical/start, 16px end.
- Backend backlog #10/#27/#28/#31/#41 and future project videos #40 are not part of this iteration.

## Manual acceptance

At 320, 390, 768, 1199, 1200, 1440 and at widths above the container maximum, confirm grid/alignment, the bottom-sheet breakpoint and sorting, wrapping/removing several authors, five project assets and both project links, footer art contrast and logo position, navigation changing a mask without changing its shape, reduced motion and /stories headings/descriptions. For the media-school card, the confirmed project's own illustration is used provisionally because the specified ITMO page doesn't list this project or give a photograph.

### Editorial footer details

The founder, editor, legal address, public contacts and media registration read from one local editorial source (`src/content/editorial.ts`), not independent copies of the verified text. Public office location remains separate from the legal address. At the shared wide breakpoint (1200 px), the footer uses four equal columns: founder/editor/contacts first, then the three existing navigation groups. Tablet (768 px) uses two columns and phone stacks them. The long legal address spans the lower text region above copyright and registration; the clipped art and bottom-right logo remain unchanged. All groups use the same gap roles: 24 px between groups/rows (space-6), 8 px between label and content (space-2), shared column gap and 44 px tap targets for primary links. Labels use footer-muted/badge tokens, primary text uses body typography, and secondary registration uses meta typography. Contact and navigation links use the same focus/hover treatment.

### Legal information

`/legal` uses the ordinary outer page container and established reader measure, with a section-title H1, AnchorHeading sections, and the same header/footer. The official and cookie content previously on About has moved without changing the existing cookie policy prose or enabling analytics. The corrected shared legal address, registration and age rating are used consistently. Contacts remain on `/about#contacts`. Legacy `/about#official` and `/about?tab=official` resolve to `/legal#official`; the former cookie-policy fragment likewise resolves to the corresponding new legal anchor. The footer registration links to the official section and the cookie notice links directly to the cookie section. Static SEO metadata also creates the legal route's directory entry point in production builds.
