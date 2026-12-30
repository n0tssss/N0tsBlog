<script setup lang="ts">
withDefaults(defineProps<{
  modelValue: string
  presets?: string[]
}>(), { presets: () => [] })
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()
</script>
<template>
  <div class="ui-color-picker">
    <div class="ui-color-row">
      <input
        type="color"
        :value="modelValue"
        aria-label="选择主题色"
        @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
      >
      <UiInput
        :model-value="modelValue"
        maxlength="7"
        placeholder="#5fb4f1"
        aria-label="主题色十六进制值"
        @update:model-value="emit('update:modelValue', String($event))"
      />
    </div>
    <div v-if="presets.length" class="ui-color-presets">
      <button
        v-for="color in presets"
        :key="color"
        type="button"
        class="ui-color-swatch"
        :class="{ active: color.toLowerCase() === modelValue.toLowerCase() }"
        :style="{ background: color }"
        :aria-label="`使用主题色 ${color}`"
        :title="color"
        @click="emit('update:modelValue', color)"
      />
    </div>
  </div>
</template>
