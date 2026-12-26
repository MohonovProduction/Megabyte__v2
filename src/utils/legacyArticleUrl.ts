export function safeLegacyUrl(value: string | null, base: string): string | undefined {
  if (!value?.trim()) return
  try {
    const url = new URL(value, base)
    if ((url.protocol === 'https:' || url.protocol === 'http:') && !url.username && !url.password) return url.href
  } catch { /* malformed URL */ }
}

