<script setup lang="ts">
import {computed, onMounted, ref} from 'vue'
import {fetchTopicArticles} from '@/api/articles'
import {stories} from '@/api/mocks/home'
import {usePagedContent} from '@/composables/usePagedContent'
import {usePodcastChartStore} from '@/stores/podcastChart'
import {usePlayerStore} from '@/stores/player'
import BaseChip from '@/components/atoms/BaseChip.vue'
import EditorialCover from '@/components/atoms/EditorialCover.vue'
import EditorialSkeleton from '@/components/atoms/EditorialSkeleton.vue'
import MotionSwap from '@/components/atoms/MotionSwap.vue'
import PodcastPlayButton from '@/components/atoms/PodcastPlayButton.vue'
import PodcastTimeline from '@/components/atoms/PodcastTimeline.vue'
import ArchiveCard from '@/components/molecules/ArchiveCard.vue'
import ContentStatus from '@/components/molecules/ContentStatus.vue'

const tabs = {articles: 'Статьи', stories: 'Большие истории', podcasts: 'Подкасты'}
const selected = ref<keyof typeof tabs>('articles')
const {items, loading, error, loadMore} = usePagedContent(
    offset => fetchTopicArticles('all', offset, 4), article => article.id,
)
const lead = computed(() => items.value[0])
const chart = usePodcastChartStore()
const player = usePlayerStore()
const episode = computed(() => chart.chart?.latestPublished)
const active = computed(() => episode.value && player.track?.id === episode.value.id && player.track.source === episode.value.source)
onMounted(() => chart.load())
void loadMore()
</script>

<template>
  <section class="split-hero" aria-label="Последние материалы">
    <RouterLink v-if="lead" class="editorial-card editorial-card--featured"
                :to="{ name: 'publication', params: { id: lead.id } }">
      <EditorialCover article="featured" :src="lead.cover" eager/>
      <h1 id="featured-title" class="editorial-card__title">{{ lead.title }}</h1>
      <p v-if="lead.excerpt">{{ lead.excerpt }}</p>
    </RouterLink>
    <EditorialSkeleton v-else-if="loading" variant="featured"/>
    <ContentStatus v-else :loading="false" :error="error" empty @load="loadMore"/>

    <div class="side">
      <div class="editorial-filters" role="group" aria-label="Выбор материалов">
        <BaseChip v-for="(label, key) in tabs" :key="key" :label="label"
                  :active="selected === key" @select="selected = key"/>
      </div>
      <MotionSwap :state="selected" aria-live="polite">
        <div :key="selected" class="selection">
          <template v-if="selected === 'articles'">
            <EditorialSkeleton v-if="loading" variant="article"/>
            <RouterLink v-for="article in items.slice(1, 4)" :key="article.id" class="editorial-card"
                        :to="{ name: 'publication', params: { id: article.id } }">
              <h2 class="editorial-card__title">{{ article.title }}</h2>
              <p v-if="article.excerpt">{{ article.excerpt }}</p>
              <span class="editorial-meta">{{ article.date }}</span>
            </RouterLink>
          </template>
          <template v-else-if="selected === 'stories'">
            <ArchiveCard v-for="story in stories.slice(0, 2)" :key="story.href" class="story"
                         :title="story.title" :cover="story.image" :href="story.href"/>
          </template>
          <template v-else>
            <article v-if="episode" class="episode">
              <RouterLink class="editorial-card" :to="{ name: 'podcast', params: { id: episode.seriesId } }">
                <h2 class="editorial-card__title">{{ episode.title }}</h2>
              </RouterLink>
              <p v-if="episode.description">{{ episode.description }}</p>
              <div class="controls">
                <PodcastPlayButton :status="active ? player.status : 'idle'" :episode-title="episode.title"
                                   @toggle="player.toggle(episode)"/>
                <PodcastTimeline :duration="(active && player.duration) || chart.durations.get(episode.source)"
                                 :position="active ? player.position : 0" :available="Boolean(active && player.canSeek)"
                                 @seek="player.seek"/>
              </div>
              <span v-if="active && player.status === 'error'" class="editorial-meta">Аудио недоступно. Попробуйте ещё раз.</span>
            </article>
            <EditorialSkeleton v-else-if="chart.loading" variant="episode"/>
            <ContentStatus v-else :loading="false" :error="chart.error" empty @load="chart.load(true)"/>
          </template>
        </div>
      </MotionSwap>
    </div>
  </section>
</template>

<style scoped>
.split-hero {
  display: grid;
  grid-template-columns: repeat(var(--page-columns), minmax(0, 1fr));
  gap: var(--space-10) var(--space-20);
  align-items: start;
}

.split-hero > * {
  grid-column: 1 / -1;
  min-width: 0;
  overflow-wrap: anywhere
}

.split-hero p {
  margin: 0;
  font: var(--type-body)
}

.editorial-card--featured {
  gap: var(--space-4)
}

.editorial-card--featured p {
  font: var(--type-reader)
}

.side, .selection, .episode {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-4)
}

.selection {
  gap: var(--space-8)
}

.selection .editorial-card {
  gap: var(--space-2)
}

.controls {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: var(--space-4);
  align-items: center
}

.editorial-filters button:focus-visible {
  outline: var(--focus-width) solid var(--color-accent)
}

@media (min-width: 768px) {
  .split-hero > :first-child {
    grid-column: span 4
  }

  .split-hero > .side {
    grid-column: 5 / -1
  }

  .story {
    width: 80%
  }
}

@media (min-width: 1200px) {
  .split-hero > :first-child {
    grid-column: span 7
  }

  .split-hero > .side {
    grid-column: 8 / -1;
  }
}

@media (max-width: 959px) {
  .editorial-filters {
    gap: var(--space-1)
  }

  .editorial-filters button {
    padding-inline: var(--space-2)
  }
}
</style>
