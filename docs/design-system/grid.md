# Grid system

The outer page, global header and footer share one contract, regardless of editorial or reader theme. Use the existing `tw:page-container tw:mx-auto` on each outer boundary, not a local width or a route-specific token override. The container's border-box width is `min(var(--container-max), 100% - 2 × var(--page-gutter))`; 100% is the available viewport space (excluding a classic scrollbar).

| Viewport | Columns | Outer gutter | Column gap |
| --- | ---: | ---: | ---: |
| < 768px | 4 | 16px | 16px |
| 768–1199.99px | 8 | 24px | 20px |
| ≥ 1200px | 12 | 48px | 24px |

The maximum is 1280px. The sole source is `--container-max`, `--page-gutter`, `--column-gap`, `--page-columns` in tokens.css; use `tw:grid-cols-page` and `tw:gap-x-column` for the general page columns. Existing semantic catalog/product grids (article, archive, podcast) may use their own column-count tokens within this boundary. Their breakpoints retain their own roles; shell compact 800px and social compact 1180px do not change the page gutter.

## Inner measures

Article and About prose are intentionally narrower (`--reader-measure`, 65ch); reader hero and PDF issue are bounded by `--reader-cover-width`, 960px. The issue's back link, heading and download share that inner width. Fullscreen reader and floating panel stack are viewport surfaces, not page containers. Do not recalculate header/footer widths from an inner layout.

## Adding a page

1. Use the common outer container, including loading/error/empty states.
2. Choose the appropriate grid utility and nested measure; add a semantic token only if the existing roles cannot represent it.
3. Preserve margins on the outer shell and responsive spacing in component tokens. No route-specific overrides of the container maximum or gutters.
4. Verify header, footer and outer content edges, navigation and no overflow on both sides of each breakpoint (including scrollbars). Test the real route with fixture data and the shared examples in `showcase.html#grid-contract-demo`.
