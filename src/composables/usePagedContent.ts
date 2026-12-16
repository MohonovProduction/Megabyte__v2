import {ref, shallowRef} from 'vue'
import type {ContentPage} from '@/api/content'

export function usePagedContent<T>(fetchPage: (offset: number) => Promise<ContentPage<T>>, key: (item: T) => string | number) {
    const items = shallowRef<T[]>([])
    const nextOffset = ref<number | null>(0)
    const loading = ref(false)
    const error = ref(false)
    let generation = 0

    async function loadMore() {
        if (loading.value || nextOffset.value === null) return

        const request = generation
        const offset = nextOffset.value
        loading.value = true
        error.value = false

        try {
            const page = await fetchPage(offset)
            if (request !== generation) return

            const seen = new Set(items.value.map(key))
            const fresh = page.items.filter((item) => {
                const id = key(item)
                if (seen.has(id)) return false
                seen.add(id)
                return true
            })
            items.value = [...items.value, ...fresh]
            nextOffset.value = page.nextOffset
        } catch {
            if (request === generation) error.value = true
        } finally {
            if (request === generation) loading.value = false
        }
    }

    function reset() {
        generation++
        items.value = []
        nextOffset.value = 0
        loading.value = false
        error.value = false
        return loadMore()
    }

    return {items, nextOffset, loading, error, loadMore, reset}
}
