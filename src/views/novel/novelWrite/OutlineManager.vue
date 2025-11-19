<template>
  <div class="flex flex-col h-full">
    <!-- 标题栏 -->
    <div class="px-4 py-3">
      <div class="flex flex-wrap items-center gap-3 mb-3">
        <h2 class="text-base font-medium text-gray-900 dark:text-gray-100 mr-auto">大纲管理</h2>
        <button
          @click="saveOutline"
          :disabled="saving || isOverLimit"
          class="py-1.5 px-3 text-xs font-medium bg-gray-900 hover:bg-gray-800 text-white rounded-md shadow-sm
                transition-colors dark:bg-gray-700 dark:hover:bg-gray-600 flex items-center gap-1.5 whitespace-nowrap"
        >
          <Icon v-if="saving" icon="tabler:loader-2" class="w-3.5 h-3.5 animate-spin" />
          {{ saving ? '保存中...' : '保存大纲' }}
        </button>
      </div>
    </div>
    
    <!-- 内容区域 -->
    <div class="flex-1 overflow-y-auto p-4 relative">
      <!-- 加载状态 -->
      <div v-if="loading" class="absolute inset-0 flex items-center justify-center bg-opacity-50 dark:bg-opacity-50 z-10">
        <Icon icon="tabler:loader-2" class="w-8 h-8 animate-spin text-gray-500" />
      </div>
      
      <!-- 大纲编辑区 -->
      <div class="mb-4">
        <div class="flex flex-col gap-2">
          <div class="text-sm font-medium text-gray-700 dark:text-gray-300">故事大纲</div>
          <textarea
            v-model="outlineContent"
            rows="20"
            placeholder="请输入故事大纲内容..."
            class="w-full p-4 text-sm text-gray-700 dark:text-gray-300
                 border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800
                 rounded-md focus:outline-none focus:ring-1 focus:ring-gray-400 dark:focus:ring-gray-600 resize-none"
          ></textarea>
          
          <!-- 字数限制提示 -->
          <div v-if="isOverLimit" class="text-xs text-red-500 font-medium mt-1 flex items-center">
            <Icon icon="tabler:alert-circle" class="w-3.5 h-3.5 mr-1" />
            超出字数限制！当前字数: {{ wordCount }}/20000
          </div>
        </div>
      </div>
      
      <!-- 更新时间 -->
      <div v-if="updateTime" class="text-xs text-gray-500 dark:text-gray-400 text-right">
        最后更新时间: {{ formatDateTime(updateTime) }}
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, watch, computed } from 'vue'
import { useEditorStore } from '@/stores/editorStore'
import { outlineAPI } from '@/api/outline'
import { Icon } from "@iconify/vue"

const editor = useEditorStore()
const props = defineProps({
  active: {
    type: Boolean,
    default: false
  }
})

// 常量
const MAX_WORD_COUNT = 20000

// 状态变量
const outlineContent = ref('')
const loading = ref(false)
const saving = ref(false)
const updateTime = ref(null)

// 计算字数
const wordCount = computed(() => {
  return outlineContent.value.length
})

// 判断是否超出字数限制
const isOverLimit = computed(() => {
  return wordCount.value > MAX_WORD_COUNT
})

// 只在激活时获取大纲数据
watch(() => props.active, async (newVal) => {
  if (newVal && editor.novelId) {
    await fetchOutline()
  }
}, { immediate: true })

// 获取大纲数据
const fetchOutline = async () => {
  if (!editor.novelId) return
  
  loading.value = true
  try {
    const res = await outlineAPI.getDetail(editor.novelId)
    if (res.code === 200) {
      outlineContent.value = res.data?.content || ''
      updateTime.value = res.data?.updateTime || null
    } else {
      showMessage('error', res.msg || '获取大纲失败')
    }
  } catch (error) {
    console.error('获取大纲失败:', error)
    showMessage('error', '获取大纲失败')
  } finally {
    loading.value = false
  }
}

// 保存大纲
const saveOutline = async () => {
  if (!editor.novelId) {
    showMessage('warning', '请先选择小说')
    return
  }
  
  // 检查字数限制
  if (isOverLimit.value) {
    showMessage('warning', `内容超出字数限制(${MAX_WORD_COUNT}字)，请精简后再保存`)
    return
  }
  
  saving.value = true
  try {
    const res = await outlineAPI.save({
      novelId: editor.novelId,
      content: outlineContent.value
    })
    
    if (res.code === 200) {
      showMessage('success', '大纲保存成功')
      // 重新获取最新数据，包括更新时间
      await fetchOutline()
    } else {
      showMessage('error', res.msg || '大纲保存失败')
    }
  } catch (error) {
    console.error('保存大纲失败:', error)
    showMessage('error', '保存大纲失败')
  } finally {
    saving.value = false
  }
}

// 使用原生方式显示消息提示
const showMessage = (type, message) => {
  // 可以在这里实现一个简单的消息通知，或者使用自定义Toast组件
  console.log(`[${type}] ${message}`)
  // 例如使用window.alert进行简单展示，实际项目中可以替换为自定义的通知组件
  if (type === 'error') {
    alert(message)
  }
}

// 格式化日期时间
const formatDateTime = (timestamp) => {
  if (!timestamp) return ''
  const date = new Date(timestamp)
  return date.toLocaleString()
}
</script> 