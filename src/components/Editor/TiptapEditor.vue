<template>
  <div class="tiptap-editor-container" @click="focusEditor" ref="editorContainer">
    <EditorContent :editor="editor" />
    <!-- 自定义气泡菜单，使用 Floating UI -->
    <div 
      v-if="showBubble && editor && !isSelectionEmpty" 
      ref="floatingEl"
      :style="floatingStyles"
      class="bubble-menu bg-white dark:bg-gray-800 shadow-md rounded p-1 flex items-center z-50 border border-gray-200 dark:border-gray-700"
    >
      <button 
        @click="handleQuote" 
        title="引用选中文本" 
        class="flex items-center justify-center w-8 h-8 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
      >
        <Icon icon="tabler:quote" class="w-5 h-5 text-gray-700 dark:text-gray-200" />
      </button>
    </div>
  </div>
</template>

<script setup>
import { useEditor, EditorContent } from '@tiptap/vue-3'
import { watch, onBeforeUnmount, nextTick, ref, onMounted, computed } from 'vue'
import { computePosition, flip, shift, offset, autoUpdate } from '@floating-ui/vue'
import Document from '@tiptap/extension-document'
import Paragraph from '@tiptap/extension-paragraph'
import Text from '@tiptap/extension-text'
import History from '@tiptap/extension-history'
import Placeholder from '@tiptap/extension-placeholder'
import { Extension } from '@tiptap/core'
import { useChatStore } from '@/stores/chatStroe'
import { message } from 'ant-design-vue'
import { Icon } from '@iconify/vue'

const props = defineProps({
  modelValue: {
    type: String,
    default: '',
  },
  placeholder: {
    type: String,
    default: '开始创作...',
  },
  style: {
    type: Object,
    default: () => ({}),
  }
})

const emit = defineEmits(['update:modelValue'])
const chatStore = useChatStore()
const editorContainer = ref(null)
const floatingEl = ref(null)
const showBubble = ref(false)
const floatingStyles = ref({})
const selectionRect = ref(null)
const cleanup = ref(null)

// 计算当前选区是否为空
const isSelectionEmpty = computed(() => {
  if (!editor.value) return true
  
  const { state } = editor.value
  const { from, to } = state.selection
  
  return from === to || !editor.value.state.doc.textBetween(from, to, ' ').trim()
})

// 创建一个虚拟参考元素，基于选区位置
const createReferenceElement = () => {
  if (!selectionRect.value) return null
  
  return {
    getBoundingClientRect() {
      return selectionRect.value
    }
  }
}

// 更新气泡位置
const updateBubblePosition = async () => {
  if (!selectionRect.value || !floatingEl.value) return
  
  const virtualRef = createReferenceElement()
  
  if (!virtualRef) {
  showBubble.value = false
    return
  }
  
  const { x, y } = await computePosition(virtualRef, floatingEl.value, {
    placement: 'bottom',
    middleware: [
      offset(10),
      flip({ padding: 8 }), // 添加边缘填充
      shift({ padding: 8 }) // 确保不会超出视口边缘
    ]
  })
  
  // 更新气泡位置
  floatingStyles.value = {
    position: 'absolute',
    left: `${x}px`,
    top: `${y}px`,
    zIndex: 999,
  }
}

// 简单的节流函数
const throttle = (fn, delay) => {
  let lastCall = 0
  return function(...args) {
    const now = new Date().getTime()
    if (now - lastCall < delay) return
    lastCall = now
    return fn(...args)
  }
}

