<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import BaseButton from '@/components/atoms/BaseButton.vue'

const props = withDefaults(defineProps<{
  loading: boolean; error: boolean; empty: boolean; more?: boolean; listId?: string
  loadingText?: string; errorText?: string; emptyText?: string; moreLabel?: string; retryLabel?: string
  end?: boolean; endText?: string; keepAction?: boolean; visibleLoading?: boolean; align?: 'inline' | 'center'
}>(), {
  loadingText: 'Загрузка…', errorText: 'Не удалось загрузить материалы.', emptyText: 'Материалов пока нет.',
  moreLabel: 'Показать ещё', retryLabel: 'Повторить', endText: '', align: 'inline',
})
const emit = defineEmits<{ load: []; actionFocus: [focused: boolean] }>()
const root = ref<HTMLElement>()
const status = ref<HTMLElement>()
const message = computed(() => props.loading ? props.loadingText : props.error ? props.errorText : props.empty ? props.emptyText : props.end ? props.endText : '')
const canLoad = computed(() => props.error || Boolean(props.more && !props.empty))
const showAction = computed(() => canLoad.value || props.keepAction)
watch(showAction, async visible => {
  if (visible || !root.value?.contains(document.activeElement) || document.activeElement?.tagName !== 'BUTTON') return
  await nextTick()
  if (document.activeElement === document.body) status.value?.focus()
})
</script>
<template>
  <div ref="root" class="editorial-status" :class="{ 'editorial-status--center': align === 'center' }">
    <p ref="status" role="status" tabindex="-1" :data-loading="loading && !visibleLoading || undefined">{{ message }}</p>
    <BaseButton v-if="showAction" :busy="loading" :soft-disabled="!canLoad" :aria-controls="listId"
                @focus="emit('actionFocus', true)" @blur="emit('actionFocus', false)" @click="emit('load')">
      {{ error ? retryLabel : moreLabel }}
    </BaseButton>
  </div>
</template>
<style scoped>
.editorial-status--center { display: grid; justify-items: center; text-align: center; gap: var(--space-2); }
.editorial-status--center p:empty:not(:focus) { display:none; }
</style>
