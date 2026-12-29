# About, footer, stories and catalog

The new card and footer examples are in the design-system registry, based on the real /about route and existing footer showcase. Media sources are recorded in [project-media.md](project-media.md).

- `--about-team-group-gap` derives 72px from the existing 24px spacing token without changing the people grid or other about sections.
- Footer's brand and decorative art use dedicated geometry and ink aliases. The five original ASCII files are kept in content; only blank outer padding is removed for rendering. The common visibility-aware ASCII clock also drives 404, using the existing motion token. Route path changes select a different mask; hash changes do not. Reduced motion resets to the exact original mask.
- /stories uses the same section heading token as the paper archive and the existing ArchiveCard description.
- Catalog uses the page's actual 12-column tracks; search and selectors span six columns, icon sorting starts at column seven alongside the filter row. On four- or eight-column grids (<1200px), native bottom sheets retain keyboard focus and the inline filter reveal. This is a catalog-specific breakpoint, not a global shell change. The shared BaseChip's compact-leading option applies to author chips only; 8px vertical/start, 16px end.
- Backend backlog #10/#27/#28/#31/#41 and future project videos #40 are not part of this iteration.

## Manual acceptance

At 320, 390, 768, 1199, 1200, 1440 and at widths above the container maximum, confirm grid/alignment, the bottom-sheet breakpoint and sorting, wrapping/removing several authors, five project assets and both project links, footer art contrast and logo position, navigation changing a mask without changing its shape, reduced motion and /stories headings/descriptions. For the media-school card, the confirmed project's own illustration is used provisionally because the specified ITMO page doesn't list this project or give a photograph.
