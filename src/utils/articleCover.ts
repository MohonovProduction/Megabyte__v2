const widths = [640, 828, 1080, 1200, 1920] as const

export function articleCover(src: string, layout: 'card' | 'featured') {
  if (!src.startsWith('https://storage.yandexcloud.net/megabyte-media/images/post/covers/') &&
      !src.startsWith('https://megabyte-media.storage.yandexcloud.net/images/post/covers/')) return

  const encoded = encodeURIComponent(src)
  const url = (width: number) => `https://mbradio.ru/_next/image?url=${encoded}&w=${width}&q=75`
  return {
    sizes: layout === 'featured'
      ? '(min-width: 1200px) 690px, (min-width: 768px) 50vw, 100vw'
      : '(min-width: 1200px) 400px, (min-width: 768px) 33vw, 100vw',
    srcset: widths.map(width => `${url(width)} ${width}w`).join(', '),
    src: url(layout === 'featured' ? 828 : 640),
  }
}
