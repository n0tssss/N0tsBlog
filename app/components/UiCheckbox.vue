<script setup lang="ts">
defineOptions({ inheritAttrs: false })
withDefaults(defineProps<{
  modelValue?: boolean
  label?: string
  disabled?: boolean
}>(), { modelValue: false })
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>()
</script>
<template>
  <label class="ui-checkbox" :class="{ 'is-disabled': disabled }">
    <input
      v-bind="$attrs"
      type="checkbox"
      :checked="modelValue"
      :disabled="disabled"
      @change="emit('update:modelValue', ($event.target as HTMLInputElement).checked)"
    >
    <span><slot>{{ label }}</slot></span>
  </label>
</template>
