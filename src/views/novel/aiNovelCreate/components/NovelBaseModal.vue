<template>
  <div v-if="visible" class="fixed inset-0 z-50 flex items-center justify-center">
    <!-- 遮罩层 -->
    <div 
      @click="$emit('close')" 
      class="absolute inset-0 bg-black bg-opacity-50 backdrop-blur-sm transition-opacity duration-300"
    ></div>
    
    <!-- 弹窗内容 -->
    <div 
      class="relative bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-[95%] w-full sm:w-[550px] max-h-[90vh] 
             flex flex-col transform transition-all duration-300 opacity-100 scale-100 overflow-hidden"
    >
      <!-- 弹窗头部 -->
      <div class="flex items-center justify-between px-5 py-4 border-b border-gray-200 dark:border-gray-700">
        <h3 class="text-lg font-medium text-gray-800 dark:text-gray-200">
          {{ title }}
        </h3>
        <button 
          @click="$emit('close')" 
          class="p-1.5 rounded-lg text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 
                 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors duration-200 focus:outline-none"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd" />
          </svg>
        </button>
      </div>
      
      <!-- 弹窗主体内容 -->
      <div class="flex-1 overflow-y-auto p-5">
        <slot></slot>
      </div>
      
      <!-- 弹窗底部按钮 -->
      <div v-if="$slots.footer" class="px-5 py-4 border-t border-gray-200 dark:border-gray-700 flex justify-end space-x-3">
        <slot name="footer"></slot>
      </div>
    </div>
  </div>
</template>

<script setup>
defineProps({
  title: {
    type: String,
    required: true
  },
  visible: {
    type: Boolean,
    default: false
  }
});

defineEmits(['close']);
</script>

<style scoped>
/* 弹窗进入和离开动画 */
.v-enter-active,
.v-leave-active {
  transition: opacity 0.3s ease, transform 0.3s ease;
}

.v-enter-from,
.v-leave-to {
  opacity: 0;
  transform: scale(0.95);
}
</style> 