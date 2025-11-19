<template>
  <div class="textarea-wrapper" :class="{ 'has-error': isOverLimit }">
    <a-textarea
      v-model:value="localValue"
      :placeholder="placeholder"
      :maxlength="maxlength"
      :auto-size="autoSizeConfig"
      @input="onInput"
      class="textarea"
    />
    <div v-if="shouldShowCount" class="character-count" :class="{ 'text-red-500': isOverLimit }">
      {{ localValue.length }} / {{ maxlength }}
    </div>
  </div>
</template>

<script setup>
import { ref, watch, computed } from 'vue'

const props = defineProps({
  modelValue: { type: String, default: '' },
  placeholder: { type: String, default: '' },
  maxlength: { type: Number, required: true },
  minRows: { type: Number, default: 4 },
  maxRows: { type: Number, default: null },
})
const emit = defineEmits(['update:modelValue'])

const localValue = ref(props.modelValue)

const calcMaxRows = computed(() => {
  if (props.maxRows) return props.maxRows
  // 根据 maxlength 自动给一个合理的默认值
  return props.maxlength <= 600 ? 6 : 16
})

const autoSizeConfig = computed(() => ({ minRows: props.minRows, maxRows: calcMaxRows.value }))

const isOverLimit = computed(() => localValue.value.length > props.maxlength)
const visibilityThreshold = computed(() => props.maxlength * 0.8)
const shouldShowCount = computed(() => localValue.value.length > visibilityThreshold.value || isOverLimit.value)

function onInput() {
  emit('update:modelValue', localValue.value)
}

watch(() => props.modelValue, (val) => {
  if (val !== localValue.value) {
    localValue.value = val
  }
})
</script>

<style scoped>
.textarea-wrapper {
  @apply w-full relative;
}
.textarea {
  @apply min-h-[6rem];
}
.textarea-wrapper.has-error .textarea {
  @apply ring-2 ring-red-500/50;
}
.character-count {
  @apply text-xs text-gray-400 absolute bottom-1.5 right-3;
}
</style> 