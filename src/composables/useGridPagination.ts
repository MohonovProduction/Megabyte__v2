import { onMounted, watch, type Ref } from 'vue'
import { useGridColumns } from './useGridColumns'

export function useGridPagination(
  element: Ref<HTMLElement | undefined>,
  selectSize: (size: number, keepFirstItem?: boolean) => unknown,
) {
  const size = useGridColumns(element, () => '--catalog-page-size')
  onMounted(() => {
    watch(size, value => selectSize(value, true), { immediate: true })
  })
}
