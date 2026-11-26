import { ref } from 'vue'

export function useSwipe(onPrevious: () => void, onNext: () => void, threshold = 42) {
  const dragging = ref(false)
  const dragOffset = ref(0)
  let startX = 0
  let pointerId: number | null = null
  let captureTarget: HTMLElement | null = null

  function removeGlobalListeners() {
    window.removeEventListener('pointerup', pointerUp)
    window.removeEventListener('pointercancel', pointerCancel)
    window.removeEventListener('blur', cancel)
  }

  function reset() {
    if (captureTarget && pointerId !== null && captureTarget.hasPointerCapture?.(pointerId)) captureTarget.releasePointerCapture(pointerId)
    removeGlobalListeners()
    dragging.value = false
    dragOffset.value = 0
    pointerId = null
    captureTarget = null
  }

  function pointerDown(event: PointerEvent) {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    reset()
    pointerId = event.pointerId
    startX = event.clientX
    dragging.value = true
    captureTarget = event.currentTarget as HTMLElement
    captureTarget.setPointerCapture?.(event.pointerId)
    window.addEventListener('pointerup', pointerUp)
    window.addEventListener('pointercancel', pointerCancel)
    window.addEventListener('blur', cancel)
  }

  function pointerMove(event: PointerEvent) {
    if (!dragging.value || event.pointerId !== pointerId) return
    if (event.pointerType === 'mouse' && event.buttons === 0) {
      reset()
      return
    }
    dragOffset.value = event.clientX - startX
  }

  function pointerUp(event: PointerEvent) {
    if (!dragging.value || event.pointerId !== pointerId) return
    if (dragOffset.value > threshold) onPrevious()
    else if (dragOffset.value < -threshold) onNext()
    reset()
  }

  function pointerCancel(event: PointerEvent) {
    if (event.pointerId === pointerId) reset()
  }

  function cancel() { reset() }

  return { dragging, dragOffset, pointerDown, pointerMove, pointerUp, pointerCancel, cancel }
}
