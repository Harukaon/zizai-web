<template>
  <a-modal
    :open="visible"
    title="小说基本信息"
    @cancel="$emit('close')"
    :footer="null"
    :maskClosable="true"
    :destroyOnClose="true"
    class="novel-modal"
  >
    <div class="space-y-5">
      <a-alert
        v-if="!novelInfo.title && !novelInfo.description"
        message="小说信息由AI自动生成"
        description="持续与AI交流，它会根据您的想法自动完善小说标题、简介和标签等信息。"
        type="info"
        show-icon
        class="bg-gray-50 border-gray-200 dark:bg-gray-700/30 dark:border-gray-600/50"
      />
      
      <div>
        <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">小说标题</label>
        <a-input
          v-model:value="editableInfo.title"
          placeholder="与AI交流后自动生成"
          :disabled="!novelInfo.title"
          class="w-full novel-input"
        />
      </div>
      
      <div>
        <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">小说描述</label>
        <a-textarea
          v-model:value="editableInfo.description"
          placeholder="与AI交流后自动生成"
          :rows="6"
          :disabled="!novelInfo.description"
          class="w-full novel-textarea"
        />
      </div>
    </div>
  </a-modal>
</template>

<script setup>
import { inject, ref, watch } from 'vue';

const isDark = inject('isDark', false);

// 可编辑的信息，初始为空
const editableInfo = ref({
  title: '',
  description: ''
});

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  },
  novelInfo: {
    type: Object,
    default: () => ({ title: '', description: '' })
  }
});

// 监听novelInfo变化，更新编辑字段
watch(() => props.novelInfo, (newInfo) => {
  if (newInfo.title || newInfo.description) {
    editableInfo.value = { ...newInfo };
  }
}, { deep: true, immediate: true });

defineEmits(['close']);
</script>

<style scoped>
/* 自定义暗色模式下的样式 */
.dark .novel-input,
.dark .novel-textarea {
  @apply bg-gray-700/50 text-gray-400 border-gray-600;
}

.dark .novel-input::placeholder,
.dark .novel-textarea::placeholder {
  @apply text-gray-500;
}

/* 信息指示器激活状态 */
:global(.novel-info-indicator.active) {
  @apply bg-green-500 text-white;
  animation: pulse 0.5s ease;
}

@keyframes pulse {
  0% { transform: scale(1); }
  50% { transform: scale(1.1); }
  100% { transform: scale(1); }
}
</style> 