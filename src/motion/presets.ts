import type { MotionTokens } from './tokens'

export type ControlPhase = 'idle' | 'hover' | 'press' | 'release'

export function springTransition(visualDuration: number, bounce: number, reduced = false) {
  if (reduced || visualDuration === 0) return { type: 'tween' as const, duration: 0 }
  return { type: 'spring' as const, visualDuration, bounce }
}

export function controlTransition(tokens: MotionTokens, phase: ControlPhase, reduced = false) {
  const c = tokens.control
  if (phase === 'press') return springTransition(c.pressDuration, 0, reduced)
  if (phase === 'hover') return springTransition(c.hoverDuration, 0, reduced)
  return springTransition(c.releaseDuration, c.releaseBounce, reduced)
}

export function controlScale(tokens: MotionTokens, hovered: boolean, pressed: boolean, disabled: boolean, reduced: boolean) {
  if (disabled || reduced) return 1
  if (pressed) return tokens.control.pressScale
  return hovered ? tokens.control.hoverScale : 1
}

export function segmentTransition(tokens: MotionTokens, reduced = false) {
  return springTransition(tokens.segment.duration, tokens.segment.bounce, reduced)
}

export function resizeTransition(tokens: MotionTokens, reduced = false, growing = false) {
  return springTransition(tokens.resize.duration, growing ? tokens.resize.growBounce : tokens.resize.bounce, reduced)
}

/** A distinct anticipation phase is only used for local shrinking surfaces. */
export function resizeAnticipation(tokens: MotionTokens, from: number, to: number, reduced = false): number | undefined {
  if (reduced || tokens.resize.anticipationDuration === 0 || tokens.resize.anticipationMax === 0 ||
      from <= to || tokens.resize.anticipationRatio === 0) return undefined
  return from + Math.min((from - to) * tokens.resize.anticipationRatio, tokens.resize.anticipationMax)
}


export type SpatialRole = 'panel' | 'list'

/** Actual layout height drives neighbours, so use a bounded tween rather
 * than scaling the whole surface or applying a local-control spring. */
export function spatialTransition(tokens: MotionTokens, role: SpatialRole, reduced = false) {
  return {
    type: 'tween' as const,
    duration: reduced ? 0 : role === 'panel' ? tokens.spatialPanel : tokens.spatialList,
    ease: tokens.spatialEasing,
  }
}
