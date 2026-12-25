<script setup lang="ts">
import { ref, watch } from 'vue'

const props = defineProps<{ src: string; sizes?: string; srcset?: string }>()
const emit = defineEmits<{ error: [] }>()
const element = ref<HTMLImageElement>()
const state = ref<'loading' | 'ready' | 'error'>('loading')

watch(() => props.src, () => { state.value = 'loading' }, { flush: 'sync' })

function fail() {
  state.value = 'error'
  emit('error')
}

async function show(event: Event) {
  const image = event.currentTarget as HTMLImageElement
  const source = props.src
  try {
    await image.decode()
    if (image === element.value && source === props.src) state.value = 'ready'
  } catch {
    if (image === element.value && source === props.src) fail()
  }
}
</script>

<template>
  <img :key="src" ref="element" :sizes="sizes" :srcset="srcset" :src="src" decoding="async"
    :class="{ 'decoded-image--loading': state === 'loading', 'decoded-image--ready': state === 'ready' }" @load="show" @error="fail" />
</template>
