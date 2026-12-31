import {readMotionTokens, spatialBezier, type TokenReader} from './tokens'
import {surfaceRevealFrames} from './presets'

export const hiddenPanelTransform='translateY(calc(100% + var(--player-edge)))'

/** Measure the travel of this surface, including its bottom safe-area gap. */
export function panelTravel(el: HTMLElement) {
  const previous=el.style.transform
  el.style.transform=hiddenPanelTransform
  const transform=getComputedStyle(el).transform
  const travel=transform==='none'?0:new DOMMatrixReadOnly(transform).m42
  el.style.transform=previous
  return Math.max(0,travel)
}

export function revealProgress(transform:string,travel:number,opacity:string) {
  return travel ? 1-(transform==='none'?0:new DOMMatrixReadOnly(transform).m42)/travel : Number(opacity)
}

/** The inherited position scalar may exceed 1. Keep the actual transform
 * and the cookie floor on that same native clock. Opacity is independent
 * and monotone, including the spring's tiny settling oscillations. */
export function floatingReveal(read:TokenReader,from:number,travel:number,opacity:number,entering:boolean,exitDuration:number,exitEasing?:string) {
  const easing=exitEasing??`cubic-bezier(${spatialBezier(read).join(',')})`
  if(!entering)return {
    duration:exitDuration,
    frames:[{position:from,opacity,easing},{position:0,opacity:0}],
  }
  const span=1-from
  const spring=surfaceRevealFrames(readMotionTokens(read),travel*span)
  let alpha=opacity
  let monotone=0
  return {
    duration:spring.duration,
    frames:spring.progress.map(p=>{
      // Reopening while already above the resting position should not
      // bounce across it from above. Resume from the actual current pose.
      monotone=Math.max(monotone,Math.min(1,p))
      alpha=Math.max(alpha,opacity+(1-opacity)*monotone)
      return {position:from+span*(from>=1?monotone:p),opacity:alpha,easing:'linear'}
    }),
  }
}
