<template>
  <div class="chapter-list-container" :class="indexStore.sidebarCompact ? 'px-2 py-2' : 'pl-3 pr-1 py-2'">
    <!-- List Header -->
    <div v-if="!indexStore.sidebarCompact" class="w-full mx-1 pl-1 mb-1 h-8 flex items-center overflow-hidden">
      <span class="text-xs font-medium text-gray-500 dark:text-gray-400 whitespace-nowrap flex-shrink-0">文章列表</span>
    </div>

    <!-- 大纲工作台按钮 - 移动端隐藏 -->
    <div v-if="!indexStore.isMobile" :class="indexStore.sidebarCompact ? 'px-2' : 'px-3'" class="mb-1">
      <div @click="handleOutlineClick"
           class="mx-1 rounded-lg hover:bg-[#F0F0EF] dark:hover:bg-gray-800
                  cursor-pointer transition-colors flex items-center h-9 overflow-hidden"
           :class="[
             indexStore.sidebarCompact ? 'px-2 justify-center' : 'px-3 gap-2',
             {
               'bg-[#F0F0EF] dark:bg-gray-800': isOutlineMode
             }
           ]"
           :title="indexStore.sidebarCompact ? '大纲工作台' : ''">
        <Icon icon="tabler:list-tree" class="w-5 h-5 text-gray-400 dark:text-gray-500 flex-shrink-0" />
        <span v-if="!indexStore.sidebarCompact" 
              class="text-sm font-medium text-gray-500 dark:text-gray-100 transition-opacity duration-300 whitespace-nowrap flex-shrink-0"
              :class="indexStore.sidebarCompact ? 'opacity-0' : 'opacity-100'">大纲工作台</span>
      </div>
    </div>

    <!-- Chapter List -->
    <div class="space-y-1 px-1">
      <div v-if="editor.chapters.length === 0" class="text-center h-10 flex items-center justify-center overflow-hidden">
        <p class="text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap flex-shrink-0">{{ indexStore.sidebarCompact ? '无' : '暂无文章' }}</p>
      </div>
      
      <div v-for="chapter in editor.chapters" 
           :key="chapter.chapterId"
           @click="handleSelectChapter(chapter)"
           draggable="true"
           @dragstart="handleDragStart($event, chapter)"
           class="chapter-item mx-1 rounded-lg hover:bg-[#F0F0EF] dark:hover:bg-gray-800 cursor-pointer transition-colors group relative overflow-hidden"
           :class="[
             {
               'bg-[#F0F0EF] dark:bg-gray-800': chapter.chapterId === editor.currentChapterId && !isOutlineMode,
               'cursor-wait pointer-events-none': editor.isSwitchingChapter
             },
             indexStore.sidebarCompact ? 'px-2 flex justify-center h-9' : 'px-3 py-1.5 min-h-[40px]'
           ]"
           :ref="el => { if (chapter.chapterId === editor.currentChapterId) activeChapterRef = el }"
           :title="indexStore.sidebarCompact ? chapter.title : ''">
        
        <!-- 紧凑模式：只显示图标和状态指示器 -->
        <div v-if="indexStore.sidebarCompact" class="relative flex items-center justify-center">
          <!-- Index Status Indicator -->
          <a-tooltip
            :title="editor.getChapterIndexTooltip(chapter.chapterId)" 
            placement="top"
          >
            <div class="absolute -top-2 -left-2 w-1.5 h-1.5 rounded-full z-10"
                 :class="editor.getChapterIndexStatusClass(chapter.chapterId)"></div>
          </a-tooltip>
          
          <!-- Local Storage Indicator -->
          <a-tooltip
            v-if="hasLocalContent(chapter)"
            title="此文章有本地保存的内容，将优先使用" 
            placement="top"
          >
            <div class="absolute -bottom-2 -left-2 w-1.5 h-1.5 rounded-full bg-amber-500 z-10"></div>
          </a-tooltip>
          
          <Icon v-if="editor.isSwitchingChapter && editor.switchingToChapterId === chapter.chapterId"
                icon="eos-icons:loading" class="w-4 h-4 text-blue-500" />
          <Icon v-else-if="editor.isDraftPending && editor.isDraftPending(chapter.chapterId)"
                icon="tabler:file-diff" class="w-4 h-4 text-amber-600" />
          <Icon v-else 
                icon="tabler:file-text" class="w-4 h-4" 
                :class="chapter.chapterId === editor.currentChapterId ? 'text-gray-900 dark:text-gray-100' : 'text-gray-400 dark:text-gray-500'" />
        </div>
        
        <!-- 正常模式：显示完整信息 -->
        <div v-else>
          <!-- Index Status Indicator -->
          <a-tooltip
            :title="editor.getChapterIndexTooltip(chapter.chapterId)" 
            placement="top"
          >
            <div class="absolute top-1.5 left-1.5 w-1.5 h-1.5 rounded-full z-10"
                 :class="editor.getChapterIndexStatusClass(chapter.chapterId)"></div>
          </a-tooltip>
          
          <!-- Local Storage Indicator -->
          <a-tooltip
            v-if="hasLocalContent(chapter)"
            title="此文章有本地保存的内容，将优先使用" 
            placement="top"
          >
            <div class="absolute top-4 left-1.5 w-1.5 h-1.5 rounded-full bg-amber-500 z-10"></div>
          </a-tooltip>

          <!-- Delete Button - 绝对定位，默认隐藏，悬浮时显示 -->
          <div class="delete-button absolute -bottom-1 right-1 transition-all duration-200 z-20">
            <button @click.stop="handleDeleteChapter(chapter)"
                    class="p-1 text-gray-400 hover:text-red-500 rounded hover:bg-gray-100 dark:hover:bg-gray-600">
              <Icon icon="tabler:trash" class="w-3 h-3 flex-shrink-0" />
            </button>
          </div>

          <div class="flex items-center"> 
            <div class="flex items-center gap-2 flex-1 min-w-0">
              <div class="flex-shrink-0">
                <Icon v-if="editor.isSwitchingChapter && editor.switchingToChapterId === chapter.chapterId"
                      icon="eos-icons:loading" class="w-4 h-4 text-blue-500" />
                <Icon v-else-if="editor.isDraftPending && editor.isDraftPending(chapter.chapterId)"
                      icon="tabler:file-diff" class="w-4 h-4 text-amber-600" />
                <Icon v-else 
                      icon="tabler:file-text" class="w-4 h-4 text-gray-400 dark:text-gray-500" />
              </div>
              <div class="flex-1 min-w-0">
                <h3 class="text-xs font-medium text-gray-500 dark:text-gray-400 truncate"
                    :class="{'text-gray-900 dark:text-gray-100': chapter.chapterId === editor.currentChapterId}">
                  {{ chapter.title }}
                </h3>
              </div>
            </div>
            <!-- Word Count - 绝对定位 -->
            <span class="absolute bottom-1 left-2 text-[9px] opacity-60" 
                  :class="chapter.chapterId === editor.currentChapterId ? 
                         'text-gray-600 dark:text-gray-300' : 
                         'text-gray-400 dark:text-gray-500'">
              {{ getChapterWordCount(chapter) }}字
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch, nextTick } from 'vue'
import { Icon } from '@iconify/vue'
import { useEditorStore } from '@/stores/editorStore'
import { useDetailOutlineStore } from '@/stores/detailOutlineStore'
import { useIndexStore } from '@/stores/index'
import { Modal, message } from 'ant-design-vue'
import { Tooltip as ATooltip } from 'ant-design-vue'