// 处理大选区（如全选）的函数
const handleLargeSelection = (rect) => {
  // 判断是否是大选区：高度超过视窗70%或大于500px
  const isLargeSelection = rect.height > window.innerHeight * 0.7 || rect.height > 500
  
  if (!isLargeSelection) {
    return { isLarge: false, rect }
  }
  
  if (!editor.value || !editor.value.view || !editor.value.view.dom) {
    return { isLarge: false, rect }
  }
  
  // 获取编辑器的位置信息
  const editorEl = editor.value.view.dom
  const editorRect = editorEl.getBoundingClientRect()
  
  // 检查选区顶部或底部是否在可视区域内
  const rectTopInView = rect.top >= 0 && rect.top <= window.innerHeight
  const rectBottomInView = rect.bottom >= 0 && rect.bottom <= window.innerHeight
  
  let bubbleY
  
  if (rectTopInView) {
    // 如果选区顶部在视口内，将气泡定位在顶部附近
    bubbleY = rect.top + 20
  } else if (rectBottomInView) {
    // 如果选区底部在视口内，将气泡定位在底部上方
    bubbleY = rect.bottom - 20
  } else {
    // 否则定位在可视区域中间
    const viewportTop = Math.max(editorRect.top, 0)
    const viewportBottom = Math.min(editorRect.bottom, window.innerHeight)
    bubbleY = (viewportTop + viewportBottom) / 2
  }
  
  // 创建一个新的矩形，位于计算出的位置
  const bubbleRect = new DOMRect(
    rect.left,
    bubbleY,
    rect.width,
    20
  )
  
  return { isLarge: true, rect: bubbleRect }
}

// 监听选区变化
const handleSelectionChange = () => {
  if (!editor.value || !editor.value.view) return

  // 获取当前选区
  const { state } = editor.value
  const { empty, from, to } = state.selection
  
  // 如果没有选中文本，隐藏气泡
  if (empty) {
    showBubble.value = false
    return
  }
  
  // 检查是否有选中文本
  const selectedText = state.doc.textBetween(from, to, ' ')
  if (!selectedText.trim()) {
    showBubble.value = false
    return
}

  // 获取选区矩形
  const domSelection = window.getSelection()
  if (!domSelection || domSelection.rangeCount === 0) {
    showBubble.value = false
    return
  }

  const range = domSelection.getRangeAt(0)
  const rect = range.getBoundingClientRect()

  // 检查矩形是否有效
  if (rect.width === 0 && rect.height === 0) {
    showBubble.value = false
    return
  }
  
  // 处理可能的大选区
  const { rect: bubbleRect } = handleLargeSelection(rect)
  
  // 保存选区矩形并显示气泡
  selectionRect.value = bubbleRect
  showBubble.value = true
  
  // 更新气泡位置
  nextTick(() => {
    updateBubblePosition()
  })
}

// 处理滚动事件
const handleScroll = () => {
  if (showBubble.value) {
    // 检查选区是否仍然存在
    const domSelection = window.getSelection()
    if (!domSelection || domSelection.rangeCount === 0 || domSelection.isCollapsed) {
      showBubble.value = false
      return
    }
    
    // 获取原始选区矩形
    const range = domSelection.getRangeAt(0)
    const rect = range.getBoundingClientRect()
    
    // 处理可能的大选区
    const { rect: bubbleRect } = handleLargeSelection(rect)
    
    // 更新选区矩形
    selectionRect.value = bubbleRect
    
    // 更新气泡位置
    updateBubblePosition()
  }
}

// 引用功能
const handleQuote = (e) => {
  e.stopPropagation()
  if (!editor.value) return
  
  const { state } = editor.value
  const { from, to, empty } = state.selection
  if (empty) return

  const selectedText = state.doc.textBetween(from, to, ' ')
  if (selectedText.trim()) {
    chatStore.setQuote(selectedText.trim())
    message.success('已引用选中文本')
    
    // 重置选区并隐藏气泡
    editor.value.commands.setTextSelection(from)
    showBubble.value = false
  }
}

// 自定义键盘快捷键
const CustomKeymap = Extension.create({
  name: 'customKeymap',
  addKeyboardShortcuts() {
    return {
      'Tab': () => {
        return this.editor.commands.insertContent('　　')
      },
      'Enter': () => {
        return this.editor.chain().splitBlock().insertContent('　　').run()
      },
      'Shift-Enter': () => {
        return this.editor.commands.splitBlock()
      },
    }
  },
})

