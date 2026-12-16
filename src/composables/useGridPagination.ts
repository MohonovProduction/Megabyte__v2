import {computed, onMounted, ref, watch, type Ref} from 'vue'
import {useGridColumns} from './useGridColumns'

export function useGridPagination(
    element: Ref<HTMLElement | undefined>,
    token: () => string,
    selectSize: (size: number, keepFirstItem?: boolean) => unknown,
    rows = ref(1),
) {
    const columns = useGridColumns(element, token)
    const sizes = computed(() => [columns.value, columns.value * 2, columns.value * 3])

    onMounted(() => {
        watch(columns, count => {
            void selectSize(count * rows.value, true)
        }, {immediate: true})
    })

    function changeSize(size: number) {
        if (!sizes.value.includes(size)) return
        rows.value = size / columns.value
        return selectSize(size)
    }

    return {sizes, changeSize}
}
