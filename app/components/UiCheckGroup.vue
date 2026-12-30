<script setup lang="ts">
interface UiCheckOption {
  value: any
  label: string
  disabled?: boolean
}
const props = withDefaults(defineProps<{
  modelValue?: any[]
  options?: UiCheckOption[]
}>(), { modelValue: () => [], options: () => [] })
const emit = defineEmits<{ 'update:modelValue': [value: any[]] }>()
function toggle(value: any, checked: boolean) {
  const next = new Set(props.modelValue ?? [])
  if (checked) next.add(value)
  else next.delete(value)
  emit('update:modelValue', [...next])
}
</script>
<template>
  <div class="ui-check-group" role="group">
    <label v-for="option in options" :key="String(option.value)" class="ui-checkbox" :class="{ 'is-disabled': option.disabled }">
      <input
        type="checkbox"
        :value="option.value"
        :checked="modelValue.includes(option.value)"
        :disabled="option.disabled"
        @change="toggle(option.value, ($event.target as HTMLInputElement).checked)"
      >
      <span>{{ option.label }}</span>
    </label>
    <slot v-if="!options.length" />
  </div>
</template>
