<script setup lang="ts">
import { nextTick, ref } from 'vue'

defineProps<{ loading: boolean; error: boolean; empty: boolean; more?: boolean; listId?: string }>()
defineEmits<{ load: [] }>()

const button = ref<HTMLButtonElement>()
const status = ref<HTMLElement>()

async function restoreFocus() {
  const active = document.activeElement
  const wasFocused = active === button.value
  await nextTick()
  if (wasFocused && document.activeElement === document.body) status.value?.focus()
}
</script>

<template>
  <div class="editorial-status">
    <p ref="status" role="status" tabindex="-1" :data-loading="loading || undefined">
      <template v-if="loading">Загрузка…</template>
      <template v-else-if="error">Не удалось загрузить материалы.</template>
      <template v-else-if="empty">Материалов пока нет.</template>
    </p>
    <button
      v-if="error || (more && !empty)"
      ref="button"
      class="editorial-button"
      type="button"
      :aria-disabled="loading"
      :aria-controls="listId"
      @click="!loading && $emit('load')"
      @vue:before-unmount="restoreFocus"
    >{{ error ? 'Повторить' : 'Показать ещё' }}</button>
  </div>
</template>
