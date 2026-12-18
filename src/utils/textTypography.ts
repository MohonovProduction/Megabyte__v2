export interface TypographyEdit {
  start: number
  end: number
  text: string
}

const noBreakWord = /(?<=^|[\s«„“"‘(\[—–])(в|во|к|ко|с|со|у|о|об|обо|на|по|за|из|изо|из-за|из-под|от|ото|до|без|для|при|про|под|подо|над|надо|перед|передо|через|между|после|около|вне|ради|против|среди|вдоль|вместо|и|а|но|не)([ \t\r\n]+)(?=[^\s,.;:!?»”])/giu
const numberSuffix = /(?<=\d)([ \t]+)(?=(?:%|₽|°[CСF]?|тыс\.|млн|млрд|г\.|кг|км|см|мм|мин|сек|px)(?![\p{L}\p{N}_]))/giu
const literalUrl = /(?:[a-z][a-z\d+.-]*:\/\/|www\.)[^\s<>"«»„“”]+/giu
const openingContext = /[\s(\[{«„“—–:]/u
const closingContext = /[\s)\]},.;:!?»”«„“—–]/u

/**
 * Russian editorial typography. Edits use original UTF-16 offsets so they can be
 * applied to a paragraph split across DOM text nodes without flattening markup.
 */
export function typographyEdits(text: string): TypographyEdit[] {
  const edits: TypographyEdit[] = []
  const urls = [...text.matchAll(literalUrl)].map(match => [match.index, match.index + match[0].length])
  const protectedOffset = (index: number) => urls.some(([start, end]) => index >= start && index < end)

  const stack: { index: number; mark: string }[] = []
  const pairs: { start: number; end: number }[] = []
  for (const { index, 0: mark } of text.matchAll(/["'«»„“”‘’]/gu)) {
    if (protectedOffset(index)) continue
    const before = text[index - 1]
    const after = text[index + 1]
    const single = mark === "'" || mark === '‘' || mark === '’'
    if (single && before && after && /[\p{L}\p{N}]/u.test(before) && /[\p{L}\p{N}]/u.test(after)) continue
    const canOpen = !before || openingContext.test(before) || before === '"' || before === '‘'
    const canClose = !after || closingContext.test(after) || after === '"' || after === '’'
    const top = stack.at(-1)
    const matchingFamily = top && single === ["'", '‘'].includes(top.mark)
    const neutral = mark === '"' || mark === "'"
    const close = mark === '»' || mark === '”' || mark === '’' ||
      (mark === '“' && top?.mark === '„') || (neutral && matchingFamily && (canClose || !canOpen))
    if (close) {
      if (matchingFamily) {
        const open = stack.pop()!
        pairs.push({ start: open.index, end: index })
      }
    } else if (!neutral || (canOpen && after && !/\s/u.test(after))) {
      stack.push({ index, mark })
    }
  }

  pairs.sort((a, b) => a.start - b.start)
  const enclosing: number[] = []
  for (const pair of pairs) {
    while (enclosing.length && enclosing.at(-1)! < pair.start) enclosing.pop()
    const inner = enclosing.length % 2 !== 0
    const left = inner ? '„' : '«'
    const right = inner ? '“' : '»'
    if (text[pair.start] !== left) edits.push({ start: pair.start, end: pair.start + 1, text: left })
    if (text[pair.end] !== right) edits.push({ start: pair.end, end: pair.end + 1, text: right })
    enclosing.push(pair.end)
  }

  for (const match of text.matchAll(noBreakWord)) {
    const start = match.index + match[1]!.length
    if (!protectedOffset(start)) edits.push({ start, end: match.index + match[0].length, text: '\u00a0' })
  }
  for (const match of text.matchAll(numberSuffix)) {
    if (!protectedOffset(match.index)) edits.push({ start: match.index, end: match.index + match[0].length, text: '\u00a0' })
  }
  return edits.sort((a, b) => b.start - a.start)
}

export function typographText(text: string): string {
  for (const edit of typographyEdits(text)) {
    text = text.slice(0, edit.start) + edit.text + text.slice(edit.end)
  }
  return text
}
