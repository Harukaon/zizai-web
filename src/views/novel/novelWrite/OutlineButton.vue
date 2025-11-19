<template>
  <div class="absolute right-4 top-36"> <!-- 位置在角色按钮下方 -->
    <div class="relative">
      <button @click="toggleDialog"
              class="w-10 h-10 rounded-full bg-green-500 hover:bg-green-600 
                    flex items-center justify-center text-white shadow-lg">
        <span class="text-sm">大纲</span>
      </button>
      
      <!-- 浮动窗口 -->
      <div v-show="isVisible"
           class="absolute right-0 top-12 w-96 bg-white dark:bg-gray-800 
                  rounded-lg shadow-xl border border-gray-100 dark:border-gray-700
                  z-50">
        <div class="p-3 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center">
          <h3 class="text-sm font-medium text-gray-900 dark:text-gray-100">大纲</h3>
          <div class="flex items-center gap-2">
            <div class="text-xs text-gray-500">
              {{ loading ? '加载中...' : lastUpdateTime }}
            </div>
            <button @click="handleSave"
                    class="px-2 py-1 text-xs text-green-600 hover:text-green-700
                           border border-green-200 hover:border-green-300 rounded">
              保存
            </button>
          </div>
        </div>
        <div class="p-4">
          <textarea
            v-model="outlineContent"
            rows="10"
            class="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700
                   bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100
                   focus:outline-none focus:border-green-500"
            placeholder="在这里编写大纲..."
          ></textarea>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'

const props = defineProps({
  content: {
    type: String,
    default: ''
  },
  updateTime: {
    type: Number,
    default: 0
  },
  loading: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['update'])

const outlineContent = ref(props.content)
const isVisible = ref(false)

// 监听 props.content 的变化
watch(() => props.content, (newVal) => {
  outlineContent.value = newVal
})

// 格式化最后更新时间
const lastUpdateTime = computed(() => {
  if (!props.updateTime) return ''
  return new Date(props.updateTime).toLocaleString()
})

// 切换窗口显示状态
const toggleDialog = () => {
  isVisible.value = !isVisible.value
}

// 保存大纲
const handleSave = () => {
  emit('update', outlineContent.value)
}
</script> 