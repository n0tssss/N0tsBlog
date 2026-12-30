<script setup lang="ts">
defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{
  modelValue?: string | null
  rows?: number | string
  size?: 'sm' | 'md'
  invalid?: boolean
  modelModifiers?: { trim?: boolean }
}>(), { rows: 3, size: 'md' })
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()
function onInput(event: Event) {
  let value = (event.target as HTMLTextAreaElement).value
  if (props.modelModifiers?.trim) value = value.trim()
  emit('update:modelValue', value)
}
</script>
<template>
  <textarea
    v-bind="$attrs"
    class="ui-textarea"
    :class="[`ui-textarea-${size}`, { 'is-invalid': invalid }]"
    :rows="rows"
    :value="modelValue ?? ''"
    @input="onInput"
  />
</template>
