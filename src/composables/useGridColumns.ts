import {onMounted, onScopeDispose, ref, type Ref} from 'vue'

export function useGridColumns(element: Ref<HTMLElement | undefined>, token: () => string) {
    const columns = ref(1)
    let observer: ResizeObserver | undefined

    onMounted(() => {
        const grid = element.value
        if (!grid) return

        const sync = () => {
            const count = Number.parseInt(getComputedStyle(grid).getPropertyValue(token()), 10)
            if (count > 0) columns.value = count
        }

        sync()
        observer = new ResizeObserver(sync)
        observer.observe(grid)
    })

    onScopeDispose(() => observer?.disconnect())
    return columns
}
