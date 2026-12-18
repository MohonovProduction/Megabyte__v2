import { readMp3HeaderDuration } from '@/utils/mp3Header'

const MP3_HEADER_LIMIT = 16384
const REQUEST_TIMEOUT = 5000

type DurationSource = { type: 'spreaker'; id: string } | { type: 'header'; url: URL }

export function podcastDurationSource(source: string): DurationSource | undefined {
  let url: URL
  try { url = new URL(source) } catch { return }
  if (url.username || url.password) return
  if (url.origin === 'https://api.spreaker.com') {
    const id = /^\/v2\/episodes\/(\d+)\/(?:download|play)(?:\.mp3)?\/?$/.exec(url.pathname)?.[1]
    if (id) return { type: 'spreaker', id }
  }
  if (url.origin === 'https://storage.yandexcloud.net' &&
      url.pathname.startsWith('/megabyte-media/audio/podcasts/') && /\.mp3$/i.test(url.pathname)) {
    return { type: 'header', url }
  }
}

async function spreakerDuration(id: string, signal: AbortSignal) {
  const response = await fetch(`https://api.spreaker.com/v2/episodes/${id}`, {
    signal, credentials: 'omit', redirect: 'error', headers: { Accept: 'application/json' },
  })
  if (!response.ok) return
  const data = await response.json() as { response?: { episode?: { episode_id?: number; duration?: number } } }
  const episode = data.response?.episode
  const milliseconds = episode?.duration
  if (String(episode?.episode_id) !== id || typeof milliseconds !== 'number' ||
      !Number.isFinite(milliseconds) || milliseconds <= 0) return
  return milliseconds / 1000
}

async function mp3Duration(url: URL, signal: AbortSignal) {
  const response = await fetch(url, {
    signal, credentials: 'omit', redirect: 'error', headers: { Range: `bytes=0-${MP3_HEADER_LIMIT - 1}` },
  })
  const expectedSize = Number(response.headers.get('Content-Length'))
  // Refuse to consume full responses from servers that ignore Range.
  if (response.status !== 206 || !Number.isInteger(expectedSize) || expectedSize <= 0 || expectedSize > MP3_HEADER_LIMIT || !response.body) {
    await response.body?.cancel()
    return
  }

  const bytes = new Uint8Array(expectedSize)
  const reader = response.body.getReader()
  let offset = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      if (offset + value.byteLength > expectedSize) {
        await reader.cancel()
        return
      }
      bytes.set(value, offset)
      offset += value.byteLength
    }
  } finally {
    reader.releaseLock()
  }
  if (offset !== expectedSize) return
  return readMp3HeaderDuration(bytes.buffer)
}

export async function fetchPodcastDuration(source: DurationSource): Promise<number | undefined> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT)
  try {
    return await (source.type === 'spreaker'
      ? spreakerDuration(source.id, controller.signal)
      : mp3Duration(source.url, controller.signal))
  } catch {
    // Metadata is optional; the player remains independent of this request.
    return undefined
  } finally {
    clearTimeout(timeout)
  }
}
