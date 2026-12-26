<script setup lang="ts">
import BaseChip from '@/components/atoms/BaseChip.vue'
import { ref } from 'vue'
import AppIcon from '@/components/atoms/AppIcon.vue'
import ArchiveCard from '@/components/molecules/ArchiveCard.vue'
import ContentStatus from '@/components/molecules/ContentStatus.vue'
import EditorialList from '@/components/molecules/EditorialList.vue'
import cover from './podcast-cover.svg'

type State = 'loading' | 'ready' | 'empty' | 'error'
const state = ref<State>('loading')
const choices: { state: State; label: string }[] = [
  { state: 'loading', label: 'Загрузка' },
  { state: 'ready', label: 'Показать контент' },
  { state: 'empty', label: 'Пусто' },
  { state: 'error', label: 'Ошибка' },
]
</script>

<template>
  <div id="showcase-loading" class="loading-example editorial-section tw:grid tw:gap-content tw:min-w-0">
    <h3>Смена состояния выдачи</h3>
    <p class="editorial-meta">Выберите «Загрузка», затем «Показать контент». Пример работает без запросов к API.</p>
    <div class="editorial-filters" role="group" aria-label="Состояние выдачи">
      <BaseChip v-for="choice in choices" :key="choice.state" :label="choice.label"
        :active="state === choice.state" @select="state = choice.state"/>
    </div>
    <EditorialList id="showcase-loading-list" grid-class="editorial-grid--paper" variant="paper"
      :loading="state === 'loading'" :placeholders="state === 'loading' ? 2 : 0">
      <template v-if="state === 'ready'">
        <ArchiveCard title="Демонстрационный выпуск" meta="18 декабря" :cover="cover" paper/>
        <ArchiveCard title="Выпуск без даты" :cover="cover" paper/>
      </template>
    </EditorialList>
    <ContentStatus :loading="state === 'loading'" :error="state === 'error'" :empty="state === 'empty'"
      list-id="showcase-loading-list" @load="state = 'loading'"/>
    <p class="editorial-meta loading-example__check">
      <AppIcon name="straighten" />
      Контрольная строка: при смене загрузки на готовый контент эта строка не должна подпрыгивать.
    </p>
  </div>
</template>

<style scoped>
.loading-example { display: grid; gap: var(--space-3); }
.loading-example :is(h3, p) { margin: 0; }
.loading-example__check { display: flex; align-items: center; gap: var(--space-2); }
.loading-example :deep(.editorial-card) { pointer-events: none; }
</style>
