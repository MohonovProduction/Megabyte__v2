import {defineStore} from 'pinia'
import {ref} from 'vue'

/** Presence, fullscreen and programmatic-navigation activity coordinate the app shell. */
export const useReaderPanelsStore = defineStore('readerPanels', () => {
    const readerVisible = ref(false)
    const fullscreen = ref(false)
    const navigationActive = ref(false)
    return {readerVisible, fullscreen, navigationActive}
})
