<template>
  <div class="outline-workspace-container h-full bg-white dark:bg-gray-900">
    <div class="h-full flex flex-col">
      <!-- 头部占位区域 -->
      <div class="flex-shrink-0 h-16 relative">
        <!-- 绝对定位的头部标题栏 -->
        <div class="absolute top-0 left-0 w-full z-[10] bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700">
          <div class="relative w-full h-16 flex items-center px-4">
            <!-- 左侧按钮 -->
            <div class="absolute left-4">
              <button @click="toggleSidebar" 
                      class="md:hidden p-1.5 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                <Icon icon="tabler:menu-2" class="w-5 h-5 text-gray-600 dark:text-gray-400" />
              </button>
            </div>
            
            <!-- 中间标题 -->
            <div class="absolute left-1/2 top-1/2 transform -translate-x-1/2 -translate-y-1/2">
              <div v-if="detailOutlineStore.currentSelectedOutline" class="whitespace-nowrap">
                <input 
                  v-model="editableTitle"
                  @blur="handleTitleBlur"
                  @keydown.enter="$event.target.blur()"
                  class="text-xl font-medium bg-transparent border-none outline-none text-center
                         text-gray-900 dark:text-gray-100 placeholder-gray-400
                         dark:placeholder-gray-600"
                  :placeholder="detailOutlineStore.currentSelectedOutline.title"
                />
              </div>
              <div v-else class="text-lg text-gray-400 dark:text-gray-600 whitespace-nowrap">
                大纲工作台 - 请选择细纲项目
              </div>
            </div>
            
            <!-- 右侧状态和按钮 -->
            <div class="absolute right-4 flex items-center gap-2">
              <!-- 字数统计 -->
              <span 
                v-if="detailOutlineStore.isOverWordLimit"
                class="text-xs text-red-500 dark:text-red-400 whitespace-nowrap"
              >
                {{ detailOutlineStore.contentWordCount }}/6000
              </span>
              <span 
                v-else-if="detailOutlineStore.currentSelectedOutline"
                class="text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap"
              >
                {{ detailOutlineStore.contentWordCount }} 字
              </span>
              
              <!-- 保存状态 -->
              <span v-if="detailOutlineStore.autoSaveStatus" class="text-xs whitespace-nowrap"
                    :class="{
                      'text-green-500 dark:text-green-400': detailOutlineStore.autoSaveStatus === '已保存',
                      'text-yellow-500 dark:text-yellow-400': detailOutlineStore.autoSaveStatus === '保存中...',
                      'text-red-500 dark:text-red-400': detailOutlineStore.autoSaveStatus.includes('修改未保存')
                    }">
                {{ detailOutlineStore.autoSaveStatus }}
              </span>
              
              <!-- 保存按钮 -->
              <button 
                v-if="detailOutlineStore.currentSelectedOutline"
                @click="handleSave"
                class="px-2 py-1 text-xs font-medium text-gray-700 dark:text-gray-200
                       hover:bg-gray-100 dark:hover:bg-gray-800 rounded
                       disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                :disabled="detailOutlineStore.saving"
                title="保存当前细纲 (Ctrl+S)"
              >
                {{ detailOutlineStore.saving ? '保存中...' : '保存' }}
              </button>
            </div>
          </div>
        </div>
      </div>
      
      <!-- 主要内容区域：左右分栏 -->
      <div class="flex-1 flex overflow-hidden">
        <!-- 左侧大纲侧边栏 -->
        <div class="w-52 border-r border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 overflow-hidden">
          <OutlineSidebar />
        </div>
        
        <!-- 右侧Markdown编辑器 -->
        <div class="flex-1 overflow-hidden">
          <MarkdownEditor />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted, onUnmounted } from 'vue'
import { Icon } from "@iconify/vue"
import { useEditorStore } from '@/stores/editorStore'
import { useDetailOutlineStore } from '@/stores/detailOutlineStore'
import OutlineSidebar from './OutlineSidebar.vue'
import MarkdownEditor from './MarkdownEditor.vue'

const editor = useEditorStore()
const detailOutlineStore = useDetailOutlineStore()

// 可编辑标题
const editableTitle = ref('')

// 监听当前选中细纲变化，同步标题
watch(() => detailOutlineStore.currentSelectedOutline, (newOutline) => {
  if (newOutline) {
    editableTitle.value = newOutline.title
  }
}, { immediate: true })

// 标题失焦保存
const handleTitleBlur = async () => {
  if (!detailOutlineStore.currentSelectedOutline) return
  
  const newTitle = editableTitle.value.trim()
  if (!newTitle) {
    editableTitle.value = detailOutlineStore.currentSelectedOutline.title
    return
  }
  
  if (newTitle !== detailOutlineStore.currentSelectedOutline.title) {
    const data = {
      detailOutlineId: detailOutlineStore.currentSelectedOutline.detailOutlineId,
      novelId: editor.novelId,
      title: newTitle,
      outlineType: detailOutlineStore.currentSelectedOutline.outlineType,
      content: detailOutlineStore.currentEditingContent || ''
    }
    await detailOutlineStore.saveDetailOutline(data)
  }
}

// 保存功能
const handleSave = async () => {
  if (detailOutlineStore.currentSelectedOutline) {
    const data = {
      detailOutlineId: detailOutlineStore.currentSelectedOutline.detailOutlineId,
      novelId: editor.novelId,
      title: detailOutlineStore.currentSelectedOutline.title,
      outlineType: detailOutlineStore.currentSelectedOutline.outlineType,
      content: detailOutlineStore.currentEditingContent || ''
    }
    await detailOutlineStore.saveDetailOutline(data)
  }
}

// 侧边栏切换
const toggleSidebar = () => {
  // 这里可以添加侧边栏切换逻辑
  console.log('切换侧边栏')
}

// Ctrl+S 快捷键保存
const handleKeyDown = (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key === 's') {
    event.preventDefault()
    handleSave()
  }
}

onMounted(() => {
  document.addEventListener('keydown', handleKeyDown)
})

onUnmounted(() => {
  document.removeEventListener('keydown', handleKeyDown)
})

onMounted(async () => {
  
  // 检查是否已经在工作台模式，如果不是则进入（避免重复请求）
  if (editor.novelId && !detailOutlineStore.isInOutlineWorkspace) {
    await detailOutlineStore.enterOutlineWorkspace(editor.novelId)
  }
  
  // 默认选中AI记忆大纲
  setTimeout(async () => {
    if (!detailOutlineStore.currentSelectedOutline) {
      try {
        // 获取真实的AI记忆大纲内容
        const content = await detailOutlineStore.fetchOutlineContent(editor.novelId)
        
        // 创建AI记忆大纲的虚拟对象，包含真实内容
        const aiOutline = {
          detailOutlineId: 'outline',
          title: 'AI记忆大纲',
          outlineType: 'ai-memory',
          content: content || ''
        }
        detailOutlineStore.selectOutlineItem(aiOutline)
      } catch (error) {
        console.error('默认选中AI记忆大纲失败:', error)
        // 如果获取失败，仍然创建空的虚拟对象
        const aiOutline = {
          detailOutlineId: 'outline',
          title: 'AI记忆大纲',
          outlineType: 'ai-memory',
          content: ''
        }
        detailOutlineStore.selectOutlineItem(aiOutline)
      }
    }
  }, 500)
})

onUnmounted(() => {
  // 退出细纲工作台模式
  detailOutlineStore.exitOutlineWorkspace()
})
</script>

<style scoped>
.outline-workspace-container {
  /* 基础样式 */
}
</style>
