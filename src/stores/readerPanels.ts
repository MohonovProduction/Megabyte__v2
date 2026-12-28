import {defineStore} from 'pinia'
import {ref} from 'vue'

/** Only presence and fullscreen belong to the app shell; PDF navigation stays in the reader. */
export const useReaderPanelsStore = defineStore('readerPanels', () => {
    const readerVisible = ref(false)
    const fullscreen = ref(false)
    return {readerVisible, fullscreen}
})