const editor = useEditorStore()
const detailOutlineStore = useDetailOutlineStore()
const indexStore = useIndexStore()
const activeChapterRef = ref(null)
const isOutlineMode = ref(false)

// 获取章节字数
const getChapterWordCount = (chapter) => {
  if (!chapter) return 0
  
  // 始终使用章节对象的最新wordCount值
  return chapter.wordCount || 0
}

// 检查章节是否有本地存储内容
const hasLocalContent = (chapter) => {
  if (!chapter || !chapter.chapterId) return false
  return editor.hasLocalContent(editor.novelId, chapter.chapterId)
}

// 处理选择章节
const handleSelectChapter = async (chapter) => {
  // 在大纲模式下，允许点击当前章节切换回去
  if (editor.isSwitchingChapter || (chapter.chapterId === editor.currentChapterId && !isOutlineMode.value)) return

  try {
    // 切换回章节模式
    isOutlineMode.value = false
    // 同时关闭大纲工作台模式
    detailOutlineStore.exitOutlineWorkspace()
    
    // 更新当前章节的字数到章节对象
    if (editor.currentChapterId && editor.content) {
      const index = editor.chapters.findIndex(c => c.chapterId === editor.currentChapterId)
      if (index !== -1) {
        editor.chapters[index].wordCount = editor.content.length
      }
    }
    
    // 切换章节
    await editor.selectChapter(chapter, editor.novelId)
  } catch (error) {
    message.error('切换文章失败')
  }
}

// 处理大纲工作台点击
const handleOutlineClick = () => {
  isOutlineMode.value = true
  // 通过细纲store进入大纲工作台模式
  detailOutlineStore.enterOutlineWorkspace(editor.novelId)
}

// 处理删除章节
const handleDeleteChapter = async (chapter) => {
  Modal.confirm({
    title: '删除文章',
    content: `确定要删除 "${chapter.title}" 吗？`,
    okText: '删除',
    cancelText: '取消',
    okButtonProps: { danger: true },
    async onOk() {
       try {
          await editor.deleteChapter(chapter)
          // message.success('删除成功')
        } catch (deleteError) {
          console.error('删除操作失败:', deleteError)
          message.error('删除失败')
        }
    },
    onCancel() {
      console.log('取消删除');
    },
  });
}

