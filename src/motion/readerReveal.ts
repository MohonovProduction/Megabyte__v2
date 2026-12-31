import {onMounted,onScopeDispose,watch,type Ref} from 'vue'
import {currentMotionPreferences,subscribeMotionPreferences} from './preferences'
import {seconds} from './tokens'
import {hiddenPanelTransform,panelTravel,floatingReveal,revealProgress} from './floatingReveal'

/** One reveal owner, independent of the outer card's center/scale/peek.
 * CSS retains the existing monotonic opacity transition; native position
 * and the notice share a registered inherited scalar. */
export function useReaderHotbarReveal(card:Readonly<Ref<HTMLElement|undefined>>,visible:Readonly<Ref<boolean>>,fullscreen:Readonly<Ref<boolean>>,paperIssue:Readonly<Ref<boolean>>) {
  const key='--reader-reveal-progress'
  const marker='data-reader-reveal-motion'
  let job:{el:HTMLElement;root?:HTMLElement;animation:Animation}|undefined
  let skipFullscreenEntry=false
  let skipTimer:ReturnType<typeof setTimeout>|undefined
  let unsubscribe:(()=>void)|undefined
  function changed(el:HTMLElement){el.dispatchEvent(new Event('reader-reveal-change',{bubbles:true}))}
  function clearSkip(){
    clearTimeout(skipTimer)
    skipFullscreenEntry=false
  }
  function stop(freeze=false){
    const old=job
    if(!old)return
    job=undefined
    if(freeze)old.el.style.transform=getComputedStyle(old.el).transform
    old.animation.cancel()
    old.root?.removeAttribute(marker)
    old.root?.style.removeProperty(key)
    if(!freeze)old.el.style.removeProperty('transform')
    changed(old.el)
  }
  function play(el:HTMLElement,entering:boolean,wasVisible:boolean){
    const running=job?.el===el
    const from=running?getComputedStyle(el).transform:wasVisible?'none':hiddenPanelTransform
    const opacity=getComputedStyle(el).opacity
    stop(running)
    // Freeze first; the Vue class has already changed to the target pose.
    el.style.transform=from
    const travel=panelTravel(el)
    const progress=running?revealProgress(from,travel,opacity):wasVisible?1:0
    const read=(name:string)=>getComputedStyle(el).getPropertyValue(name)
    const plan=floatingReveal(read,progress,travel,Number(opacity),entering,seconds(read,'--motion-panel')*1000,entering?undefined:read('--motion-symmetric').trim())
    const duration=plan.duration
    const to=entering?'none':hiddenPanelTransform
    if(currentMotionPreferences().reduced||!duration||!el.animate||!travel){
      el.style.removeProperty('transform');changed(el);return
    }
    const root=typeof CSS.registerProperty==='function'?el.closest<HTMLElement>('.floating-panel-root')??undefined:undefined
    let animation:Animation
    if(root){
      root.style.setProperty('--reader-reveal-progress',String(progress))
      root.setAttribute(marker,'')
      el.style.removeProperty('transform')
      changed(el)
      animation=root.animate(plan.frames.map(frame=>({[key]:String(frame.position),easing:frame.easing})),{duration,fill:'both'})
    }else{
      animation=el.animate(plan.frames.map(frame=>({
        transform:`translateY(${travel*(1-frame.position)}px)`,easing:frame.easing
      })),{duration,fill:'both'})
    }
    const current={el,root,animation}
    job=current
    const time=document.timeline.currentTime
    if(time!=null)animation.startTime=time
    if(!root)changed(el)
    const finish=()=>{if(job===current){el.style.transform=to;stop()}}
    void animation.finished.then(finish,finish)
  }

  watch([card,visible,fullscreen,paperIssue],([target,show,full,issue],[previous,wasVisible,wasFull])=>{
    const el=target?.querySelector<HTMLElement>('#pdf-hotbar-host')
    if(!el)return
    if(!issue){clearSkip();stop();changed(el);return}
    if(full||wasFull){
      // The fullscreen bar is teleported out of this wrapper. Its existing
      // visual copy and veil own the handoff; the normal bar is already final.
      clearSkip()
      skipFullscreenEntry=full||!show
      if(!full&&!show)skipTimer=setTimeout(clearSkip,seconds(name=>getComputedStyle(el).getPropertyValue(name),'--motion-panel')*1000)
      stop();changed(el);return
    }
    if(!previous||show===wasVisible)return
    if(show&&skipFullscreenEntry){clearSkip();stop();changed(el);return}
    play(el,show,wasVisible)
  },{flush:'post'})
  onMounted(()=>{unsubscribe=subscribeMotionPreferences(next=>{if(next.reduced)stop()})})
  onScopeDispose(()=>{unsubscribe?.();clearSkip();stop()})
}
