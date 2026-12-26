export type ReaderMode = 'single' | 'spread'

/** PDF page numbers are one-based; the front cover is never paired. */
export function pageGroups(count: number, paired: boolean): number[][] {
  const groups: number[][] = []
  for (let page = 1; page <= count;) {
    if (!paired || page === 1 || page === count) groups.push([page++])
    else {
      groups.push([page, page + 1])
      page += 2
    }
  }
  return groups
}

export function groupIndex(groups: number[][], page: number): number {
  return Math.max(0, groups.findIndex(group => group.includes(page)))
}

/** Keep an exact current page when changing group layouts, including right-hand pages. */
export function adjacentPage(groups: number[][], page: number, direction: -1 | 1): number {
  const index = groupIndex(groups, page)
  return groups[index + direction]?.[0] ?? page
}
