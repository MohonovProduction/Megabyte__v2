import {onScopeDispose, ref, shallowRef, watch, type Ref} from 'vue'
import {isAxiosError} from 'axios'

export function useRouteResource<T>(id: Ref<string>, fetchResource: (id: string, signal: AbortSignal) => Promise<T>) {
    const data = shallowRef<T>()
    const status = ref<'loading' | 'ready' | 'missing' | 'error'>('loading')
    let controller: AbortController | undefined

    async function load() {
        controller?.abort()
        const request = new AbortController()
        controller = request
        data.value = undefined
        const currentId = id.value
        if (!/^[1-9]\d*$/.test(currentId)) {
            status.value = 'missing'
            return
        }

        status.value = 'loading'
        try {
            const value = await fetchResource(currentId, request.signal)
            if (request.signal.aborted) return
            data.value = value
            status.value = 'ready'
        } catch (error) {
            if (request.signal.aborted) return
            status.value = isAxiosError(error) && error.response?.status === 404 ? 'missing' : 'error'
        }
    }

    watch(id, load, {immediate: true})
    onScopeDispose(() => controller?.abort())
    return {data, status, load}
}
