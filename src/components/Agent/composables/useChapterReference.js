import { ref, computed, watch } from 'vue'

/**
 * 章节引用功能组件
 * 处理默认章节引用和相关功能
 */
export function useChapterReference(options = {}) {
  const {
    selectedMentions,
    editor,
    editorStore
  } = options
  
  // 默认章节引用相关状态
  const defaultChapterMention = ref(null)
  const hasManuallyMentionedDefaultChapter = ref(false)
  
  // 初始化默认章节引用
  const initDefaultChapterMention = () => {
    // 获取当前章节信息
    const currentChapterId = editorStore.currentChapterId
    const novelId = editorStore.novelId
    
    if (!currentChapterId || !novelId) {
      defaultChapterMention.value = null
      return
    }
    
    // 查找当前章节
    const currentChapter = editorStore.referenceIndices.chapterIndices.find(
      ch => ch.chapterId === currentChapterId && ch.novelId === novelId
    )
    
    if (!currentChapter) {
      defaultChapterMention.value = null
      return
    }
    
    // 设置默认章节引用
    defaultChapterMention.value = {
      type: 'chapter',
      text: currentChapter.title,
      originalItem: {
        data: {
          type: 'chapter',
          chapterId: currentChapterId,
          novelId: novelId,
          title: currentChapter.title,
          indexed: currentChapter.indexed
        }
      },
      isDefault: true // 标记为默认引用
    }
  }
  
  // 移除默认章节引用
  const removeDefaultMention = () => {
    defaultChapterMention.value = null
  }
  
  // 检查是否已手动提及当前章节
  const checkManualMentionOfCurrentChapter = () => {
    if (!defaultChapterMention.value) return false
    
    return selectedMentions.value.some(mention => 
      mention.type === 'chapter' && 
      mention.originalItem?.data?.chapterId === defaultChapterMention.value.originalItem.data.chapterId
    )
  }
  
  // 更新默认章节引用标题
  const updateDefaultChapterTitle = () => {
    if (!defaultChapterMention.value || !editor) return
    
    const chapterId = defaultChapterMention.value.originalItem?.data?.chapterId
    if (!chapterId) return
    
    // 在editor.chapters中查找该章节
    const chapter = editor.chapters.find(c => String(c.chapterId) === String(chapterId))
    
    if (chapter && chapter.title !== defaultChapterMention.value.text) {
      // 更新标题
      defaultChapterMention.value.text = chapter.title
      
      // 同时更新原始项目
      if (defaultChapterMention.value.originalItem) {
        if (defaultChapterMention.value.originalItem.data) {
          defaultChapterMention.value.originalItem.data.title = chapter.title
        }
      }
    }
  }
  
  // 添加计算属性，过滤掉与默认章节相同的引用
  const filteredSelectedMentions = computed(() => {
    if (!defaultChapterMention.value) return selectedMentions.value
    
    return selectedMentions.value.filter(mention => {
      // 如果不是章节引用，直接保留
      if (mention.type !== 'chapter') return true
      
      // 如果是章节引用，但与默认章节不同，则保留
      const defaultChapterId = defaultChapterMention.value.originalItem?.data?.chapterId
      const mentionChapterId = mention.originalItem?.data?.chapterId
      
      return defaultChapterId !== mentionChapterId
    })
  })
  
  // 监听章节变化，更新默认章节引用
  watch(() => editorStore.currentChapterId, (newChapterId, oldChapterId) => {
    if (newChapterId === oldChapterId) return
    
    // 检查是否手动提及了之前的章节
    hasManuallyMentionedDefaultChapter.value = checkManualMentionOfCurrentChapter()
    
    // 如果没有手动提及，则移除旧的默认章节引用
    if (!hasManuallyMentionedDefaultChapter.value && defaultChapterMention.value) {
      defaultChapterMention.value = null
    }
    
    // 初始化新的默认章节引用
    initDefaultChapterMention()
  }, { immediate: true })
  
  // 监听章节数组变化，更新默认引用标题
  watch(() => editor.chapters, () => {
    updateDefaultChapterTitle()
  }, { deep: true })
  
  return {
    // 状态
    defaultChapterMention,
    hasManuallyMentionedDefaultChapter,
    
    // 计算属性
    filteredSelectedMentions,
    
    // 方法
    initDefaultChapterMention,
    removeDefaultMention,
    checkManualMentionOfCurrentChapter,
    updateDefaultChapterTitle
  }
}
