<script setup lang="ts">
withDefaults(defineProps<{ name: string; size?: number; filled?: boolean }>(), {size: 20, filled: false})
</script>

<template>
  <span class="material-symbols-rounded app-icon" :class="{ 'app-icon--filled': filled }" :style="{ fontSize: `${size}px` }" aria-hidden="true">{{
      name
    }}</span>
</template>
