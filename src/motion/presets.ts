import { spring } from 'motion-v'
import type { MotionTokens } from './tokens'

export type ControlPhase = 'idle' | 'hover' | 'press' | 'release'

export function springTransition(visualDuration: number, bounce: number, reduced = false, landing?: {restDelta: number; restSpeed: number}) {
  if (reduced || visualDuration === 0) return { type: 'tween' as const, duration: 0 }
  return { type: 'spring' as const, visualDuration, bounce, ...(bounce > 0 ? landing : {}) }
}

export function controlTransition(tokens: MotionTokens, phase: ControlPhase, reduced = false) {
  const c = tokens.control
  if (phase === 'press') return springTransition(c.pressDuration, 0, reduced)
  if (phase === 'hover') return springTransition(c.hoverDuration, 0, reduced)
  return springTransition(c.releaseDuration, c.releaseBounce, reduced, tokens.landing.scalar)
}

export function controlScale(tokens: MotionTokens, hovered: boolean, pressed: boolean, disabled: boolean, reduced: boolean) {
  if (disabled || reduced) return 1
  if (pressed) return tokens.control.pressScale
  return hovered ? tokens.control.hoverScale : 1
}

export function segmentTransition(tokens: MotionTokens, reduced = false) {
  return springTransition(tokens.segment.duration, tokens.segment.bounce, reduced, tokens.landing.pixel)
}

export function resizeTransition(tokens: MotionTokens, reduced = false, growing = false) {
  return springTransition(tokens.resize.duration, growing ? tokens.resize.growBounce : tokens.resize.bounce, reduced, tokens.landing.pixel)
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

/** Sample the same Motion-v spring for native compositor keyframes. This
 * avoids depending on CSS linear() support, and opacity/layout/closing stay
 * independent monotonic tweens. The native engine interpolates between samples. */
export function surfaceRevealFrames(tokens: MotionTokens, travel = tokens.surfaceReveal.offset, reduced = false) {
  const transition = springTransition(tokens.surfaceReveal.duration, tokens.surfaceReveal.bounce, reduced, tokens.landing.scalar)
  if (transition.type !== 'spring') return {duration:0, progress:[1]}
  const generator = spring({keyframes:[0, 1], visualDuration:transition.visualDuration, bounce:transition.bounce, restDelta:transition.restDelta, restSpeed:transition.restSpeed})
  const step = 1000 / 60
  const progress = [0]
  let time = 0
  while (time < 10_000) {
    time += step
    const frame = generator.next(time)
    progress.push(frame.done ? 1 : frame.value)
    if (frame.done) break
  }
  progress[progress.length - 1] = 1
  // For short offsets the actual filter trajectory is unchanged. For a tall
  // sheet or full-height panel smoothly compress only the approach to rest
  // and the small rebounds: a hard clamp would leave a flat, abrupt crest.
  const peak=Math.max(...progress)-1
  const distance=Math.abs(travel)
  const cap=distance&&peak>0 ? Math.min(1,tokens.surfaceReveal.maxOvershoot/(distance*peak)) : 1
  if(cap>=1) return {duration:time,progress}
  const blendWidth=Math.min(1,peak*2)
  const bounded=progress.map(p=>{
    const residual=1-p
    const t=Math.max(0,Math.min(1,residual/blendWidth))
    const smooth=t*t*(3-2*t)
    // After crossing the target keep even the tiny subsequent oscillations
    // proportional to the bounded crest, not to the full hidden travel.
    return 1-residual*(cap+(1-cap)*smooth)
  })
  // Keep the entire tiny settling tail below the initial approach mapping,
  // including when it crosses back under the target.
  let crossed=false
  for(let i=0;i<progress.length;i++){
    if(progress[i]>=1)crossed=true
    if(crossed)bounded[i]=1-(1-progress[i])*cap
  }
  return {duration:time,progress:bounded}
}
