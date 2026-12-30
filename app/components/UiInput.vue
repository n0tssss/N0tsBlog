<script setup lang="ts">
defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{
  modelValue?: string | number | null
  type?: string
  size?: 'sm' | 'md'
  invalid?: boolean
  modelModifiers?: { number?: boolean; trim?: boolean }
}>(), { type: 'text', size: 'md' })
const emit = defineEmits<{ 'update:modelValue': [value: string | number] }>()
function onInput(event: Event) {
  const el = event.target as HTMLInputElement
  let value: string | number = el.value
  if (props.modelModifiers?.trim) value = String(value).trim()
  if (props.modelModifiers?.number) {
    const parsed = Number(value)
    value = value === '' || Number.isNaN(parsed) ? '' : parsed
  }
  emit('update:modelValue', value)
}
</script>
<template>
  <input
    v-bind="$attrs"
    class="ui-input"
    :class="[`ui-input-${size}`, { 'is-invalid': invalid }]"
    :type="type"
    :value="modelValue ?? ''"
    @input="onInput"
  >
</template>
