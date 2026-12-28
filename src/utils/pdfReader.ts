export type ReaderMode = 'single' | 'spread' | 'flip'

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

/** Render only the active spread and the two neighbors in book mode. */
export function bufferedGroups(groups: number[][], index: number) {
  return groups.flatMap((pages, i) => Math.abs(i - index) <= 1 ? [{ index: i, pages }] : [])
}

export type BookLayout = 'single' | 'front' | 'spread' | 'back'

/** One shared physical spine. Closed covers occupy the right/left half respectively. */
export function bookLayout(groups: number[][], index: number, paired: boolean): BookLayout {
  if (!paired) return 'single'
  const group = groups[index]
  if (group?.length !== 1) return 'spread'
  return index === 0 ? 'front' : 'back'
}

export function bookShift(layout: BookLayout): number {
  return layout === 'front' ? -25 : layout === 'back' ? 25 : 0
}

export function bookTurnPlan(groups: number[][], from: number, to: number, paired: boolean) {
  const source = groups[from], destination = groups[to]
  if (!source?.length || !destination?.length || Math.abs(to - from) !== 1) return undefined
  const direction = to > from ? 1 : -1
  const initial = bookLayout(groups, from, paired), final = bookLayout(groups, to, paired)
  return {
    // The reverse face is the physically adjacent PDF page, never a mirror of the front.
    front: direction === 1 ? source.at(-1)! : source[0],
    back: paired ? (direction === 1 ? destination[0] : destination.at(-1)!) : undefined,
    fromShift: bookShift(initial),
    toShift: bookShift(final),
    kind: !paired ? 'single' : initial === 'front' || final === 'front' ? 'front-cover' :
        initial === 'back' || final === 'back' ? 'back-cover' : 'inner',
  } as const
}
