export type PanelSize = { width: number; height: number }

/**
 * Fit the rear card under the front one, with a small inset on each side.
 * Geometry derives from measured panels and the design-system spacing roles.
 */
export function rearPanelScale(rear: PanelSize, front: PanelSize, inset: number): number {
    if (!rear.width || !rear.height || !front.width || !front.height) return 1
    return Math.max(0, Math.min(
        (front.width - 2 * inset) / rear.width,
        (front.height - inset) / rear.height,
        (rear.width - inset) / rear.width,
        (rear.height - inset) / rear.height,
        1,
    ))
}

export function previewFrontScale(size: PanelSize, inset: number): number {
    if (!size.width || !size.height) return 1
    return Math.max(0, Math.min((size.width - inset) / size.width, (size.height - inset) / size.height))
}
