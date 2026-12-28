<script setup lang="ts">
import {computed, ref, watch} from 'vue'

const props = defineProps<{ src: string; sizes?: string; srcset?: string; fallbackSrc?: string }>()
const emit = defineEmits<{ error: []; fallback: [] }>()
const element = ref<HTMLImageElement>()
const retry = ref(false)
const resolvedSrc = computed(() => retry.value && props.fallbackSrc ? props.fallbackSrc : props.src)
const state = ref<'loading' | 'ready' | 'error'>('loading')

watch(() => props.src, () => {
  retry.value = false
})
watch(resolvedSrc, () => {
  state.value = 'loading'
}, {flush: 'sync'})

function fail() {
  if (!retry.value && props.fallbackSrc && props.fallbackSrc !== props.src) {
    retry.value = true
    emit('fallback')
    return
  }
  state.value = 'error'
  emit('error')
}

function onError(event: Event) {
  if (event.currentTarget === element.value) fail()
}

async function show(event: Event) {
  const image = event.currentTarget as HTMLImageElement
  const source = resolvedSrc.value
  try {
    await image.decode()
    if (image === element.value && source === resolvedSrc.value) state.value = 'ready'
  } catch {
    if (image === element.value && source === resolvedSrc.value) fail()
  }
}
</script>

<template>
  <img :key="resolvedSrc" ref="element" :sizes="retry ? undefined : sizes" :srcset="retry ? undefined : srcset" :src="resolvedSrc" decoding="async"
       :class="{ 'decoded-image--loading': state === 'loading', 'decoded-image--ready': state === 'ready' }" @load="show" @error="onError"/>
</template>
