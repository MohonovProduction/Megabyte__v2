import {ref, shallowRef} from 'vue'
import type {ContentPage} from '@/api/content'

export function usePagedContent<T>(fetchPage: (offset: number, signal: AbortSignal) => Promise<ContentPage<T>>, key: (item: T) => string | number) {
    const items = shallowRef<T[]>([])
    const nextOffset = ref<number | null>(0)
    const loading = ref(false)
    const error = ref(false)
    let generation = 0
    let controller: AbortController | undefined

    async function loadMore() {
        if (loading.value || nextOffset.value === null) return

        const request = generation
        const offset = nextOffset.value
        const current = new AbortController()
        controller = current
        loading.value = true
        error.value = false

        try {
            const page = await fetchPage(offset, current.signal)
            if (request !== generation || current.signal.aborted) return

            const seen = new Set(items.value.map(key))
            const fresh = page.items.filter((item) => {
                const id = key(item)
                if (seen.has(id)) return false
                seen.add(id)
                return true
            })
            items.value = [...items.value, ...fresh]
            nextOffset.value = page.nextOffset !== null && page.nextOffset > offset ? page.nextOffset : null
        } catch {
            if (request === generation && !current.signal.aborted) error.value = true
        } finally {
            if (request === generation && controller === current) {
                controller = undefined
                loading.value = false
            }
        }
    }

    function cancel() {
        generation++
        controller?.abort()
        controller = undefined
        loading.value = false
    }

    function reset() {
        cancel()
        items.value = []
        nextOffset.value = 0
        error.value = false
        return loadMore()
    }

    return {items, nextOffset, loading, error, loadMore, reset, cancel}
}