// 检查元素是否在视口中（更精确的检测）
const isElementInViewport = (element, container) => {
  if (!element || !container) return false

  const elementRect = element.getBoundingClientRect()
  const containerRect = container.getBoundingClientRect()

  // 计算元素在容器中的可见比例
  const visibleTop = Math.max(elementRect.top, containerRect.top)
  const visibleBottom = Math.min(elementRect.bottom, containerRect.bottom)
  const visibleHeight = Math.max(0, visibleBottom - visibleTop)

  // 如果元素高度的50%以上在视口中，认为它是可见的
  const elementHeight = elementRect.height
  const visibilityRatio = visibleHeight / elementHeight

  return visibilityRatio >= 0.5
}

// 滚动到当前选中的章节（智能滚动：仅在不在视口时滚动）
const scrollToActiveChapter = async (forceScroll = false) => {
  await nextTick()
  if (activeChapterRef.value) {
    // 找到父容器中的滚动区域
    const scrollContainer = document.querySelector('.sidebar-component .overflow-y-auto')
    if (!scrollContainer) return

    const chapterElement = activeChapterRef.value

    // 如果不是强制滚动，检查当前章节是否已经在视口中
    if (!forceScroll && isElementInViewport(chapterElement, scrollContainer)) {
      // 如果已经在视口中，不进行滚动
      return
    }

    // 只有不在视口中时才滚动，或者强制滚动时
    const containerTop = scrollContainer.getBoundingClientRect().top
    const chapterTop = chapterElement.getBoundingClientRect().top

    // 使用平滑滚动到章节位置
    const targetScrollTop = scrollContainer.scrollTop + (chapterTop - containerTop - 80)

    scrollContainer.scrollTo({
      top: targetScrollTop,
      behavior: 'smooth'
    })

  }
}

// 处理拖拽开始事件
const handleDragStart = (event, chapter) => {
  // 设置拖拽数据
  event.dataTransfer.effectAllowed = 'copy'
  
  // 设置拖拽数据格式
  // 添加一个自定义格式用于标识这是一个章节拖拽
  event.dataTransfer.setData('application/fiction-chapter', JSON.stringify({
    type: 'chapter',
    chapterId: chapter.chapterId,
    title: chapter.title,
    novelId: editor.novelId
  }))
  
  // 同时设置文本格式，作为后备
  event.dataTransfer.setData('text/plain', `@${chapter.title}`)
  
  // 添加隐藏图像，改善拖拽体验
  const dragImage = document.createElement('div')
  dragImage.innerHTML = `
    <div style="padding: 5px 10px; background: #9CA3AF; color: white; border-radius: 4px; font-size: 12px; display: inline-block;">
      <span>章节: ${chapter.title}</span>
    </div>
  `
  document.body.appendChild(dragImage)
  event.dataTransfer.setDragImage(dragImage, 0, 0)
  
  // 延迟移除拖拽图像元素
  setTimeout(() => {
    document.body.removeChild(dragImage)
  }, 100)
}

// 监听当前章节ID变化
watch(() => editor.currentChapterId, () => {
  // 使用智能滚动到对应位置（不强制）
  scrollToActiveChapter(false)
})

// 监听章节列表变化，获取索引状态
watch(() => editor.chapters, (newChapters) => {
  if (newChapters && newChapters.length > 0) {
    // 章节列表变化后，使用智能滚动（不强制）
    scrollToActiveChapter(false)
  }
}, { deep: true })

// 监听当前小说ID变化
watch(() => editor.novelId, (newNovelId) => {
  if (newNovelId) {
    editor.fetchAllChaptersIndexStatus()
  }
})

// 监听内容变化，实时更新当前章节的显示字数
watch(() => editor.content, (newContent) => {
  if (editor.currentChapterId && newContent !== undefined) {
    const index = editor.chapters.findIndex(c => c.chapterId === editor.currentChapterId)
    if (index !== -1) {
      editor.chapters[index].wordCount = newContent.length
    }
  }
})

// 监听章节保存，更新章节对象的字数（可以保留但不是必须的，因为我们已经实时更新了）
watch(() => editor.autoSaveStatus, (status) => {
  if (status === '已保存' && editor.currentChapterId && editor.content) {
    const index = editor.chapters.findIndex(c => c.chapterId === editor.currentChapterId)
    if (index !== -1) {
      editor.chapters[index].wordCount = editor.content.length
    }
  }
})

// 组件挂载时获取索引状态并滚动到当前选中章节
onMounted(() => {
  if (editor.novelId && editor.chapters.length > 0) {
    editor.fetchAllChaptersIndexStatus()
    // 初次加载时强制滚动到当前章节
    scrollToActiveChapter(true)
  }
})
</script>

<style scoped>
/* Remove any Collapse specific styles */

/* Ensure button line height is correct */
button {
  line-height: 1;
}

/* Tooltip indicator positioning */
.absolute.top-1\.5.left-1\.5 {
  top: 6px;
  left: 6px;
}

/* 确保垃圾桶图标默认隐藏 */
.chapter-item .delete-button {
  display: none;
}

.chapter-item:hover .delete-button {
  display: block;
}

</style> 