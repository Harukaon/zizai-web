<template>
  <div class="h-full bg-white dark:bg-gray-900">
    <!-- 空状态提示 -->
    <div v-if="!detailOutlineStore.currentSelectedOutline" class="flex flex-col items-center justify-center h-full text-center">
      <Icon icon="tabler:file-text" class="w-16 h-16 text-gray-300 dark:text-gray-600 mb-4" />
      <h3 class="text-lg font-medium text-gray-700 dark:text-gray-300 mb-2">请选择细纲项目</h3>
      <p class="text-sm text-gray-500 dark:text-gray-400">
        在左侧侧边栏选择一个细纲项目来开始编辑
      </p>
    </div>
    
    <!-- Milkdown 原生Markdown编辑器 -->
    <div 
      v-else
      ref="editorRef"
      class="w-full h-full milkdown-editor"
    ></div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick, watch, computed } from 'vue'
import { Icon } from "@iconify/vue"
import { useDetailOutlineStore } from '@/stores/detailOutlineStore'
import { outlineAPI } from '@/api/outline'
import { message } from 'ant-design-vue'
import { Editor, rootCtx, defaultValueCtx, editorViewOptionsCtx } from '@milkdown/core'
import { commonmark } from '@milkdown/preset-commonmark'
import { history } from '@milkdown/plugin-history'
import { listener, listenerCtx } from '@milkdown/plugin-listener'

const detailOutlineStore = useDetailOutlineStore()

// 编辑器引用
const editorRef = ref(null)
let milkdownEditor = null

// 行数统计
const lineCount = computed(() => {
  const content = detailOutlineStore.currentEditingContent || ''
  return content.split('\n').length
})

// 自动保存定时器
let autoSaveTimer = null

// 初始化Milkdown编辑器
const initEditor = async () => {
  if (!editorRef.value || milkdownEditor) {
    return
  }
  
  try {
    
    milkdownEditor = await Editor
      .make()
      .config((ctx) => {
        ctx.set(rootCtx, editorRef.value)
        ctx.set(defaultValueCtx, detailOutlineStore.currentEditingContent || '请在此输入内容\n\n')
        ctx.set(editorViewOptionsCtx, {
          attributes: {
            class: 'milkdown-editor-content',
            style: 'outline: none; height: 100%; padding: 16px;'
          }
        })
      })
      .config((ctx) => {
        ctx.get(listenerCtx).markdownUpdated((ctx, markdown) => {
          handleContentChange(markdown)
        })
      })
      .use(commonmark)
      .use(history)
      .use(listener)
      .create()
      
  } catch (error) {
    console.error('Failed to initialize Milkdown editor:', error)
    message.error('编辑器初始化失败')
  }
}

// 内容变化处理
const handleContentChange = (markdown) => {
  detailOutlineStore.updateEditingContent(markdown)
  
  // 清除之前的自动保存定时器
  if (autoSaveTimer) {
    clearTimeout(autoSaveTimer)
  }
  
  // 设置新的自动保存定时器（3秒后自动保存）
  autoSaveTimer = setTimeout(async () => {
    await handleAutoSave()
  }, 3000)
}

// 销毁编辑器
const destroyEditor = async () => {
  if (milkdownEditor) {
    try {
      milkdownEditor.destroy()
      milkdownEditor = null
    } catch (error) {
      console.error('Failed to destroy editor:', error)
    }
  }
  
  // 清理DOM
  if (editorRef.value) {
    editorRef.value.innerHTML = ''
  }
  
  await nextTick()
}

// 刷新编辑器内容（响应式更新）
const refreshEditorContent = async () => {
  if (!milkdownEditor) return
  
  try {
    // 销毁并重新创建编辑器，使用最新的store内容
    await destroyEditor()
    await initEditor()
  } catch (error) {
    console.error('刷新编辑器失败:', error)
  }
}

// 监听选中的细纲项变化
watch(() => detailOutlineStore.currentSelectedOutline, async (newOutline, oldOutline) => {
 
  // 先销毁当前编辑器
  await destroyEditor()
  
  if (newOutline) {
    // 判断是否为AI记忆大纲
    if (newOutline.detailOutlineId === 'outline') {
      // AI记忆大纲已在 OutlineSidebar.vue 中获取并设置了内容，直接使用
      // 不需要再次调用API
    } else {
      // 普通细纲，需要获取详情
      await detailOutlineStore.fetchDetailOutlineDetail(newOutline.detailOutlineId)
    }
    
    await nextTick()
    await initEditor()
  }
}, { immediate: false })

