import { ref } from 'vue'

export function useSwipe(onPrevious: () => void, onNext: () => void, threshold = 42) {
  const dragging = ref(false)
  const dragOffset = ref(0)
  let startX = 0
  let pointerId: number | null = null

  function pointerDown(event: PointerEvent) {
    pointerId = event.pointerId
    startX = event.clientX
    dragOffset.value = 0
    dragging.value = true
    ;(event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId)
  }

  function pointerMove(event: PointerEvent) {
    if (!dragging.value || event.pointerId !== pointerId) return
    dragOffset.value = event.clientX - startX
  }

  function pointerUp(event: PointerEvent) {
    if (!dragging.value || event.pointerId !== pointerId) return
    if (dragOffset.value > threshold) onPrevious()
    else if (dragOffset.value < -threshold) onNext()
    dragging.value = false
    dragOffset.value = 0
    pointerId = null
  }

  return { dragging, dragOffset, pointerDown, pointerMove, pointerUp }
}
