import {onScopeDispose, watch, type Ref} from 'vue'

/** Follow the existing painted panel geometry instead of starting a second
 * independent position tween. This keeps the notice above entering/leaving
 * players and either stacked card, including an interrupted swap. */
export function useCookiePanelClearance(
  banner: Readonly<Ref<HTMLElement | undefined>>,
  stack: Readonly<Ref<HTMLElement | undefined>>,
  visible: Readonly<Ref<boolean>>,
) {
  let stop: (() => void) | undefined
  watch([banner, stack, visible], ([notice, host, active]) => {
    stop?.()
    stop = undefined
    if (!notice || !host || !active) return
    const playerCard = host.querySelector<HTMLElement>('.floating-panel-stack__player')
    const readerCard = host.querySelector<HTMLElement>('.floating-panel-stack__reader')
    const readerHost = readerCard?.querySelector<HTMLElement>('#pdf-hotbar-host')
    let frame = 0

    function measure() {
      const gap = Number.parseFloat(getComputedStyle(notice!).getPropertyValue('--space-2'))
      const player = playerCard?.querySelector<HTMLElement>('.mini-player')
      const reader = readerCard?.querySelector<HTMLElement>('.pdf-reader__navigation')
      let floor = 0
      let playerProgress = 0
      let playerTarget = 0
      const root=host!.closest('.floating-panel-root')
      const sharedProgress = Boolean(player?.hasAttribute('data-player-motion') && root?.hasAttribute('data-player-reveal-motion'))
      const sharedReaderProgress=Boolean(reader&&root?.hasAttribute('data-reader-reveal-motion'))
      if(sharedReaderProgress&&readerCard) {
        const natural=readerCard.getBoundingClientRect()
        const scale=readerCard.offsetHeight?natural.height/readerCard.offsetHeight:1
        notice!.style.setProperty('--cookie-reader-target',Math.max(0,innerHeight-natural.top+gap)+'px')
        notice!.style.setProperty('--cookie-reader-travel','calc('+natural.height+'px + var(--player-edge) * '+scale+')')
        notice!.style.setProperty('--cookie-reader-scale',String(scale))
      } else notice!.style.setProperty('--cookie-reader-target','0px')
      // The card itself is in its natural position (its child is the one
      // translating). This target is valid even while the child is invisible.
      if(sharedProgress && playerCard) {
        const natural = playerCard.getBoundingClientRect()
        const scale = playerCard.offsetHeight ? natural.height / playerCard.offsetHeight : 1
        playerTarget = window.innerHeight - natural.top + gap
        notice!.style.setProperty('--cookie-player-scale',String(scale))
        notice!.style.setProperty('--cookie-player-travel', 'calc(' + natural.height + 'px + var(--player-edge) * ' + scale + ')')
      }
      // An outgoing element is still painted during its CSS exit. Do not
      // use store visibility: it changes before the actual panel leaves.
      for (const [panel, card] of [[player, playerCard], [reader, readerCard]] as const) {
        if (!panel || !card || getComputedStyle(card).opacity === '0') continue
        if(panel===reader&&readerHost&&getComputedStyle(readerHost).opacity==='0')continue
        const style = getComputedStyle(panel)
        if (style.opacity === '0') continue
        const rect = panel.getBoundingClientRect()
        if (!rect.height || !rect.width) continue
        // The native scalar also determines the player's clearance floor.
        // Mixing its fresh progress with a stale RAF floor can briefly move
        // the notice backwards on a seek/reversal.
        if (!(panel===player&&sharedProgress) && !(panel===reader&&sharedReaderProgress)) floor = Math.max(floor, window.innerHeight - rect.top + gap)
        if (panel === player && panel.offsetHeight) {
          // The player moves a greater distance than the notice. Derive both
          // from its actual transform, so the notice starts moving at once
          // (rather than only when the card reaches the notice's baseline).
          const scale = rect.height / panel.offsetHeight
          const shift = style.transform === 'none' ? 0 : new DOMMatrixReadOnly(style.transform).m42 * scale
          const naturalTop = rect.top - shift
          const travel = Math.max(rect.height, window.innerHeight - naturalTop)
          playerProgress = 1 - Math.max(0, Math.min(1, shift / travel))
          if (!sharedProgress) playerTarget = window.innerHeight - naturalTop + gap
        }
      }
      notice!.style.setProperty('--cookie-panel-floor', Math.max(0, floor) + 'px')
      notice!.style.setProperty('--cookie-player-target', Math.max(0, playerTarget) + 'px')
      notice!.style.setProperty('--cookie-player-progress', String(playerProgress))
      // Managed player's WAAPI owner publishes its lifetime; the surrounding
      // card and reader still use their existing native CSS transitions.
      return sharedReaderProgress || Boolean(readerHost?.getAnimations().some(animation=>animation.playState==='running')) || Boolean(player?.hasAttribute('data-player-motion')) || [host!, playerCard, readerCard, readerHost, player, reader].some(element =>
        element?.getAnimations().some(animation => animation.playState === 'running' &&
          ['transform', 'translate', 'opacity', 'inset-block-end', 'inset-inline-end', 'bottom', 'right'].includes((animation as CSSTransition).transitionProperty)))
    }
    function tick() {
      frame = 0
      if (measure()) schedule()
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(tick)
    }
    function revealChanged() {
      if (measure()) schedule()
    }
    const observer = new ResizeObserver(schedule)
    for (const element of [host, playerCard, readerCard]) if (element) observer.observe(element)
    // Mount/removal and role changes may precede the transitionrun event.
    // Avoid observing inline styles on the continuously updating timeline.
    const mutation = new MutationObserver(schedule)
    mutation.observe(host, {attributes:true, attributeFilter:['class', 'data-front', 'data-player-motion'], childList:true, subtree:true})
    host.addEventListener('player-reveal-change', revealChanged)
    host.addEventListener('reader-reveal-change', revealChanged)
    host.addEventListener('transitionrun', schedule)
    host.addEventListener('transitionend', schedule)
    host.addEventListener('transitioncancel', schedule)
    window.addEventListener('resize', schedule, {passive:true})
    // Flush the initial placement before paint, including after fullscreen.
    if (measure()) schedule()
    stop = () => {
      if (frame) cancelAnimationFrame(frame)
      observer.disconnect()
      mutation.disconnect()
      host.removeEventListener('player-reveal-change', revealChanged)
      host.removeEventListener('reader-reveal-change', revealChanged)
      host.removeEventListener('transitionrun', schedule)
      host.removeEventListener('transitionend', schedule)
      host.removeEventListener('transitioncancel', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, {flush:'post', immediate:true})
  onScopeDispose(() => stop?.())
}
