import {ref} from 'vue'
import {defineStore} from 'pinia'
import {fetchTopicArticles} from '@/api/articles'
import {useNumberedContent} from '@/composables/useNumberedContent'
import type {Topic} from '@/types/content'

export const topicLabels = {
    study: 'Учёба',
    science: 'Наука',
    daily: 'Будни',
    entertainment: 'Досуг',
} as const

export const usePublicationsStore = defineStore('publications', () => {
    const activeTopic = ref<Topic>('all')
    const page = useNumberedContent((offset, limit) => fetchTopicArticles(activeTopic.value, offset, limit))

    function setTopic(topic: Topic) {
        if (activeTopic.value === topic) return
        activeTopic.value = topic
        return page.selectPage(1)
    }

    return {...page, activeTopic, setTopic}
})
