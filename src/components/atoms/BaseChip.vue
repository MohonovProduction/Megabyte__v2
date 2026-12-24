<script setup lang="ts">
import AppIcon from './AppIcon.vue'
defineProps<{ removable?: boolean; active?: boolean; label: string }>()
defineEmits<{ select: [] }>()
</script>

<template>
  <button type="button" :class="{ active }" :aria-pressed="active" @click="$emit('select')">
    {{ label }}<AppIcon v-if="removable" name="close" :size="16"/>
  </button>
</template>
