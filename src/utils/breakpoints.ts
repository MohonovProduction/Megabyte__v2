/** CSS media queries use these same thresholds; contract tests protect parity. */
export const contentCompactQuery = '(width < 768px)'
export const contentWideQuery = '(min-width: 768px)'
export const shellCompactQuery = '(max-width: 800px)'
export const sectionWideQuery = '(min-width: 1200px)'

// The catalog uses its sheet layout on both 4- and 8-column grids.
export const catalogCompactQuery = '(width < 1200px)'
