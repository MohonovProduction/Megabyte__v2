/** CSS custom properties are the source of truth. No numeric fallback hides missing tokens. */
export type TokenReader = (name: string) => string

function parseToken(read: TokenReader, name: string, pattern: RegExp): number {
  const raw = read(name).trim()
  if (!pattern.test(raw)) throw new Error(`Invalid motion token ${name}: "${raw}"`)
  const value = Number.parseFloat(raw)
  if (!Number.isFinite(value)) throw new Error(`Invalid motion token ${name}: "${raw}"`)
  return value
}

const numberPattern = /^(?:\d+(?:\.\d+)?|\.\d+)$/
const timePattern = /^(?:\d+(?:\.\d+)?|\.\d+)(?:ms|s)$/
const pxPattern = /^(?:\d+(?:\.\d+)?|\.\d+)px$/

export function seconds(read: TokenReader, name: string): number {
  const value = parseToken(read, name, timePattern)
  return read(name).trim().endsWith('ms') ? value / 1000 : value
}

function bounded(read: TokenReader, name: string, min: number, max: number): number {
  const value = parseToken(read, name, numberPattern)
  if (value < min || value > max) throw new Error(`Motion token ${name} is outside [${min}, ${max}]`)
  return value
}

/** The shared spatial curve is monotonic. A spring or overshooting curve
 * must never replace it globally (it is also the existing scroll easing). */
export function spatialBezier(read: TokenReader): [number, number, number, number] {
  const raw = read('--motion-easing').trim()
  const match = raw.match(/^cubic-bezier\(([^)]+)\)$/)
  const parts = match?.[1].split(',').map(value => value.trim())
  const values = parts?.map(value => Number(value))
  if (!parts?.every(Boolean) || !values || values.length !== 4 || values.some(value => !Number.isFinite(value) || value < 0 || value > 1)) {
    throw new Error(`Invalid spatial easing: "${raw}"`)
  }
  return values as [number, number, number, number]
}

export function readMotionTokens(read: TokenReader) {
  return {
    landing: {
      scalar: {restDelta: bounded(read, '--motion-landing-scalar-delta', .00001, .01), restSpeed: bounded(read, '--motion-landing-scalar-speed', .0001, .05)},
      pixel: {restDelta: bounded(read, '--motion-landing-pixel-delta', .01, 1), restSpeed: bounded(read, '--motion-landing-pixel-speed', .1, 5)},
    },
    control: {
      hoverScale: bounded(read, '--motion-control-hover-scale', 1, 1.1),
      pressScale: bounded(read, '--motion-control-press-scale', .85, 1),
      hoverDuration: seconds(read, '--motion-control-hover-visual-duration'),
      pressDuration: seconds(read, '--motion-control-press-visual-duration'),
      releaseDuration: seconds(read, '--motion-control-release-visual-duration'),
      releaseBounce: bounded(read, '--motion-control-release-bounce', 0, .5),
    },
    segment: {
      duration: seconds(read, '--motion-segment-visual-duration'),
      bounce: bounded(read, '--motion-segment-bounce', 0, .5),
    },
    resize: {
      duration: seconds(read, '--motion-resize-visual-duration'),
      bounce: bounded(read, '--motion-resize-bounce', 0, .5),
      growBounce: bounded(read, '--motion-resize-grow-bounce', 0, .5),
      anticipationDuration: seconds(read, '--motion-resize-anticipation-duration'),
      anticipationRatio: bounded(read, '--motion-resize-anticipation-ratio', 0, .2),
      anticipationMax: parseToken(read, '--motion-resize-anticipation-max', pxPattern),
    },
    model: {
      idlePeriod: seconds(read, '--motion-model-idle-period'),
      inertiaDecay: seconds(read, '--motion-model-inertia-decay'),
      dragResponse: seconds(read, '--motion-model-drag-response'),
      dragGain: bounded(read, '--motion-model-drag-gain', .1, 1),
      returnDelay: seconds(read, '--motion-model-return-delay'),
      returnDuration: seconds(read, '--motion-model-return-duration'),
    },
    contentSwap: seconds(read, '--motion-content-swap'),
    spatialPanel: seconds(read, '--motion-spatial-panel'),
    spatialList: seconds(read, '--motion-spatial-list'),
    spatialExit: seconds(read, '--motion-spatial-exit'),
    spatialEasing: spatialBezier(read),
    surfaceReveal: {
      duration: seconds(read, '--motion-surface-reveal-visual-duration'),
      bounce: bounded(read, '--motion-surface-reveal-bounce', 0, .5),
      offset: parseToken(read, '--motion-surface-reveal-offset', pxPattern),
      maxOvershoot: parseToken(read, '--motion-surface-reveal-max-overshoot', pxPattern),
    },
  }
}
export type MotionTokens = ReturnType<typeof readMotionTokens>

/** Read once at setup or when a local token scope/preferences change, never per frame. */
export function resolveMotionTokens(scope: Element): MotionTokens {
  const style = getComputedStyle(scope)
  return readMotionTokens(name => style.getPropertyValue(name))
}
