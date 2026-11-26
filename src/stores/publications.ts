import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { Publication, Topic } from '@/types/content'

const seed: Publication[] = [
  { id: 6088, title: 'Вкус русской классики', excerpt: 'Почему блюда из детства становятся частью культурной памяти', topic: 'entertainment', date: '26 ноября', image: 'https://mbradio.ru/_next/image?url=https%3A%2F%2Fstorage.yandexcloud.net%2Fmegabyte-media%2Fimages%2Fpost%2Fcovers%2Furfa-sahi-HZA51DRuE8Q-unsplash.jpg&w=828&q=72' },
  { id: 6084, title: 'Там, где хочется остаться', excerpt: 'Путешествие по местам, в которые хочется вернуться', topic: 'daily', date: '24 ноября', image: 'https://mbradio.ru/_next/image?url=https%3A%2F%2Fstorage.yandexcloud.net%2Fmegabyte-media%2Fimages%2Fpost%2Fcovers%2F%25D0%25BF%25D0%25B5%25D1%2587%25D0%25BE%25D1%2580%25D1%258B%25D0%25BF%25D0%25B5%25D1%2587%25D0%25BE%25D1%2580%25D0%25B5%25D0%259E%25D0%25B1%25D0%25BB%25D0%25BE%25D0%25B6%25D0%25BA%25D0%25B0.jpg&w=828&q=72' },
  { id: 6080, title: 'E100, E330, E621', excerpt: 'Разбираемся, что скрывается за привычными обозначениями', topic: 'science', date: '21 ноября', image: 'https://mbradio.ru/_next/image?url=https%3A%2F%2Fstorage.yandexcloud.net%2Fmegabyte-media%2Fimages%2Fpost%2Fcovers%2Fdaria-strategy-BMnX7L9G5xc-unsplash.jpg&w=828&q=72' },
  { id: 6086, title: 'Стоя на плечах гигантов', excerpt: 'Как научные идеи меняют наше представление о мире', topic: 'science', date: '18 ноября', image: 'https://mbradio.ru/_next/image?url=https%3A%2F%2Fstorage.yandexcloud.net%2Fmegabyte-media%2Fimages%2Fpost%2Fcovers%2F%25D0%25B8%25D1%258F%25D1%258D_%25D0%25B4%25D0%25B0%25D1%2580%25D0%25B2%25D0%25B8%25D0%25BD.png&w=384&q=72' },
  { id: 6079, title: 'Когда нейросеть становится собеседником', excerpt: 'Технологии, человек и новые способы общения', topic: 'science', date: '15 ноября', image: 'https://mbradio.ru/_next/image?url=https%3A%2F%2Fstorage.yandexcloud.net%2Fmegabyte-media%2Fimages%2Fpost%2Fcovers%2Fvitaly-gariev-whfkAvWoM7s-unsplash.jpg&w=384&q=72' },
  { id: 6077, title: 'Мама, я сфоткался с Эстонией!', excerpt: 'Наблюдения о путешествии, границах и соседстве', topic: 'daily', date: '12 ноября', image: 'https://mbradio.ru/_next/image?url=https%3A%2F%2Fstorage.yandexcloud.net%2Fmegabyte-media%2Fimages%2Fpost%2Fcovers%2F%25D1%2586%25D0%25BF%25D0%25BA%25D0%25B5%25D0%25BC%25D0%25B5%25D0%25BA%25D0%25BF%25D0%25BF%25D0%25BA%25D0%25B0%25D1%2583%25D0%25BE%25D0%25B1%25D0%25BB%25D0%25BE%25D0%25B6%25D0%25BA%25D1%2583.jpg&w=828&q=72' },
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
