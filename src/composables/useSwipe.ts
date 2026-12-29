import {ref} from 'vue'

export function useSwipe(onPrevious: () => void, onNext: () => void, threshold = 42) {
    const dragging = ref(false)
    const dragOffset = ref(0)
    let startX = 0
    let startY = 0
    let blockClick = false
    let pointerId: number | null = null
    let touchActive = false
    let captureTarget: HTMLElement | null = null

    function removeGlobalListeners() {
        window.removeEventListener('pointerdown', cancelAdditionalTouch)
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
        touchActive = false
        captureTarget = null
    }

    function pointerDown(event: PointerEvent) {
        if (!event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return
        reset()
        blockClick = false
        pointerId = event.pointerId
        touchActive = event.pointerType === 'touch'
        startX = event.clientX
        startY = event.clientY
        dragging.value = true
        captureTarget = event.currentTarget as HTMLElement

        window.addEventListener('pointerdown', cancelAdditionalTouch)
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
        const delta = event.clientX - startX
        if (Math.abs(delta) <= Math.abs(event.clientY - startY)) return
        dragOffset.value = delta
        if (Math.abs(delta) >= threshold && !captureTarget?.hasPointerCapture(event.pointerId)) {
            // The UA can end a touch before a pending move is delivered.
            try {
                captureTarget?.setPointerCapture(event.pointerId)
            } catch (error) {
                if (!(error instanceof DOMException) || error.name !== 'NotFoundError') throw error
            }
        }
    }

    function pointerUp(event: PointerEvent) {
        if (!dragging.value || event.pointerId !== pointerId) return
        const deltaX = event.clientX - startX
        const deltaY = event.clientY - startY
        const isSwipe = Math.abs(deltaX) >= threshold && Math.abs(deltaX) > Math.abs(deltaY)
        blockClick = isSwipe || Math.abs(dragOffset.value) >= threshold
        reset()

        if (isSwipe) {
            if (deltaX > 0) onPrevious()
            else onNext()
        }
    }

    function pointerCancel(event: PointerEvent) {
        if (event.pointerId !== pointerId) return
        blockClick = Math.abs(dragOffset.value) >= threshold
        reset()
    }

    // A second finger can land outside this surface. Do not select an item
    // when the user began a native pinch gesture instead of a one-finger swipe.
    function cancelAdditionalTouch(event: PointerEvent) {
        if (!touchActive || event.pointerType !== 'touch' || event.pointerId === pointerId) return
        blockClick = true
        reset()
    }

    function suppressClick(event: MouseEvent) {
        if (!blockClick || event.detail === 0) return
        blockClick = false
        event.preventDefault()
        event.stopPropagation()
    }

    function cancel() {
        blockClick = false
        reset()
    }

    return {dragging, dragOffset, pointerDown, pointerMove, pointerUp, pointerCancel, suppressClick, cancel}
}
