<script setup lang="ts">
import { toRef } from 'vue'
import { useRouteResource } from '@/composables/useRouteResource'
import { fetchSeries } from '@/api/content'
import { usePlayerStore } from '@/stores/player'
import PodcastCover from '@/components/atoms/PodcastCover.vue'
import EpisodeCard from '@/components/molecules/EpisodeCard.vue'
import ContentStatus from '@/components/molecules/ContentStatus.vue'
import EditorialSkeleton from '@/components/atoms/EditorialSkeleton.vue'

const props = defineProps<{ id: string }>()
const { data, status, load } = useRouteResource(toRef(props, 'id'), fetchSeries)
const player = usePlayerStore()
</script>
<template>
  <div class="editorial-home" :aria-busy="status === 'loading'">
    <RouterLink class="reader-link" to="/podcasts">Все подкасты</RouterLink>
    <template v-if="data">
      <header class="series-heading">
        <PodcastCover :src="data.cover" eager/>
        <div><h1>{{ data.title }}</h1><p>{{ data.description }}</p></div>
      </header>
      <section class="reader-prose">
        <h2>Выпуски</h2>
        <p v-if="!data.episodes.length">Выпусков пока нет.</p>
        <EpisodeCard v-for="episode in data.episodes" :key="episode.id" :episode="episode" detail
          :status="player.track?.id === episode.id && player.track.source === episode.source ? player.status : 'idle'" @toggle="player.toggle(episode)"/>
      </section>
    </template>
    <template v-else-if="status === 'loading'">
      <div class="series-heading series-heading--loading" aria-hidden="true">
        <PodcastCover loading/>
        <div class="editorial-skeleton__copy">
          <span class="editorial-skeleton__line"/>
          <span class="editorial-skeleton__line editorial-skeleton__line--short"/>
        </div>
      </div>
      <section class="reader-prose" aria-hidden="true">
        <h2>Выпуски</h2>
        <EditorialSkeleton v-for="i in 3" :key="i" variant="episode"/>
      </section>
    </template>
    <h1 v-else-if="status === 'missing'">Серия не найдена</h1>
    <ContentStatus v-else :loading="false" error :empty="false" @load="load"/>
  </div>
</template>
