export const ASCII_FRAME_COUNT = 18
const densityGroups = ['.:', '-+=', '*#', '%@']

/** Change only occupied cells, within similar-density groups. The phase
 * varies by cell, so no frame changes all glyphs at once. Frame 0 is exact. */
export function asciiFrame(source: string, frame: number) {
    const step = ((frame % ASCII_FRAME_COUNT) + ASCII_FRAME_COUNT) % ASCII_FRAME_COUNT
    return Array.from(source, (glyph, index) => {
        const group = densityGroups.find(candidate => candidate.includes(glyph))
        if (!group || !step) return glyph
        const phase = (index * 7 + Math.floor(index / 41) * 5) % 3
        const offset = Math.floor((step + phase) / 3)
        return group[(group.indexOf(glyph) + offset) % group.length]
    }).join('')
}
