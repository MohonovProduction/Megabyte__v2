import {computed, ref, shallowRef} from 'vue'
import type {ContentPage} from '@/api/content'

export type PageSize = number

export function useNumberedContent<T>(fetchPage: (offset: number, limit: number) => Promise<ContentPage<T>>) {
    const items = shallowRef<T[]>([])
    const page = ref(1)
    const size = ref(1)
    const total = ref(0)
    const loading = ref(false)
    const error = ref(false)
    const requestedSize = ref(size.value)
    const pageCount = computed(() => Math.max(1, Math.ceil(total.value / size.value)))
    let latestRequest = 0
    let requestedPage = 1

    async function requestPage(target: number, limit: number) {
        const next = Math.max(1, Math.min(target, Math.ceil(total.value / limit)))
        const request = ++latestRequest
        requestedPage = next
        requestedSize.value = limit
        loading.value = true
        error.value = false

        try {
            const result = await fetchPage((next - 1) * limit, limit)
            if (request !== latestRequest) return

            total.value = result.total
            const last = Math.max(1, Math.ceil(result.total / limit))
            if (next > last) {
                await requestPage(last, limit)
                return
            }
            items.value = result.items
            page.value = next
            size.value = limit
        } catch {
            if (request === latestRequest) error.value = true
        } finally {
            if (request === latestRequest) loading.value = false
        }
    }

    function selectPage(target: number) {
        return requestPage(target, requestedSize.value)
    }

    function selectSize(value: PageSize, keepFirstItem = false) {
        if (value === size.value && !loading.value && !error.value && items.value.length) return
        const offset = keepFirstItem ? (page.value - 1) * size.value : 0
        return requestPage(Math.floor(offset / value) + 1, value)
    }

    function retry() {
        return requestPage(requestedPage, requestedSize.value)
    }

    return {items, page, size, total, pageCount, loading, error, requestedSize, selectPage, selectSize, retry}
}
