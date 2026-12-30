import {onMounted, onScopeDispose} from 'vue'
import {surfaceRevealFrames} from './presets'
import {resolveMotionTokens,seconds} from './tokens'
import {currentMotionPreferences, subscribeMotionPreferences} from './preferences'
import {useLeavingPresence} from './presence'

/** A local transform/opacity owner. Native WAAPI retains the final frame until
 * native Vue removal; freeing a CSS transition class at the end could flash in
 * WebKit. It never writes layout height, horizontal centering or scale. */
export function useSurfaceReveal(options: { direction: 'down' | 'up' | (()=>'down'|'up'); leaveMarker?: string; menu?: boolean; anticipatedExit?: boolean }) {
  const direction=()=>typeof options.direction==='function'?options.direction():options.direction
  const sign=()=>direction()==='down'?-1:1
  const presence = useLeavingPresence()
  const jobs = new Map<HTMLElement, {animations:Animation[]; finish:()=>void}>()
  let unsubscribe: (()=>void) | undefined

  function stop(element: Element, freeze = false) {
    if (!(element instanceof HTMLElement)) return
    const job=jobs.get(element)
    if (!job) return
    if (freeze) {
      const style=getComputedStyle(element)
      element.style.transform=style.transform
      element.style.opacity=style.opacity
    }
    jobs.delete(element)
    for (const animation of job.animations) animation.cancel()
  }

  function prepareEnter(element: Element) {
    presence.enter(element)
    if (!(element instanceof HTMLElement)) return
    if(options.leaveMarker)element.removeAttribute(options.leaveMarker)
    // The element may not be inserted yet; CSS resolves this central token when
    // it joins the tree. Enter overwrites it before the first painted frame.
    if (!element.style.transform&&!currentMotionPreferences().reduced) {
      element.style.transform=`translateY(calc(${sign()} * var(--motion-surface-reveal-offset)))`
      element.style.opacity='0'
    }
  }

  function prepareLeave(element: Element) {
    presence.leave(element)
    if(options.leaveMarker)element.setAttribute(options.leaveMarker,'')
  }

  function play(element: Element, done:()=>void, entering: boolean) {
    if (!(element instanceof HTMLElement)) { done();return }
    stop(element,true)
    const el=element
    const tokens=resolveMotionTokens(el)
    const style=getComputedStyle(el)
    const fromTransform=style.transform
    const fromOpacity=style.opacity
    const exitOffset = options.anticipatedExit?tokens.surfaceReveal.offset:Number.parseFloat(style.getPropertyValue('--space-2'))
    const toTransform=entering?'none':`translateY(${sign()*exitOffset}px)`
    const toOpacity=entering?'1':'0'
    const reduced=currentMotionPreferences().reduced
    const easing=options.anticipatedExit&&!entering?style.getPropertyValue('--motion-sheet-exit-easing').trim():options.menu&&!entering?style.getPropertyValue('--motion-symmetric').trim():`cubic-bezier(${tokens.spatialEasing.join(',')})`
    const fromY=options.anticipatedExit&&entering&&Number(fromOpacity)===0?sign()*tokens.surfaceReveal.offset:fromTransform==='none'?0:new DOMMatrixReadOnly(fromTransform).m42
    const entrance=surfaceRevealFrames(tokens,fromY,reduced || !entering)
    const exitDuration=options.anticipatedExit?seconds(name=>style.getPropertyValue(name),'--motion-sheet-exit-duration')*1000:(options.menu?tokens.spatialExit:tokens.spatialList)*1000
    const alphaDuration=options.anticipatedExit?(entering?entrance.duration:exitDuration):(options.menu&&entering?tokens.spatialPanel:tokens.spatialExit)*1000
    const alphaEasing=options.anticipatedExit&&!entering?style.getPropertyValue('--motion-sheet-exit-opacity-easing').trim():easing
    const animations:Animation[]=[]
    const finish=()=>{
      if (jobs.get(el)?.finish!==finish) return
      // Install an equivalent actual final style before releasing animation fill.
      el.style.transform=toTransform
      el.style.opacity=toOpacity
      stop(el)
      if (entering) {
        el.style.removeProperty('transform')
        el.style.removeProperty('opacity')
      }
      done()
    }
    jobs.set(el,{animations,finish})
    if (reduced || !el.animate || !(entering?entrance.duration:exitDuration)) {finish();return}
    const transformFrames=entering ? entrance.progress.map(p=>({transform:`translateY(${fromY*(1-p)}px)`}))
      : [{transform:fromTransform},{transform:toTransform}]
    animations.push(el.animate(transformFrames,{duration:entering?entrance.duration:exitDuration,easing:entering?'linear':easing,fill:'both'}))
    animations.push(el.animate([{opacity:fromOpacity},{opacity:toOpacity}],{duration:alphaDuration,easing:alphaEasing,fill:'both'}))
    const time=document.timeline.currentTime
    if (time!=null) for (const animation of animations) animation.startTime=time
    void Promise.allSettled(animations.map(animation=>animation.finished)).then(finish)
  }

  function enter(element:Element,done:()=>void) {play(element,done,true)}
  function leave(element:Element,done:()=>void) {play(element,done,false)}
  function cancelEnter(element:Element) {stop(element,true)}
  function cancelLeave(element:Element) {
    stop(element,true)
    if(options.leaveMarker)element.removeAttribute(options.leaveMarker)
    presence.enter(element)
  }
  function afterLeave(element:Element) {
    stop(element)
    presence.done(element)
  }

  onMounted(()=>{
    unsubscribe=subscribeMotionPreferences(next=>{
      if(next.reduced) for(const job of [...jobs.values()]) job.finish()
    })
  })
  onScopeDispose(()=>{
    unsubscribe?.()
    for(const element of [...jobs.keys()]) stop(element)
  })
  return {prepareEnter,enter,cancelEnter,prepareLeave,leave,cancelLeave,afterLeave}
}
