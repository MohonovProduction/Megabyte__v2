import {computed, nextTick, onMounted, onScopeDispose, ref, type Ref} from 'vue'
import type {ContentPage} from '@/api/content'
import {useGridColumns} from './useGridColumns'
import {usePagedContent} from './usePagedContent'

/** A route-local append-only feed. The observer never owns the first request,
 * and retries the same offset only on explicit action after an error. */
export function useInfiniteContent<T>(
  section: Ref<HTMLElement | undefined>,
  tail: Ref<HTMLElement | undefined>,
  fetchPage: (offset: number, limit: number, signal: AbortSignal) => Promise<ContentPage<T>>,
  key: (item: T) => string | number,
) {
  const size = useGridColumns(section, () => '--catalog-page-size')
  const requestedSize = ref(size.value)
  const feed = usePagedContent((offset, signal) => {
    requestedSize.value = size.value
    return fetchPage(offset, requestedSize.value, signal)
  }, key)
  const fallback = ref(false)
  let disposed = false
  let observer: IntersectionObserver | undefined

  function active() {
    return !disposed && !!section.value?.isConnected && !section.value.closest('[inert]')
  }
  async function load() {
    if (!active() || feed.loading.value || feed.nextOffset.value === null) return
    observer?.disconnect()
    await feed.loadMore()
    await nextTick()
    // Reobserve even if the same sentinel stays visible (a short or duplicate
    // batch can leave room to continue). The new DOM is already in place.
    if (active() && tail.value && !feed.error.value && feed.nextOffset.value !== null) observer?.observe(tail.value)
  }

  onMounted(() => {
    fallback.value = typeof window.IntersectionObserver !== 'function'
    if (!fallback.value) {
      observer = new IntersectionObserver(entries => {
        if (!feed.error.value && entries.some(entry => entry.isIntersecting)) void load()
      }, {rootMargin:'240px'})
    }
    void load()
  })
  onScopeDispose(() => {
    disposed = true
    observer?.disconnect()
    feed.cancel()
  })

  const empty = computed(() => !feed.items.value.length && feed.nextOffset.value === null)
  const more = computed(() => fallback.value && feed.nextOffset.value !== null)
  const placeholders = computed(() => feed.loading.value && !feed.items.value.length ? requestedSize.value : 0)
  return {...feed, empty, more, placeholders, load}
}
