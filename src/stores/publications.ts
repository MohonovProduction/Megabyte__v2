import { ref } from 'vue'
import { defineStore } from 'pinia'
import { mockPage } from '@/api/mocks/home'
import { publications } from '@/api/mocks/publications'
import { useNumberedContent } from '@/composables/useNumberedContent'
import type { Topic } from '@/types/content'

export const topicLabels = {
  study: 'Учёба',
  science: 'Наука',
  daily: 'Будни',
  entertainment: 'Досуг',
} as const

export const usePublicationsStore = defineStore('publications', () => {
  const rows = ref(1)
  const activeTopic = ref<Topic>('all')
  const page = useNumberedContent((offset, limit) => {
    const topic = activeTopic.value
    const filtered = topic === 'all' ? publications : publications.filter((item) => item.topic === topic)
    return mockPage(filtered, offset, limit)
  })

  function setTopic(topic: Topic) {
    if (activeTopic.value === topic) return
    activeTopic.value = topic
    return page.selectPage(1)
  }

  return { ...page, rows, activeTopic, setTopic }
})
