<script setup lang="ts">
import AppIcon, {type IconSize} from './AppIcon.vue'
import BaseButton from './BaseButton.vue'
import ControlContent from './ControlContent.vue'

withDefaults(defineProps<{
  icon: string;
  label: string;
  variant?: 'secondary' | 'quiet' | 'primary' | 'segment';
  pressed?: boolean;
  size?: IconSize;
  filled?: boolean;
  disabled?: boolean;
  busy?: boolean
}>(), {size: 'md', filled: false, pressed: undefined})
defineEmits<{ click: [event: MouseEvent] }>()
</script>

<template>
  <BaseButton class="icon-button" size="icon" :variant="variant" :disabled="disabled" :busy="busy" :aria-label="label" :aria-pressed="pressed" @click="$emit('click', $event)">
    <ControlContent :state="icon + String(filled)">
      <AppIcon :name="icon" :size="size" :filled="filled"/>
    </ControlContent>
  </BaseButton>
</template>
