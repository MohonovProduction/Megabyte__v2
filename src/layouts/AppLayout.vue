<script setup lang="ts">
import { updateMetadata } from '@/utils/pageMetadata'
import PodcastPlayer from '@/components/layout/PodcastPlayer.vue'
import { computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import SiteFooter from '@/components/layout/SiteFooter.vue'
import SiteHeader from '@/components/layout/SiteHeader.vue'
const route = useRoute()
const reader = new Set(['publication'])
const theme = computed(() => (reader.has(String(route.name)) || route.meta.paperIssue) ? 'reader' : 'editorial')
watch(() => route.path, path => {
  updateMetadata(path, route.name === 'not-found' ? { title: 'Страница не найдена' } : undefined)
}, { immediate: true })
</script>

<template>
  <div class="site-shell" :class="`site-shell--${theme}`">
    <SiteHeader />
    <main>
      <RouterView v-slot="{ Component, route: page }">
        <Transition name="route-page" mode="out-in">
          <component :is="Component" :key="page.meta.paperIssue ? 'paper-issue-' + page.params.id : page.path" />
        </Transition>
      </RouterView>
    </main>
    <SiteFooter />
    <PodcastPlayer />
  </div>
</template>
