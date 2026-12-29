import {floatingEntry, spatialBezier, type TokenReader} from './tokens'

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

/** The semantic scalar may exceed 1. Both the actual transform and the
 * cookie floor use the same capped geometry, while opacity clamps to 1. */
export function revealFrames(property:string,from:number,travel:number,read:TokenReader,entering:boolean,overshoot=true):Keyframe[] {
  const easing=`cubic-bezier(${spatialBezier(read).join(',')})`
  const {overshoot:cap,turn}=floatingEntry(read)
  const start={[property]:String(from),easing}
  const end={[property]:entering?'1':'0',offset:1}
  if(!entering||!overshoot||!travel||!cap||from>=1)return [start,end]
  return [start,{[property]:String(1+cap/travel),offset:turn,easing:read('--motion-symmetric').trim()},end]
}
