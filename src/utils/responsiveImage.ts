function optimizerUrl(src: string, width: number) {
  return `https://mbradio.ru/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=75`
}

function optimized(src: string, widths: number[], sizes: string, fallbackWidth: number) {
  const url = (width: number) => optimizerUrl(src, width)
  return {
    sizes,
    srcset: widths.map(width => `${url(width)} ${width}w`).join(', '),
    src: url(fallbackWidth),
  }
}

function isMedia(src: string, folder: string) {
  return src.startsWith('https://storage.yandexcloud.net/megabyte-media/images/' + folder + '/') ||
    src.startsWith('https://megabyte-media.storage.yandexcloud.net/images/' + folder + '/')
}

export function articleCover(src: string, layout: 'card' | 'featured') {
  if (!isMedia(src, 'post/covers')) return
  const featured = layout === 'featured'
  return optimized(src, [640, 828, 1080, 1200, 1920], featured
    ? '(min-width: 1200px) 690px, (min-width: 768px) 50vw, 100vw'
    : '(min-width: 1200px) 400px, (min-width: 768px) 33vw, 100vw', featured ? 828 : 640)
}

// Reader photos include generation-2 Editor.js uploads and the public legacy
// /images/post/<id>/ files still served by mbradio.ru. Do not send arbitrary
// external URLs (or SVG, GIF and other non-photographic formats) to the proxy.
function isReaderPhoto(src: string) {
  try {
    const url = new URL(src)
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return false
    const path = url.hostname === 'storage.yandexcloud.net' && url.pathname.startsWith('/megabyte-media/')
      ? url.pathname.slice('/megabyte-media'.length)
      : url.hostname === 'megabyte-media.storage.yandexcloud.net' || url.hostname === 'mbradio.ru'
        ? url.pathname : ''
    return /^\/images\/(post\/(covers|\d+)|editorjs\/\d{4}\/\d{1,2})\/.+\.(jpe?g|png|webp)$/i.test(path)
      && !/%(?:2f|5c)/i.test(path)
  } catch {
    return false
  }
}

// A cross-origin image error may be missing ACAO or a temporary proxy outage.
// Do not retry the same unavailable cover path on every SPA navigation. Inline
// photos do not need canvas access and must keep using the optimizer.
let readerCoverRetryAfter = 0
export function shouldTryReaderCoverOptimization(now = Date.now()) {
  return now >= readerCoverRetryAfter
}
export function deferReaderCoverOptimization(now = Date.now()) {
  readerCoverRetryAfter = now + 5 * 60_000
}

// Source sizes mirror the existing --reader-cover-width, --container-max,
// --page-gutter and breakpoints. The editorial cover spans the page container;
// the default cover is capped at the narrower reader-cover width.
export function articleReaderCover(src: string, layout: 'default' | 'editorial') {
  if (!isReaderPhoto(src)) return
  return optimized(src, [384, 640, 828, 1080, 1200, 1920, 2048], layout === 'editorial'
    ? '(min-width: 1376px) 1280px, (min-width: 1200px) calc(100vw - 96px), (min-width: 768px) calc(100vw - 48px), calc(100vw - 32px)'
    : '(min-width: 1008px) 960px, (min-width: 768px) calc(100vw - 48px), calc(100vw - 32px)', 1080)
}

// --reader-measure is 65ch at the reader's 17/18px typography. Bound the
// requested physical image width by the reading measure and page gutters.
const photoWidths = [256, 384, 640, 828, 1080, 1200, 1920]
export function readerPhotoTargetWidth(viewport: number, dpr: number) {
  const desktop = viewport >= 768
  const gutter = desktop ? viewport >= 1200 ? 48 : 24 : 16
  const cssWidth = Math.min(desktop ? 650 : 615, Math.max(1, viewport - gutter * 2))
  return Math.ceil(cssWidth * Math.max(1, dpr || 1))
}

// Next never upscales. The current live API omits intrinsic dimensions for
// inline and gallery photos; a nominal 1080w candidate may really be 480px.
// Width descriptors would then density-correct the actual image down and
// shrink the rendered photo on high-DPI screens. Until dimensions are
// available, choose an ordinary responsive URL (1x intrinsic sizing) rather
// than claim a false width descriptor. For known dimensions use native
// srcset/sizes with the original as an exact-size final candidate if needed.
export function articlePhoto(src: string, width?: number, targetWidth = 1080) {
  if (!isReaderPhoto(src)) return
  const maximum = width !== undefined && Number.isSafeInteger(width) && width > 0 ? width : Infinity
  if (!Number.isFinite(maximum)) {
    const candidate = photoWidths.find(size => size >= targetWidth) ?? photoWidths.at(-1)!
    return {src: optimizerUrl(src, candidate), srcset: undefined, sizes: undefined}
  }
  const widths = photoWidths.filter(candidate => candidate <= maximum)
  if (!widths.length) return
  const desktop = Math.min(maximum, 650)
  const mobile = Math.min(maximum, 615)
  const sizes = `(min-width: 768px) ${desktop}px, min(${mobile}px, calc(100vw - 32px))`
  const image = optimized(src, widths, sizes, widths.find(candidate => candidate >= 640) ?? widths.at(-1)!)
  if (maximum < 1920 && !widths.includes(maximum)) {
    // Use the canonical original URL without rewriting its escaped path or
    // query. A trailing comma would be ambiguous in the srcset grammar.
    const candidate = new URL(src).href
    if (/\s/.test(candidate) || candidate.endsWith(',')) return
    image.srcset += `, ${candidate} ${maximum}w`
  }
  return image
}

export type AvatarSize = 'chip' | 'option' | 'portrait' | 'profile'

export function avatarImage(src: string, size: AvatarSize) {
  if (!isMedia(src, 'users/profile')) return
  if (size === 'profile') return optimized(src, [128, 256, 384], '(min-width: 768px) 160px, 112px', 256)
  const sizes = { chip: '24px', option: '32px', portrait: '48px' }
  return optimized(src, [32, 48, 64, 96, 128], sizes[size], 96)
}


export type PaperCoverLayout = 'card' | 'hero' | 'reader'

// Only known public paper-cover objects may be sent to the same image service.
// Keep the original URL (including its escaping and query string) for fallback.
function isPaperCover(src: string) {
  try {
    const url = new URL(src)
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return false
    return (url.hostname === 'storage.yandexcloud.net' && url.pathname.startsWith('/megabyte-media/pdf_covers/'))
      || (url.hostname === 'megabyte-media.storage.yandexcloud.net' && url.pathname.startsWith('/pdf_covers/'))
  } catch {
    return false
  }
}

export function paperCover(src: string, layout: PaperCoverLayout) {
  if (!isPaperCover(src)) return
  // Match archive columns, latest-release card width and the reader's 960px
  // maximum. Wide candidates keep covers sharp on high-density screens.
  if (layout === 'reader') return optimized(src, [384, 640, 828, 1080, 1200, 1920],
    '(min-width: 1040px) 960px, 92vw', 1080)
  if (layout === 'hero') return optimized(src, [256, 384, 640, 828],
    '(min-width: 768px) 352px, 61vw', 384)
  return optimized(src, [256, 384, 640, 828],
    '(min-width: 1200px) 300px, (min-width: 768px) 25vw, 50vw', 384)
}
