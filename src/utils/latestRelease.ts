const moscowDay = new Intl.DateTimeFormat('sv-SE', {
  year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Europe/Moscow',
})

export function isPublishedRelease(value: string, now = new Date()): boolean {
  const millis = Date.parse(value)
  if (!Number.isFinite(millis)) return false
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    // Paper dates have no time. A same-day issue follows the editorial calendar.
    return new Date(millis).toISOString().slice(0, 10) === value && value <= moscowDay.format(now)
  }
  return millis <= now.getTime()
}

export function latestPublishedRelease<T extends { id: number; title: string; date: string }>(
  items: readonly T[], now = new Date(),
): T | undefined {
  return items.reduce<T | undefined>((latest, item) => {
    if (!Number.isSafeInteger(item.id) || item.id < 1 || !item.title?.trim() || !isPublishedRelease(item.date, now)) return latest
    if (!latest) return item
    const order = Date.parse(item.date) - Date.parse(latest.date)
    return order > 0 || (order === 0 && item.id > latest.id) ? item : latest
  }, undefined)
}
