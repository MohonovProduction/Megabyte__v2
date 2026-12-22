import { onScopeDispose, ref, watch } from 'vue'

export type SwipePagination = { page: number; pages: number }

const AXIS_SLOP = 8
const PAGE_THRESHOLD = 48
const WHEEL_QUIET_MS = 280

/** Keep pagination's pointer behavior separate from galleries and other slideshows. */
export function usePaginatedSwipe(
  pagination: () => SwipePagination | undefined,
  busy: () => boolean,
  changePage: (page: number) => void,
) {
  const offset = ref(0)
  const dragging = ref(false)
  let gesture: { id: number; x: number; y: number; axis?: 'horizontal' | 'vertical'; target: HTMLElement } | undefined
  let suppress = false
  let wheelBurst: { distance: number; spent: boolean } | undefined
  let wheelEnd: ReturnType<typeof setTimeout> | undefined
  let waitingForPage = false

  function settle() {
    waitingForPage = false
    dragging.value = false
    offset.value = 0
  }

  function finishWheel() {
    clearTimeout(wheelEnd)
    wheelEnd = undefined
    wheelBurst = undefined
    window.removeEventListener('blur', finishWheel)
    if (!gesture && !waitingForPage) settle()
  }

  watch(() => pagination()?.page, () => {
    if (waitingForPage) settle()
  })
  watch(busy, (loading, wasLoading) => {
    if (!loading && wasLoading && waitingForPage) settle()
  })

  function showOffset(delta: number, target: HTMLElement, state: SwipePagination) {
    const atEdge = delta > 0 ? state.page <= 1 : state.page >= state.pages
    const max = Math.max(1, target.clientWidth * 0.86)
    offset.value = Math.max(-max, Math.min(max, delta * (atEdge ? 0.26 : 1)))
  }

  function wheel(event: WheelEvent) {
    // Don't turn vertical scrolling or a trackpad pinch into horizontal pagination.
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey
        || !event.deltaX || Math.abs(event.deltaX) <= Math.abs(event.deltaY) * 1.15 || gesture) return
    const target = event.currentTarget as HTMLElement
    if (event.target instanceof Element && event.target.closest('button, input, select, textarea, [contenteditable], [role="slider"]')) return
    const state = pagination()
    if (!wheelBurst && (!state || state.pages < 2 || busy() || waitingForPage)) return
    // Wheel has no end event. One burst includes its inertial tail, even after the page changes.
    if (event.cancelable) event.preventDefault()
    if (!wheelBurst) {
      wheelBurst = { distance: 0, spent: false }
      window.addEventListener('blur', finishWheel)
    }
    clearTimeout(wheelEnd)
    wheelEnd = setTimeout(finishWheel, WHEEL_QUIET_MS)
    if (wheelBurst.spent || !state) return
    if (busy() || waitingForPage) {
      wheelBurst.spent = true
      if (!waitingForPage) settle()
      return
    }
    const unit = event.deltaMode === 1 ? (Number.parseFloat(getComputedStyle(target).lineHeight) || 16)
      : event.deltaMode === 2 ? Math.max(1, target.clientWidth) : 1
    wheelBurst.distance -= event.deltaX * unit
    const delta = wheelBurst.distance
    dragging.value = true
    const next = state.page + (delta < 0 ? 1 : -1)
    if (Math.abs(delta) < PAGE_THRESHOLD || next < 1 || next > state.pages) {
      showOffset(delta, target, state)
      return
    }
    // Hold only a small displacement while data is in flight. The incoming page
    // starts from the same position; failed loads return the current cards to rest.
    showOffset(Math.sign(delta) * PAGE_THRESHOLD, target, state)
    wheelBurst.spent = true
    waitingForPage = true
    dragging.value = false
    changePage(next)
  }

  function finish() {
    const current = gesture
    gesture = undefined
    window.removeEventListener('pointermove', move)
    window.removeEventListener('pointerup', end)
    window.removeEventListener('pointercancel', cancel)
    window.removeEventListener('blur', finish)
    if (current?.target.hasPointerCapture?.(current.id)) current.target.releasePointerCapture(current.id)
    dragging.value = false
    offset.value = 0
  }

  function pointerDown(event: PointerEvent) {
    if (!event.isPrimary) return
    suppress = false
    const state = pagination()
    if (!state || state.pages < 2 || busy() || (event.pointerType === 'mouse' && event.button !== 0)) return
    if (event.target instanceof Element && event.target.closest('button, input, select, textarea, [contenteditable], [role="slider"]')) return

    finishWheel()
    finish()
    gesture = { id: event.pointerId, x: event.clientX, y: event.clientY, target: event.currentTarget as HTMLElement }
    window.addEventListener('pointermove', move, { passive: false })
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', cancel)
    window.addEventListener('blur', finish)
  }

  function move(event: PointerEvent) {
    const current = gesture
    const state = pagination()
    if (!current || !state || event.pointerId !== current.id) return
    if (event.pointerType === 'mouse' && event.buttons === 0) return finish()
    const delta = event.clientX - current.x
    const vertical = event.clientY - current.y
    if (!current.axis && Math.hypot(delta, vertical) >= AXIS_SLOP) {
      current.axis = Math.abs(delta) > Math.abs(vertical) * 1.15 ? 'horizontal' : 'vertical'
      suppress = true
      if (current.axis === 'horizontal') {
        dragging.value = true
        if (!current.target.hasPointerCapture?.(current.id)) {
          try { current.target.setPointerCapture(current.id) } catch { /* Global listeners cover release outside the list. */ }
        }
      }
    }
    if (current.axis !== 'horizontal') return
    if (event.cancelable) event.preventDefault()
    showOffset(delta, current.target, state)
  }

  function end(event: PointerEvent) {
    const current = gesture
    if (!current || event.pointerId !== current.id) return
    const delta = event.clientX - current.x
    const eligible = current.axis === 'horizontal' && Math.abs(delta) >= PAGE_THRESHOLD
      && Math.abs(delta) > Math.abs(event.clientY - current.y) * 1.15
    const state = pagination()
    finish()
    if (!eligible || !state || busy()) return
    const direction = delta < 0 ? 1 : -1
    const next = state.page + direction
    if (next >= 1 && next <= state.pages) changePage(next)
  }

  function cancel(event: PointerEvent) {
    if (event.pointerId === gesture?.id) finish()
  }

  function suppressClick(event: MouseEvent) {
    if (!suppress || event.detail === 0) return
    suppress = false
    event.preventDefault()
    event.stopPropagation()
  }

  onScopeDispose(() => {
    finish()
    finishWheel()
  })
  return { offset, dragging, pointerDown, suppressClick, wheel }
}