// 监听编辑器刷新触发器（用于外部内容更新）
watch(() => detailOutlineStore.editorRefreshTrigger, async () => {
  await refreshEditorContent()
})

// 自动保存
const handleAutoSave = async () => {
  if (!detailOutlineStore.currentSelectedOutline || !detailOutlineStore.hasContentChanged) {
    return
  }
  
  const current = detailOutlineStore.currentSelectedOutline
  const data = {
    detailOutlineId: current.detailOutlineId,
    novelId: detailOutlineStore.currentNovelId,
    outlineType: current.outlineType,
    title: current.title,
    content: detailOutlineStore.currentEditingContent,
    sortOrder: current.sortOrder
  }
  
  await detailOutlineStore.saveDetailOutline(data)
}

// 手动保存
const handleSave = async () => {
  if (!detailOutlineStore.currentSelectedOutline) {
    message.warning('请先选择细纲项目')
    return
  }
  
  await handleAutoSave()
}

// 组件挂载
onMounted(async () => {
  await nextTick()
  if (detailOutlineStore.currentSelectedOutline) {
    await initEditor()
  }
})

// 组件卸载时清理
onUnmounted(async () => {
  if (autoSaveTimer) {
    clearTimeout(autoSaveTimer)
  }
  await destroyEditor()
})

</script>

<style scoped>
/* 自定义滚动条 */
.overflow-y-auto::-webkit-scrollbar {
  width: 4px;
}

.overflow-y-auto::-webkit-scrollbar-track {
  background: transparent;
}

.overflow-y-auto::-webkit-scrollbar-thumb {
  background: rgb(156 163 175 / 0.3);
  border-radius: 2px;
}

.overflow-y-auto::-webkit-scrollbar-thumb:hover {
  background: rgb(156 163 175 / 0.5);
}

/* Milkdown 编辑器样式 */
.milkdown-editor {
  height: 100%;
  display: flex;
  flex-direction: column;
}

:deep(.milkdown) {
  height: 100%;
  display: flex;
  flex-direction: column;
}

:deep(.milkdown-editor-content) {
  height: 100%;
  min-height: 100%;
  flex: 1;
  color: rgb(55 65 81);
  background: transparent;
  overflow-y: auto;
}

:deep(.dark .milkdown-editor-content) {
  color: rgb(209 213 219);
}

:deep(.ProseMirror) {
  height: 100%;
  min-height: 100%;
  outline: none;
  padding: 16px;
  overflow-y: auto;
}

:deep(.ProseMirror-focused) {
  outline: none;
}

/* Milkdown 内容样式 */
:deep(.milkdown-editor-content h1) {
  @apply text-2xl font-bold mb-4 mt-6 text-gray-900 dark:text-gray-100;
}

:deep(.milkdown-editor-content h2) {
  @apply text-xl font-bold mb-3 mt-5 text-gray-900 dark:text-gray-100;
}

:deep(.milkdown-editor-content h3) {
  @apply text-lg font-bold mb-2 mt-4 text-gray-900 dark:text-gray-100;
}

:deep(.milkdown-editor-content p) {
  @apply mb-3 text-gray-700 dark:text-gray-300 leading-relaxed;
}

:deep(.milkdown-editor-content ul) {
  @apply ml-4 mb-3;
}

:deep(.milkdown-editor-content ol) {
  @apply ml-4 mb-3;
}

:deep(.milkdown-editor-content li) {
  @apply mb-1 text-gray-700 dark:text-gray-300;
}

:deep(.milkdown-editor-content blockquote) {
  @apply border-l-4 border-gray-300 dark:border-gray-600 pl-4 italic text-gray-600 dark:text-gray-400 my-3;
}

:deep(.milkdown-editor-content code) {
  @apply bg-gray-100 dark:bg-gray-800 px-1 py-0.5 rounded text-sm text-gray-800 dark:text-gray-200;
}

:deep(.milkdown-editor-content pre) {
  @apply bg-gray-100 dark:bg-gray-800 p-3 rounded overflow-x-auto my-3;
}

:deep(.milkdown-editor-content pre code) {
  @apply bg-transparent p-0;
}

:deep(.milkdown-editor-content strong) {
  @apply font-bold text-gray-900 dark:text-gray-100;
}

:deep(.milkdown-editor-content em) {
  @apply italic;
}

:deep(.milkdown-editor-content hr) {
  @apply border-gray-300 dark:border-gray-600 my-6;
}
</style>
