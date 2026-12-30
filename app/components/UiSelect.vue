<script setup lang="ts">
defineOptions({ inheritAttrs: false })
interface UiSelectOption {
  value: string | number | boolean | null | undefined
  label: string
  disabled?: boolean
}
const props = withDefaults(defineProps<{
  modelValue?: string | number | boolean | null
  options?: UiSelectOption[]
  placeholder?: string
  disabled?: boolean
  size?: 'sm' | 'md'
}>(), { options: () => [], size: 'md' })
const emit = defineEmits<{ 'update:modelValue': [value: any] }>()
function onChange(event: Event) {
  const raw = (event.target as HTMLSelectElement).value
  const found = props.options.find(option => String(option.value ?? '') === raw)
  emit('update:modelValue', found ? found.value : raw)
}
</script>
<template>
  <span class="ui-select" :class="[`ui-select-${size}`, { 'is-disabled': disabled }]">
    <select
      v-bind="$attrs"
      :value="modelValue === null || modelValue === undefined ? '' : String(modelValue)"
      :disabled="disabled"
      @change="onChange"
    >
      <option v-if="placeholder !== undefined" value="">{{ placeholder }}</option>
      <slot>
        <option v-for="option in options" :key="String(option.value ?? '')" :value="String(option.value ?? '')" :disabled="option.disabled">{{ option.label }}</option>
      </slot>
    </select>
    <UiIcon name="down" class="ui-select-arrow" />
  </span>
</template>
