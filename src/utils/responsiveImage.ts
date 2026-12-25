function optimized(src: string, widths: number[], sizes: string, fallbackWidth: number) {
  const encoded = encodeURIComponent(src)
  const url = (width: number) => `https://mbradio.ru/_next/image?url=${encoded}&w=${width}&q=75`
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

export type AvatarSize = 'chip' | 'option' | 'portrait' | 'profile'

export function avatarImage(src: string, size: AvatarSize) {
  if (!isMedia(src, 'users/profile')) return
  if (size === 'profile') return optimized(src, [128, 256, 384], '(min-width: 768px) 160px, 112px', 256)
  const sizes = { chip: '24px', option: '32px', portrait: '48px' }
  return optimized(src, [32, 48, 64, 96, 128], sizes[size], 96)
}
