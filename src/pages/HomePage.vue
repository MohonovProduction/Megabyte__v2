<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { fetchStories } from '@/api/mocks/home'
import AppIcon from '@/components/atoms/AppIcon.vue'
import ArchiveSection from '@/components/home/ArchiveSection.vue'
import FeedSection from '@/components/home/FeedSection.vue'
import HeroSection from '@/components/home/HeroSection.vue'
import PaperSection, { type HomePaperSnapshot } from '@/components/home/PaperSection.vue'
import PodcastRail from '@/components/home/PodcastRail.vue'
import ArchiveCard from '@/components/molecules/ArchiveCard.vue'
import LatestReleaseHero, { type ReleaseHeroStage } from '@/components/layout/LatestReleaseHero.vue'
import { usePlayerStore } from '@/stores/player'
import { usePodcastChartStore } from '@/stores/podcastChart'

const newspaper = ref<InstanceType<typeof PaperSection>>()
const newton = ref<InstanceType<typeof PaperSection>>()
const papers = reactive<Record<'newspaper' | 'newton', HomePaperSnapshot>>({
  newspaper: { loading: true, error: false },
  newton: { loading: true, error: false },
})

function retryPaper(type: 'newspaper' | 'newton') {
  void (type === 'newspaper' ? newspaper.value : newton.value)?.retry()
}
function paperStatus(type: 'newspaper' | 'newton'): ReleaseHeroStage {
  const { published, loading, error } = papers[type]
  return published ? 'ready' : loading ? 'loading' : error ? 'error' : 'empty'
}

const chart = usePodcastChartStore()
const player = usePlayerStore()
const episodes = computed(() => chart.chart?.releases ?? [])
const selectedEpisode = ref(0)
const episode = computed(() => episodes.value[selectedEpisode.value])
const activeEpisode = computed(() => episode.value && player.track?.id === episode.value.id && player.track.source === episode.value.source)
const podcastStatus = computed<ReleaseHeroStage>(() => episode.value ? 'ready' : chart.error ? 'error' : chart.loading || !chart.chart ? 'loading' : 'empty')
const episodeAction = computed(() => activeEpisode.value && player.status === 'playing'
  ? { label: 'Пауза', icon: 'pause' }
  : activeEpisode.value && player.status === 'loading' ? { label: 'Отменить загрузку', icon: 'close' }
    : { label: 'Слушать', icon: 'play_arrow' })
</script>

<template>
  <div class="editorial-home">
    <HeroSection :papers="papers" @retry-paper="retryPaper"/>
    <FeedSection/>

    <div class="editorial-home__format">
      <LatestReleaseHero id="latest-newspaper" format="newspaper" label="Газета «Мегабайт»"
                         :releases="papers.newspaper.releases" :status="paperStatus('newspaper')"
                         catalog-label="К выпускам газеты" :catalog-to="{ name: 'newspapers', query: { type: 'newspaper' } }">
        <template #action="{ index }">
          <RouterLink v-if="papers.newspaper.releases?.[index]" class="editorial-button editorial-button--primary"
                      :to="{ name: 'newspaper', params: { id: papers.newspaper.releases[index].id } }">Читать выпуск</RouterLink>
        </template>
      </LatestReleaseHero>
      <PaperSection id="newspapers" ref="newspaper" title="Газета" type="newspaper" observe-latest @latest="papers.newspaper = $event"/>
    </div>

    <div class="editorial-home__format">
      <LatestReleaseHero id="latest-newtone" format="newton" label="Журнал NewTone"
                         :releases="papers.newton.releases" :status="paperStatus('newton')"
                         catalog-label="К выпускам NewTone" :catalog-to="{ name: 'newspapers', query: { type: 'newton' } }">
        <template #action="{ index }">
          <RouterLink v-if="papers.newton.releases?.[index]" class="editorial-button editorial-button--primary"
                      :to="{ name: 'newspaper', params: { id: papers.newton.releases[index].id } }">Читать выпуск</RouterLink>
        </template>
      </LatestReleaseHero>
      <PaperSection id="magazine" ref="newton" title="Журнал NewTone" type="newton" observe-latest @latest="papers.newton = $event"/>
    </div>

    <div class="editorial-home__format">
      <LatestReleaseHero id="latest-podcast" format="podcast" label="Подкасты"
                         :releases="episodes" @select="selectedEpisode = $event" :status="podcastStatus" catalog-label="К подкастам" :catalog-to="{ name: 'podcasts' }">
        <template #action>
          <button v-if="episode" type="button" class="editorial-button editorial-button--primary" @click="player.toggle(episode)">
            <AppIcon :name="episodeAction.icon" :size="20"/>{{ episodeAction.label }}
          </button>
        </template>
      </LatestReleaseHero>
      <PodcastRail/>
    </div>

    <ArchiveSection id="stories" title="Большие истории" :fetch-page="fetchStories" :item-key="(item) => item.href">
      <template #default="{ item }">
        <ArchiveCard :title="item.title" :cover="item.image" :href="item.href"/>
      </template>
    </ArchiveSection>
  </div>
</template>

<style scoped>
.editorial-home__format { display: grid; min-inline-size: 0; gap: var(--heading-gap); }
</style>
