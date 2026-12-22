type RGB = [number, number, number]

export function luminance(rgb: RGB) {
  const [r, g, b] = rgb.map(value => {
    const s = value / 255
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function scale(rgb: RGB, factor: number): RGB {
  return [Math.round(rgb[0] * factor), Math.round(rgb[1] * factor), Math.round(rgb[2] * factor)]
}

export function articleAccent(pixels: Uint8ClampedArray, background: RGB) {
  // Group similar pixels so that small highlights don't dominate the palette.
  const groups = new Map<number, { sum: RGB; count: number; score: number }>()
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] < 200) continue
    const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2]
    const chroma = Math.max(r, g, b) - Math.min(r, g, b)
    if (chroma < 20) continue
    const key = (r >> 5) * 64 + (g >> 5) * 8 + (b >> 5)
    const group = groups.get(key) ?? { sum: [0, 0, 0], count: 0, score: 0 }
    group.sum[0] += r
    group.sum[1] += g
    group.sum[2] += b
    group.count++
    group.score += chroma
    groups.set(key, group)
  }

  const dominant = [...groups.values()].sort((a, b) => b.score - a.score)[0]
  if (!dominant) return
  const sample = scale(dominant.sum, 1 / dominant.count)
  // Boost muted colors while keeping hue and the brightest channel intact.
  const peak = Math.max(...sample)
  const saturation = (peak - Math.min(...sample)) / peak
  const boost = Math.max(1, 0.45 / saturation)
  const base = sample.map(channel => Math.round(peak - (peak - channel) * boost)) as RGB
  const limit = (luminance(background) + 0.05) / 4.5 - 0.05
  if (limit < 0) return
  let accent = base
  for (let step = 99; step >= 0 && luminance(accent) > limit; step--) {
    accent = scale(base, step / 100)
  }
  return { accent, hover: scale(accent, 0.8) }
}

export function coverTokens(image: HTMLImageElement) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 48
  const context = canvas.getContext('2d')
  if (!context) return
  try {
    context.drawImage(image, 0, 0, 48, 48)
    const pixels = context.getImageData(0, 0, 48, 48).data
    const styles = getComputedStyle(image)
    const backgrounds = ['--color-background', '--color-surface', '--color-cover-placeholder'].map(token => {
      context.fillStyle = styles.getPropertyValue(token).trim()
      context.fillRect(0, 0, 1, 1)
      const [r, g, b] = context.getImageData(0, 0, 1, 1).data
      return [r, g, b] as RGB
    })
    const colors = articleAccent(pixels, backgrounds.sort((a, b) => luminance(a) - luminance(b))[0])
    if (colors) return {
      '--color-accent': `rgb(${colors.accent.join(' ')})`,
      '--color-accent-hover': `rgb(${colors.hover.join(' ')})`,
    }
  } catch {
    // Cross-origin covers without pixel access retain the default theme.
    return
  }
}
