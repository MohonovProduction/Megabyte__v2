<script setup lang="ts">
import {useLeavingPresence} from '@/motion/presence'
import { updateMetadata } from '@/utils/pageMetadata'
import PodcastPlayer from '@/components/layout/PodcastPlayer.vue'
import { computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useReaderPanelStack } from '@/composables/useReaderPanelStack'
import CookieBanner from '@/components/layout/CookieBanner.vue'
import {useCookieNotice} from '@/composables/useCookieNotice'
import SiteFooter from '@/components/layout/SiteFooter.vue'
import SiteHeader from '@/components/layout/SiteHeader.vue'
const presence = useLeavingPresence()
const route = useRoute()
const reader = new Set(['publication'])
const paperIssue = computed(() => Boolean(route.meta.paperIssue))
const {
  shell, podcastCard, readerCard, hasPlayer, fullscreen, readerVisible, shared, front, preview,
  playerInteractive, readerInteractive, switchLabel, raisedReader, geometry, reveal, hidePreview, swap,
} = useReaderPanelStack(paperIssue)
const {acknowledged: cookieAcknowledged,dismiss: dismissCookieNotice} = useCookieNotice()
const theme = computed(() => (reader.has(String(route.name)) || route.meta.paperIssue) ? 'reader' : 'editorial')
watch(() => route.path, path => {
  updateMetadata(path, route.name === 'not-found' ? { title: 'Страница не найдена' } : undefined)
}, { immediate: true })
</script>

<template>
  <div class="site-shell" :class="[`site-shell--${theme}`, { 'site-shell--paper': paperIssue }]">
    <SiteHeader />
    <main>
      <RouterView v-slot="{ Component, route: page }">
        <Transition name="route-page" mode="out-in" @before-leave="presence.leave" @before-enter="presence.enter" @after-leave="presence.done" @leave-cancelled="presence.enter">
          <!-- Archive siblings share one shell; MotionSwap owns their content transition. The existing PDF issue key stays intact. -->
          <component :is="Component" :key="page.meta.paperIssue ? 'paper-issue-' + page.params.id : page.meta.paperType ? 'paper-archive' : page.path" />
        </Transition>
      </RouterView>
    </main>
    <SiteFooter />
    <!-- Scope the shared reveal parameter to overlays, not article descendants. -->
    <div class="floating-panel-root tw:contents">
      <CookieBanner :visible="!cookieAcknowledged && !fullscreen" :stack="shell" @dismiss="dismissCookieNotice"/>
      <div ref="shell" class="floating-panel-stack tw:fixed tw:layer-player"
           :class="{
             'floating-panel-stack--has-player': hasPlayer,
             'floating-panel-stack--reader-visible': readerVisible,
             'floating-panel-stack--shared': shared,
             'floating-panel-stack--preview': shared && preview,
             'floating-panel-stack--fullscreen': fullscreen,
             'floating-panel-stack--reader-raised': paperIssue && raisedReader,
           }"
           :data-front="shared ? front : undefined" :style="geometry">
        <div id="podcast-panel-card" ref="podcastCard" class="floating-panel-stack__player"
             :class="{ 'floating-panel-stack__card--interactive': playerInteractive }"
             :inert="!playerInteractive" :aria-hidden="!playerInteractive || undefined">
          <PodcastPlayer managed />
        </div>
        <div ref="readerCard" class="floating-panel-stack__reader"
             :class="{ 'floating-panel-stack__card--interactive': readerInteractive }"
             :inert="!readerInteractive" :aria-hidden="!readerInteractive || undefined">
          <!-- Vue's Teleport target must be stable, including while the reader is hidden. -->
          <div id="pdf-hotbar-host" />
        </div>
        <button v-if="shared" type="button" class="floating-panel-stack__switch tw:cursor-pointer tw:rounded-pill tw:no-border tw:bg-transparent"
                :aria-label="switchLabel" :title="switchLabel"
                :aria-controls="front === 'player' ? 'pdf-hotbar-host' : 'podcast-panel-card'"
                @pointerenter="reveal" @pointerleave="hidePreview" @blur="hidePreview" @click="swap"/>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Native and fallback fullscreen must not paint the notice during exit. */
.site-shell:has(.floating-panel-stack--fullscreen) :deep(.cookie-banner) { visibility: hidden; }
</style>
