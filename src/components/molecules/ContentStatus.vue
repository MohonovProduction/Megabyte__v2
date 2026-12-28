<script setup lang="ts">
import ControlContent from '@/components/atoms/ControlContent.vue'
import {computed, nextTick, ref, watch} from 'vue'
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
  <div ref="root" class="editorial-status" :class="align === 'center' ? 'editorial-status--center tw:grid tw:justify-items-center tw:text-center tw:gap-2' : 'tw:flex tw:flex-wrap tw:items-center tw:gap-3'">
    <p ref="status" :class="{ 'tw:empty:not-focus:hidden': align === 'center' }" role="status" tabindex="-1" :data-loading="loading && !visibleLoading || undefined">
      {{ message }}</p>
    <BaseButton v-if="showAction" :busy="loading" :soft-disabled="!canLoad" :aria-controls="listId" :aria-label="error ? retryLabel : moreLabel" :content-resize-key="error ? retryLabel : moreLabel"
                @focus="emit('actionFocus', true)" @blur="emit('actionFocus', false)" @click="emit('load')">
      <ControlContent :state="error ? retryLabel : moreLabel">{{ error ? retryLabel : moreLabel }}</ControlContent>
    </BaseButton>
  </div>
</template>
