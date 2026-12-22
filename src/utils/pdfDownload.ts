function filename(url: string, issueId: string) {
  const part = new URL(url).pathname.split('/').pop() ?? ''
  let name = part
  try { name = decodeURIComponent(part) } catch { /* Keep the original URL segment. */ }
  // Remove characters that cannot be used in a filename, including separators
  // introduced by decoding. Preserve the storage filename if it already is a PDF.
  name = [...name].map(char => char.charCodeAt(0) < 32 || /[<>:"/\\|?*]/.test(char) ? '_' : char).join('').trim()
  if (/\.pdf$/i.test(name) && name.length > 4) return name
  return `issue-${issueId.replace(/[^\w-]/g, '') || 'pdf'}.pdf`
}

export async function saveIssuePdf(url: string, issueId: string, signal: AbortSignal) {
  // A download attribute on a storage URL can open an inline PDF instead.
  // Read the original bytes with CORS, then save them via a local blob URL.
  const response = await fetch(url, { signal, credentials: 'omit' })
  if (!response.ok || response.status === 206) throw new Error('Full PDF unavailable')
  const original = await response.blob()
  const header = await original.slice(0, 1024).text()
  if (!/%PDF-\d\.\d/.test(header)) throw new Error('Expected PDF data')
  signal.throwIfAborted()

  const name = filename(response.url || url, issueId)
  const objectUrl = URL.createObjectURL(original.slice(0, original.size, 'application/pdf'))
  const link = document.createElement('a')
  link.href = objectUrl
  link.download = name
  link.hidden = true
  document.body.append(link)
  try {
    link.click()
  } finally {
    link.remove()
    // The browser may start reading the blob after click() returns.
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000)
  }
}
