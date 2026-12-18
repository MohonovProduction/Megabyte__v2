import { onScopeDispose, ref } from 'vue'

export type SwipePagination = { page: number; pages: number }

const AXIS_SLOP = 8
const PAGE_THRESHOLD = 48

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
    const atEdge = delta > 0 ? state.page <= 1 : state.page >= state.pages
    const max = Math.max(1, current.target.clientWidth * 0.86)
    offset.value = Math.max(-max, Math.min(max, delta * (atEdge ? 0.26 : 1)))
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

  onScopeDispose(finish)
  return { offset, dragging, pointerDown, suppressClick }
}