const editor = useEditor({
  content: convertTextToContent(props.modelValue),
  extensions: [
    Document,
    Paragraph,
    Text,
    History,
    Placeholder.configure({
      placeholder: props.placeholder,
    }),
    CustomKeymap,
  ],
  onUpdate: () => {
    emit('update:modelValue', editor.value.getText({ blockSeparator: '\n' }))
  },
  editorProps: {
    attributes: {
      class: 'tiptap-editor-content',
    },
  },
  onSelectionUpdate: handleSelectionChange
})

function convertTextToContent(text) {
  if (!text) return ''
  
  const paragraphs = text.split('\n')
  
  return paragraphs
    .map(p => `<p>${p}</p>`)
    .join('')
}

function focusEditor(event) {
  if (event.target.closest('button')) return
  if (editor.value && !editor.value.isFocused) {
    editor.value.commands.focus('end')
  }
}

// 设置自动更新和清理
onMounted(() => {
  // 监听滚动事件（添加节流）
  const throttledScroll = throttle(handleScroll, 100)
  window.addEventListener('scroll', throttledScroll, true)
  document.addEventListener('selectionchange', handleSelectionChange)
  
  // 保存节流后的函数引用以便卸载
  editorContainer.value._throttledScroll = throttledScroll
  
  // 设置自动更新
  nextTick(() => {
    if (floatingEl.value) {
      cleanup.value = autoUpdate(
        createReferenceElement,
        floatingEl.value,
        updateBubblePosition
      )
    }
  })
})

// 清理事件监听器和自动更新
onBeforeUnmount(() => {
  // 卸载节流后的滚动事件处理器
  if (editorContainer.value && editorContainer.value._throttledScroll) {
    window.removeEventListener('scroll', editorContainer.value._throttledScroll, true)
  }
  document.removeEventListener('selectionchange', handleSelectionChange)
  
  if (cleanup.value) {
    cleanup.value()
  }
  
  if (editor.value) {
    editor.value.destroy()
  }
})

watch(() => props.modelValue, (newValue) => {
  if (editor.value) {
    const editorText = editor.value.getText({ blockSeparator: '\n' })
    if (newValue !== editorText) {
      const htmlContent = convertTextToContent(newValue)
      editor.value.commands.setContent(htmlContent, false)
    }
  }
})

watch(() => props.style, (newStyle) => {
  if (editor.value && editor.value.view && editor.value.view.dom) {
    nextTick(() => {
      const editorDOM = editor.value.view.dom
      
      Object.keys(newStyle).forEach(key => {
        editorDOM.style[key] = newStyle[key]
      })
    })
  }
}, { deep: true, immediate: true })

</script>

<style>
.tiptap p.is-editor-empty:first-child::before {
  content: attr(data-placeholder);
  float: left;
  color: #adb5bd;
  pointer-events: none;
  height: 0;
}

.dark .tiptap p.is-editor-empty:first-child::before {
  color: #4a5568;
}

.tiptap-editor-container {
  width: 100%;
  height: 100%;
  position: relative;
  cursor: text;
}

.bubble-menu {
  position: absolute;
  pointer-events: auto;
}

.tiptap-editor-content {
  width: 100%;
  height: 100%;
  outline: none;
  resize: none;
  overflow-y: auto;
  background-color: transparent;
  color: inherit;
  cursor: text;
}

.tiptap {
  width: 100%;
  height: 100%;
}

.ProseMirror {
  height: 100%;
  width: 100%;
  outline: none;
  white-space: pre-wrap;
  word-break: break-all;
  padding: inherit;
}

.ProseMirror p {
  margin: 0;
  margin-bottom: 0.5em;
  white-space: pre-wrap;
}

.ProseMirror p:last-child {
  margin-bottom: 0;
}
</style> 