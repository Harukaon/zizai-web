import { ref, nextTick } from 'vue'

/**
 * 拖拽功能组件
 * 处理从章节列表拖拽到输入框的功能
 */
export function useDragDrop(options = {}) {
  const {
    message,
    selectedMentions,
    chatStore,
    editor,
    checkUnindexedChapter,
    getTextarea,
    getJQueryTextarea
  } = options
  
  // 拖放相关状态
  const isDragOver = ref(false)
  const dragEnterCount = ref(0) // 用于跟踪多层嵌套元素的拖入/拖出事件
  
  // 处理拖动进入事件
  const handleDragEnter = (event) => {
    event.preventDefault()
    dragEnterCount.value++
    isDragOver.value = true
  }
  
  // 处理拖动离开事件
  const handleDragLeave = (event) => {
    event.preventDefault()
    dragEnterCount.value--
    if (dragEnterCount.value <= 0) {
      isDragOver.value = false
      dragEnterCount.value = 0
    }
  }
  
  // 处理拖动悬停事件
  const handleDragOver = (event) => {
    event.preventDefault() // 必须阻止默认行为以允许放置
    event.dataTransfer.dropEffect = 'copy' // 显示为复制操作
  }
  
  // 处理放置事件
  const handleDrop = (event) => {
    event.preventDefault()
    isDragOver.value = false
    dragEnterCount.value = 0
    
    // 尝试获取章节数据
    const chapterData = event.dataTransfer.getData('application/fiction-chapter')
    
    if (chapterData) {
      try {
        const chapter = JSON.parse(chapterData)
        if (chapter && chapter.type === 'chapter') {
          // 找到相应的章节数据
          const chapterItem = editor.chapters.find(c => String(c.chapterId) === String(chapter.chapterId))
          
          if (chapterItem) {
            // 将章节添加为@提及
            addChapterMention(chapterItem)
          }
        }
      } catch (error) {
        console.error('解析拖放的章节数据失败:', error)
      }
    } else {
      // 尝试获取纯文本，作为后备
      const text = event.dataTransfer.getData('text/plain')
      if (text) {
        insertTextAtCursor(text)
      }
    }
  }
  
  // 添加章节提及
  const addChapterMention = (chapter) => {
    if (!chapter) return
    
    // 创建章节提及对象
    const mentionData = {
      id: `chapter-${chapter.chapterId}`,
      text: chapter.title,
      type: 'chapter',
      originalItem: {
        data: {
          type: 'chapter',
          chapterId: chapter.chapterId,
          novelId: editor.novelId,
          title: chapter.title,
          indexed: chapter.indexed || false
        }
      }
    }
    
    // 检查是否已经存在该提及
    const existingIndex = selectedMentions.value.findIndex(m => 
      m.type === 'chapter' && 
      m.originalItem?.data?.chapterId === chapter.chapterId
    )
    
    // 如果不存在，添加到选中提及数组
    if (existingIndex === -1) {
      selectedMentions.value.push(mentionData)
    }
    
    // 在当前输入框文本末尾添加引用
    const mentionText = `@${chapter.title} `
    const currentText = message.value || ''
    
    // 如果文本末尾不是空格，则添加一个空格
    const textToAdd = currentText.endsWith(' ') ? mentionText : ' ' + mentionText
    chatStore.setInputMessage(currentText + textToAdd)
    
    // 检查未索引章节
    checkUnindexedChapter()
  }
  
  // 在光标位置插入文本
  const insertTextAtCursor = (text) => {
    const inputEl = document.getElementById('inputMessage')
    if (!inputEl) {
      // 如果找不到输入元素，尝试使用textarea ref
      const textarea = getTextarea()
      if (!textarea) return
      
      // 获取当前选择范围或光标位置
      const startPos = textarea.selectionStart
      const endPos = textarea.selectionEnd
      
      // 插入文本
      const currentValue = message.value || ''
      chatStore.setInputMessage(currentValue.substring(0, startPos) + text + currentValue.substring(endPos))
      
      // 更新光标位置到插入文本之后
      nextTick(() => {
        textarea.selectionStart = textarea.selectionEnd = startPos + text.length
        textarea.focus()
      })
      return
    }
    
    // 使用jQuery插件的方式处理
    const $textarea = getJQueryTextarea()
    if ($textarea) {
      const pos = $textarea.caret('pos')
      chatStore.setInputMessage(
        message.value.substring(0, pos) + 
        text + 
        message.value.substring(pos)
      )
      
      nextTick(() => {
        const newCursorPos = pos + text.length
        $textarea.caret('pos', newCursorPos)
        inputEl.focus()
      })
    }
  }
  
  return {
    // 状态
    isDragOver,
    
    // 方法
    handleDragEnter,
    handleDragLeave,
    handleDragOver,
    handleDrop,
    addChapterMention,
    insertTextAtCursor
  }
}
