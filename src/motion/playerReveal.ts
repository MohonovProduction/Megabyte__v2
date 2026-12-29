import {onMounted, onScopeDispose} from 'vue'
import {currentMotionPreferences, subscribeMotionPreferences} from './preferences'
import {seconds, spatialBezier} from './tokens'
import {useLeavingPresence} from './presence'

const hiddenTransform = 'translateY(calc(100% + var(--player-edge)))'

/** Managed player has one compositor owner for its own entrance and exit.
 * WebKit CSS transitions can report a stale intermediate transform on the
 * last frame when Vue removes its transition classes. Keep WAAPI's fill
 * until the matching actual final style has been installed instead. The
 * parent card's independent stack transform remains untouched. */
export function useManagedPlayerReveal() {
  const presence = useLeavingPresence()
  const jobs = new Map<HTMLElement, {animation?: Animation; finish: () => void}>()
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
    job.animation?.cancel()
    element.removeAttribute('data-player-motion')
  }

  function prepareEnter(element: Element) {
    presence.enter(element)
    if (!(element instanceof HTMLElement)) return
    // A cancelled leave has an existing frozen pose. New elements are
    // concealed before insertion so their first paint cannot jump in place.
    element.style.removeProperty('pointer-events')
    if (!element.style.transform && !currentMotionPreferences().reduced) {
      element.style.transform=hiddenTransform
      element.style.opacity='0'
    }
  }

  function prepareLeave(element: Element) {
    presence.leave(element)
    if (element instanceof HTMLElement) element.style.pointerEvents='none'
  }

  function play(element: Element, done:()=>void, entering: boolean) {
    if (!(element instanceof HTMLElement)) {done();return}
    const el=element
    stop(el,true)
    const style=getComputedStyle(el)
    const from={transform:style.transform,opacity:style.opacity}
    const to={transform:entering?'none':hiddenTransform,opacity:entering?'1':'0'}
    const read=(name:string)=>style.getPropertyValue(name)
    const duration=seconds(read,entering?'--motion-player-enter':'--motion-player-leave')*1000
    const easing=`cubic-bezier(${spatialBezier(read).join(',')})`
    const job: {animation?: Animation; finish:()=>void}={
      finish() {
        if(jobs.get(el)!==job)return
        // Release fill only while base and animated final pose are equal.
        // Leave keeps the invisible pose until Vue actually removes the node.
        el.style.transform=to.transform
        el.style.opacity=to.opacity
        stop(el)
        if(entering) {
          el.style.removeProperty('transform')
          el.style.removeProperty('opacity')
        }
        done()
      },
    }
    jobs.set(el,job)
    if (currentMotionPreferences().reduced || !duration || !el.animate) {job.finish();return}
    el.setAttribute('data-player-motion',entering?'enter':'leave')
    const animation=el.animate([from,to],{duration,easing,fill:'both'})
    job.animation=animation
    const time=document.timeline.currentTime
    if(time!=null)animation.startTime=time
    void animation.finished.then(job.finish,job.finish)
  }

  function enter(element:Element,done:()=>void) {play(element,done,true)}
  function leave(element:Element,done:()=>void) {play(element,done,false)}
  function cancelEnter(element:Element) {stop(element,true)}
  function cancelLeave(element:Element) {
    stop(element,true)
    presence.enter(element)
  }
  function afterLeave(element:Element) {
    stop(element)
    presence.done(element)
  }

  onMounted(()=>{
    unsubscribe=subscribeMotionPreferences(next=>{
      if(next.reduced)for(const job of [...jobs.values()])job.finish()
    })
  })
  onScopeDispose(()=>{
    unsubscribe?.()
    for(const element of [...jobs.keys()])stop(element)
  })

  return {css:false,onBeforeEnter:prepareEnter,onEnter:enter,onEnterCancelled:cancelEnter,
    onBeforeLeave:prepareLeave,onLeave:leave,onLeaveCancelled:cancelLeave,onAfterLeave:afterLeave}
}
