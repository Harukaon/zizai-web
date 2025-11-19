<template>
  <div class="relative bg-white dark:bg-[#39404F] rounded-xl shadow-sm border border-gray-300 dark:border-gray-700
              transition-all duration-150 ease-in-out mx-2 sm:mx-4 md:mx-0">
    <a-textarea
      :value="modelValue"
      @update:value="value => $emit('update:modelValue', value)"
      @keydown.enter="handleEnterKey"
      ref="textareaRef"
      :placeholder="placeholder"
      :disabled="false"
      :auto-size="{ minRows: 2, maxRows: 8 }"
      class="w-full border-0 rounded-xl  bg-transparent focus:outline-none resize-none 
             text-[#4D5562] dark:text-gray-300 placeholder-gray-500 dark:placeholder-gray-400 
             p-3  sm:p-4 "
      :class="disabled ? 'opacity-80' : ''"
    />
    <div class=" pt-[50px] rounded-xl dark:bg-[#39404F]">
    <!-- 功能按钮组，左下角位置 -->
    <div class="absolute bottom-2 left-2 flex flex-row gap-2">
      <!-- 小说基本信息按钮 -->
      <div 
        @click="$emit('openInfoModal')"
        class="novel-info-button w-10 h-10 flex flex-col items-center justify-center rounded-xl 
               bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700
               shadow-sm hover:shadow hover:bg-gray-200 dark:hover:bg-gray-700
               cursor-pointer transition-all duration-200 ease-in-out
               text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
        :class="{ 'novel-info-active': hasSelectedNovel }"
        title="小说基本信息"
      >
        <Icon icon="tabler:book" class="text-lg" />
        <span class="text-[9px] mt-0.5">信息</span>
      </div>
      
      <!-- 小说大纲按钮 -->
      <div 
        @click="$emit('openOutlineModal')"
        class="w-10 h-10 flex flex-col items-center justify-center rounded-xl 
               bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700
               shadow-sm hover:shadow hover:bg-gray-200 dark:hover:bg-gray-700
               cursor-pointer transition-all duration-200 ease-in-out
               text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
        :class="{ 'novel-outline-active': hasSelectedOutline }"
        title="小说大纲"
      >
        <Icon icon="tabler:list-details" class="text-lg" />
        <span class="text-[9px] mt-0.5">大纲</span>
      </div>
      
      <!-- 角色库按钮 -->
      <div 
        @click="$emit('openCharacterModal')"
        class="w-10 h-10 flex flex-col items-center justify-center rounded-xl 
               bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700
               shadow-sm hover:shadow hover:bg-gray-200 dark:hover:bg-gray-700
               cursor-pointer transition-all duration-200 ease-in-out
               text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
        :class="{ 'novel-character-active': hasSelectedCharacters }"
        title="角色库"
      >
        <Icon icon="tabler:users" class="text-lg" />
        <span class="text-[9px] mt-0.5">角色</span>
      </div>
      
      <!-- 历史记录按钮 -->
      <div 
        @click="$emit('openHistoryModal')"
        class="w-10 h-10 flex flex-col items-center justify-center rounded-xl 
               bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700
               shadow-sm hover:shadow hover:bg-gray-200 dark:hover:bg-gray-700
               cursor-pointer transition-all duration-200 ease-in-out
               text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
        title="历史记录"
      >
        <Icon icon="tabler:history" class="text-lg" />
        <span class="text-[9px] mt-0.5">历史</span>
      </div>
    </div>
    
    <button 
      @click="handleSubmitClick"
      :disabled="!modelValue || !modelValue.trim() || disabled"
      title="生成小说起点"
      class="absolute bottom-2 right-2 sm:bottom-2 sm:right-2 p-0 w-10 h-10 flex items-center justify-center rounded-xl 
             focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
    >
      <!-- 主背景 -->
      <div class="absolute inset-0 bg-gradient-to-tr from-blue-700 via-indigo-500 to-fuchsia-600 rounded-xl"></div>
      <!-- 全息效果层 -->
      <div class="absolute inset-0 rounded-xl overflow-hidden mix-blend-overlay">
        <div class="w-full h-full bg-[linear-gradient(135deg,rgba(255,255,255,0.3)_0%,rgba(255,255,255,0)_50%,rgba(255,255,255,0.3)_100%)]"></div>
      </div>
      <!-- 网格纹理 -->
      <div class="absolute inset-0 rounded-xl overflow-hidden">
        <div class="w-full h-full opacity-20 bg-[linear-gradient(90deg,transparent_9px,rgba(255,255,255,0.8)_10px,transparent_11px),linear-gradient(0deg,transparent_9px,rgba(255,255,255,0.8)_10px,transparent_11px)] bg-[size:10px_10px]"></div>
      </div>
      <!-- 内部光晕 -->
      <div class="absolute inset-[2px] rounded-[9px] bg-gradient-to-br from-blue-400/40 via-indigo-500/20 to-purple-600/40"></div>
      <!-- 边缘发光 -->
      <div class="absolute inset-0 rounded-xl border border-white/30"></div>
      <!-- 中心光点 -->
      <div class="absolute inset-0 flex items-center justify-center">
        <div class="w-5 h-5 rounded-full bg-gradient-to-r from-cyan-300 to-blue-300 opacity-30 blur-sm"></div>
      </div>
      <!-- 图标 -->
      <span class="relative z-10">
        <Icon icon="ph:sparkle-duotone" class="text-lg sm:text-xl text-white" style="text-shadow: 0 0 5px rgba(255,255,255,0.5);" />
      </span>
    </button>
  </div>
  </div>
</template>

<script setup>
import { ref, watch, nextTick, onMounted } from 'vue';
import { Icon } from '@iconify/vue';
import { useIndexStore } from '@/stores/index';

const indexStore = useIndexStore();

const props = defineProps({
  modelValue: {
    type: String,
    default: ''
  },
  placeholder: {
    type: String,
    default: '请输入内容...'
  },
  maxRows: {
    type: Number,
    default: 8
  },
  disabled: {
    type: Boolean,
    default: false
  },
  hasSelectedNovel: {
    type: Boolean,
    default: false
  },
  hasSelectedOutline: {
    type: Boolean,
    default: false
  },
  hasSelectedCharacters: {
    type: Boolean,
    default: false
  }
});

const emit = defineEmits([
  'update:modelValue', 
  'submit', 
  'openInfoModal', 
  'openOutlineModal', 
  'openCharacterModal',
  'openHistoryModal'
]);

const textareaRef = ref(null);

// 添加focusInput方法，用于从父组件调用
const focusInput = () => {
  nextTick(() => {
    textareaRef.value?.focus();
  });
};

// 向父组件暴露focusInput方法
defineExpose({
  focusInput
});

const handleInput = (value) => {
  emit('update:modelValue', value);
};

const handleSubmitClick = () => {
  if (props.modelValue && props.modelValue.trim()) {
    emit('submit', props.modelValue);
  }
};

const handleEnterKey = (event) => {
  if (indexStore.isMobile) {
    return;
  }
  
  if (!event.shiftKey) {
    event.preventDefault();
    handleSubmitClick();
  }
};
</script>

<style scoped>
:deep(.ant-input) {
  outline: none !important;
  box-shadow: none !important;
  padding: 12px !important;
  padding-right: 5px !important; /* 为右侧按钮留空间 */
}

:deep(.ant-input:hover) {
  outline: none !important;
  box-shadow: none !important;
  border-color: transparent !important;
}

:deep(.ant-input:focus) {
  outline: none !important;
  box-shadow: none !important;
  border-color: transparent !important;
}

:deep(.ant-input-focused) {
  outline: none !important;
  box-shadow: none !important;
  border-color: transparent !important;
}

:deep(.ant-input-affix-wrapper:hover) {
  outline: none !important;
  box-shadow: none !important;
  border-color: transparent !important;
}

:deep(.ant-input-affix-wrapper:focus),
:deep(.ant-input-affix-wrapper-focused) {
  outline: none !important;
  box-shadow: none !important;
  border-color: transparent !important;
}

:deep(.ant-input-textarea-clear-icon) {
  display: none;
}

/* 信息按钮激活样式 */
.novel-info-active {
  background-color: #10b981 !important; /* 绿色背景 */
  color: white !important;
  border-color: #059669 !important;
  animation: pulse 0.5s ease;
}

.novel-info-active span {
  color: white !important;
}

@keyframes pulse {
  0% { transform: scale(1); }
  50% { transform: scale(1.05); }
  100% { transform: scale(1); }
}

/* 大纲按钮激活样式 */
.novel-outline-active {
  background-color: #10b981 !important; /* 绿色背景 */
  color: white !important;
  border-color: #059669 !important;
  animation: pulse 0.5s ease;
}

.novel-outline-active span {
  color: white !important;
}

/* 角色按钮激活样式 */
.novel-character-active {
  background-color: #10b981 !important; /* 绿色背景 */
  color: white !important;
  border-color: #059669 !important;
  animation: pulse 0.5s ease;
}

.novel-character-active span {
  color: white !important;
}
</style> 