import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { Publication, Topic } from '@/types/content'

const seed: Publication[] = [
  { id: 6088, title: 'Вкус русской классики', excerpt: 'Материал из актуальной ленты Мегабайт Медиа', topic: 'leisure', date: '2026' },
  { id: 6084, title: 'Там, где хочется остаться', excerpt: 'История из жизни города и его людей', topic: 'life', date: '2026' },
  { id: 6080, title: 'E100, E330, E621', excerpt: 'Разбираемся, что скрывается за привычными обозначениями', topic: 'science', date: '2026' },
  { id: 6079, title: 'Когда нейросеть становится собеседником', excerpt: 'Технологии, человек и новые способы общения', topic: 'science', date: '2026' },
]

export const usePublicationsStore = defineStore('publications', () => {
  const items = ref<Publication[]>(seed)
  const activeTopic = ref<Topic>('all')
  const loading = ref(false)
  const error = ref<string | null>(null)

  const filteredItems = computed(() =>
    activeTopic.value === 'all' ? items.value : items.value.filter((item) => item.topic === activeTopic.value),
  )

  function setTopic(topic: Topic) {
    activeTopic.value = topic
  }

  return { items, activeTopic, filteredItems, loading, error, setTopic }
})
