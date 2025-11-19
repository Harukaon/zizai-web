<template>
  <div 
    :class="['monaco-editor-simple', {'diff-wrapper': isDiffMode.value}]"
    :style="containerStyle"
  >

    
    <div :id="editorId" class="monaco-editor-container"></div>

    <!-- Diff模式下的操作按钮组 -->
    <div v-if="isDiffMode" class="diff-actions">
      <div class="action-toolbar">
        <button @click="editorStore.acceptDraft" class="toolbar-btn accept-btn" title="接受修改">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="20,6 9,17 4,12"></polyline>
          </svg>
          <span>接受</span>
        </button>
        
        <div class="btn-separator"></div>
        
        <button @click="editorStore.rejectDraft" class="toolbar-btn reject-btn" title="拒绝修改">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
          <span>拒绝</span>
        </button>
        
        <div v-if="!isMobile" class="btn-separator"></div>
        
        <button 
          v-if="!isMobile" 
          @click="toggleDiffView"
          class="toolbar-btn view-btn"
          :title="diffSideBySide ? '切换到内联视图' : '切换到并排视图'"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="3" width="7" height="7"></rect>
            <rect x="14" y="3" width="7" height="7"></rect>
            <rect x="14" y="14" width="7" height="7"></rect>
            <rect x="3" y="14" width="7" height="7"></rect>
          </svg>
          <span>{{ diffSideBySide ? '内联' : '并排' }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import * as monaco from 'monaco-editor/esm/vs/editor/editor.api.js'
import 'monaco-editor/min/vs/editor/editor.main.css'  // 导入样式确保图标正确显示
import { onMounted, onBeforeUnmount, watch, computed, ref, nextTick } from 'vue'
import { useEditorStore } from '@/stores/editorStore' // 引入store

const editorStore = useEditorStore() // 使用store

// 监听store中的格式化命令
watch(() => editorStore.shouldFormatText, (shouldFormat) => {
  if (shouldFormat && editor && !props.readOnly) {
    formatText()
    // 重置状态
    editorStore.setShouldFormatText(false)
  }
})

const props = defineProps({
  modelValue: {
    type: String,
    default: '',
  },
  placeholder: {
    type: String,
    default: '这里开始你的故事',
  },
  style: {
    type: Object,
    default: () => ({}),
  },
  language: {
    type: String,
    default: 'plaintext',
  },
  theme: {
    type: String,
    default: 'auto', // 自动根据系统主题切换
  },
  readOnly: {
    type: Boolean,
    default: false,
  }
,
  scrollBeyondLastLine: {
    type: Boolean,
    default: false,
  }
,
  minimap: {
    type: Boolean,
    default: false,
  },
  mouseWheelZoom: {
    type: Boolean,
    default: false,
  },
  lineHeight: {
    type: Number,
    default: 24, // 默认行距
  },
  draftContent: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['update:modelValue'])

// 生成唯一ID
const editorId = 'monaco-editor-' + Math.random().toString(36).substr(2, 9)
let editor = null
let diffEditor = null
// -------------- Diff WordWrap Helper --------------
let originalWrapTimer = null // debounce timer
const forceOriginalWrap = () => {
  if (!diffEditor || !isDiffMode.value) return
  // 立即尝试一次
  try { diffEditor.getOriginalEditor().updateOptions({ wordWrap: 'on' }) } catch(_) {}
  // 下一帧再尝试（requestAnimationFrame）
  requestAnimationFrame(() => {
    try { diffEditor.getOriginalEditor().updateOptions({ wordWrap: 'on' }) } catch(_) {}
  })
  // 再使用 setTimeout 作为兜底
  if (originalWrapTimer) clearTimeout(originalWrapTimer)
  originalWrapTimer = setTimeout(() => {
    try { diffEditor.getOriginalEditor().updateOptions({ wordWrap: 'on' }) } catch(_) {}
  }, 30)
}
let menuKiller = null

// 判断是否为diff模式
const isDiffMode = computed(() => props.draftContent && props.draftContent.length > 0)
const diffSideBySide = ref(false)

// 检测是否移动端（宽度小于 768px 视为移动）
const isMobile = ref(window.matchMedia('(max-width: 767px)').matches)

// 监听窗口尺寸变化
const updateIsMobile = () => {
  isMobile.value = window.matchMedia('(max-width: 767px)').matches
  // 如果变为移动端，则强制改为内联视图
  if (isMobile.value && diffSideBySide.value) {
    diffSideBySide.value = false
  }
}
window.addEventListener('resize', updateIsMobile)

// 切换diff视图模式（内联/并排）
const toggleDiffView = () => {
  // 移动端不允许切换到 side by side
  if (isMobile.value) return
  diffSideBySide.value = !diffSideBySide.value
  if (diffEditor) {
    diffEditor.updateOptions({
      renderSideBySide: diffSideBySide.value,
      useInlineViewWhenSpaceIsLimited: false,
      renderSideBySideInlineBreakpoint: 0,
      wordWrap: 'on',
      diffWordWrap: 'on'
    })
    diffEditor.layout()
  }
}

// 完全清理DOM容器
const cleanupContainer = (container) => {
  if (!container) return
  
  // 移除所有子元素
  while (container.firstChild) {
    container.removeChild(container.firstChild)
  }
  
  // 清理所有可能的事件监听器
  const newContainer = container.cloneNode(false)
  container.parentNode.replaceChild(newContainer, container)
  
  return newContainer
}

// 创建或更新编辑器
const createOrUpdateEditor = async () => {
 
  let container = document.getElementById(editorId)
  if (!container) return

  // 销毁旧实例
  if (editor) { 
    try {
      editor.dispose()
    } catch (e) {
      console.warn('Editor dispose error:', e)
    }
    editor = null 
  }
  if (diffEditor) { 
    try {
      diffEditor.dispose()
    } catch (e) {
      console.warn('DiffEditor dispose error:', e)
    }
    diffEditor = null 
  }
  
  // 完全清理DOM容器
  container = cleanupContainer(container)
  
  // 多层次等待，确保Monaco内部清理完成
  await nextTick()
  await new Promise(resolve => setTimeout(resolve, 50)) // 额外等待50ms

  if (isDiffMode.value) {
    // 创建 diff 编辑器
    diffEditor = monaco.editor.createDiffEditor(container, {
      renderSideBySide: diffSideBySide.value,
      useInlineViewWhenSpaceIsLimited: false,
      renderSideBySideInlineBreakpoint: 0,
      automaticLayout: true,
      theme: monacoTheme.value,
      originalEditable: false,
      readOnly: true, // 在Diff模式下，强制为只读
      minimap: { enabled: true }, // 在Diff视图中启用缩略图显示差异
      lineHeight: props.lineHeight,
      scrollBeyondLastLine: props.scrollBeyondLastLine,
      mouseWheelZoom: props.mouseWheelZoom,
      wordWrap: 'on',
      diffWordWrap: 'on',
      renderOverviewRuler: true, // 启用滚动条位置的差异概览，显示红绿色标记
      
      // 新增：隐藏行号和边距来压缩左侧宽度
      lineNumbers: 'off', //关闭行号的显示。默认情况下，编辑器左侧会有一列数字（1, 2, 3...），这个设置会把它们完全去掉。
      glyphMargin: false, //关闭左侧的代码符号边距。默认情况下，编辑器左侧会有一列小图标（比如箭头、星号等），这个设置会把它们完全去掉。
      folding: false, //关闭代码折叠功能。默认情况下，编辑器会显示一个折叠按钮（+/-），这个设置会把它们完全去掉。
      lineDecorationsWidth: 0, //关闭行装饰的宽度。默认情况下，编辑器左侧会有一列小图标（比如箭头、星号等），这个设置会把它们完全去掉。
      // lineNumbersMinChars: 4,
      
      // 禁用差异操作相关的UI
      diffCodeLens: false,
      renderMarginRevertIcon: false
    })

    const originalModel = monaco.editor.createModel(props.modelValue || '', props.language)
    const modifiedModel = monaco.editor.createModel(props.draftContent, props.language)

    diffEditor.setModel({ original: originalModel, modified: modifiedModel })

    // 确保两个子编辑器也开启自动换行，并再次强制只读
    diffEditor.getOriginalEditor().updateOptions({ 
      wordWrap: 'on',
      // 专门隐藏左侧编辑器的滚动条
      scrollbar: { vertical: 'hidden', horizontal: 'hidden' }
    })
    diffEditor.getModifiedEditor().updateOptions({ wordWrap: 'on', readOnly: true })
    // 额外调用，防止后续布局覆盖左侧换行
    forceOriginalWrap()

    // 在只读模式下，这通常只在以编程方式更改模型值时触发
    modifiedModel.onDidChangeContent(() => {
      emit('update:modelValue', modifiedModel.getValue())
    })

  } else {
    // 常规编辑器
    editor = monaco.editor.create(container, {
      value: props.modelValue,
      language: props.language,
      theme: monacoTheme.value,
      readOnly: props.readOnly,
      automaticLayout: true,
      minimap: { enabled: props.minimap },
      fontSize: 16,
      lineHeight: props.lineHeight,
      mouseWheelZoom: props.mouseWheelZoom,
      lineNumbers: 'off',
      folding: false,
      lineDecorationsWidth: 0,
      lineNumbersMinChars: 0,
      glyphMargin: false,
      scrollBeyondLastLine: props.scrollBeyondLastLine,
      wordWrap: 'on',
      wrappingIndent: 'none', // 禁用换行缩进
      // autoIndent: 'none', // 禁用自动缩进
      // detectIndentation: true, // 禁用缩进检测
      // insertSpaces: false, // 禁用将tab转换为空格
      renderLineHighlight: 'none',
      contextmenu: false,
      overviewRulerBorder: false,
      overviewRulerLanes: 0,
      hideCursorInOverviewRuler: true,
      renderValidationDecorations: 'off',
      scrollbar: {
        vertical: 'auto',
        horizontal: 'auto',
        verticalScrollbarSize: 8,
        horizontalScrollbarSize: 8,
        useShadows: false,
        verticalHasArrows: false,
        horizontalHasArrows: false
      }
    })

    // placeholder 实现保留
    // --- Official Placeholder Implementation (Simplified) ---
    const placeholderNode = document.createElement('div')
    placeholderNode.style.whiteSpace = 'pre-wrap'
    placeholderNode.style.position = 'absolute'
    placeholderNode.style.top = '0px'
    placeholderNode.style.left = '4px' // Match editor's internal padding
    placeholderNode.style.color = '#888'
    placeholderNode.style.fontSize = '16px'
    placeholderNode.style.lineHeight = `${props.lineHeight}px`
    placeholderNode.style.cursor = 'text'
    placeholderNode.style.pointerEvents = 'auto'
    
    placeholderNode.addEventListener('click', () => {
      editor.focus()
    })

    const placeholderWidget = {
      getId: () => 'placeholder.widget',
      getDomNode: () => placeholderNode,
      allowDOMNodePositioning: true,
      getPosition: () => null
    }

    const updatePlaceholder = () => {
      const shouldShow = !editor.getValue()
      if (shouldShow) {
        placeholderNode.textContent = props.placeholder // Directly use the prop
        editor.addOverlayWidget(placeholderWidget)
      } else {
        editor.removeOverlayWidget(placeholderWidget)
      }
    }
    
    updatePlaceholder() // Initial check

    editor.onDidChangeModelContent(() => {
      emit('update:modelValue', editor.getValue())
      updatePlaceholder()
    })

    // Watch for changes in the placeholder prop itself
    watch(() => props.placeholder, updatePlaceholder)
    // --- End of Official Placeholder Implementation ---

  }
}

// 暗色模式检测
const isDarkMode = ref(false)

// 检测系统暗色模式
const updateTheme = () => {
  if (props.theme === 'auto') {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    const htmlHasDark = document.documentElement.classList.contains('dark')
    isDarkMode.value = htmlHasDark || prefersDark
  } else {
    isDarkMode.value = props.theme === 'vs-dark'
  }
}

// 计算Monaco主题
const monacoTheme = computed(() => {
  if (props.theme === 'auto') {
    return isDarkMode.value ? 'custom-dark' : 'vs'
  }
  return props.theme
})

// 计算容器样式
const containerStyle = computed(() => ({
  width: '100%',
  height: '100%',
  ...props.style
}))

onMounted(() => {
  monaco.editor.defineTheme('custom-dark', {
    base: 'vs-dark',
    inherit: true,
    rules: [],
    colors: {
      'editor.background': '#121826',
    },
  });

  updateTheme()
  
  // 初始化编辑器（根据是否diff）
  createOrUpdateEditor()

  const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
  mediaQuery.addEventListener('change', updateTheme)
  
  const observer = new MutationObserver(() => {
    updateTheme()
  })
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['class']
  })
  
  
  // ========== 全局 MutationObserver：发现菜单就立刻移除 ==========
  menuKiller = new MutationObserver((mutations) => {
    for (const m of mutations) {
      m.addedNodes.forEach((n) => {
        if (!(n instanceof HTMLElement)) return;
        // 普通情况下菜单直接挂在 body 下
        if (n.classList.contains('context-view')) {
          n.remove();
        }
        // ShadowDOM host 情况
        if (n.classList.contains('shadow-root-host')) {
          const shadow = (n).shadowRoot;
          if (shadow) {
            const menu = shadow.querySelector('.context-view');
            menu && menu.remove();
          }
        }
      });
    }
  });
  menuKiller.observe(document.body, { childList: true, subtree: true });
  // ========== 结束 ==========
})

// 监听 modelValue 更新常规编辑器
watch(() => props.modelValue, (val) => {
  if (!isDiffMode.value && editor && editor.getValue() !== val) {
    editor.setValue(val || '')
  }
})

// 监听 draftContent 变化，需要重新创建 diffEditor
watch(() => props.draftContent, () => {
  // 如果从空变为非空或反之，需要重建
  createOrUpdateEditor()
  
})

watch(() => props.language, (newLanguage) => {
  if (editor) {
    const model = editor.getModel()
    if (model) {
      monaco.editor.setModelLanguage(model, newLanguage)
    }
  }
})

watch(() => props.theme, () => {
  updateTheme()
})

watch(monacoTheme, (newTheme) => {
  if (editor) {
    monaco.editor.setTheme(newTheme)
  }
})

watch(isDarkMode, () => {
  if (editor && props.theme === 'auto') {
    monaco.editor.setTheme(monacoTheme.value)
  }
})

watch(diffSideBySide, async () => {
  if (!isDiffMode.value) return

  // 完全销毁并重新创建 diffEditor，避免内部状态残留导致左侧不换行
  if (diffEditor) {
    try { diffEditor.dispose() } catch (_) {}
    diffEditor = null
  }

  await nextTick()
  createOrUpdateEditor()
})

const getValue = () => editor?.getValue() || ''
const setValue = (value) => editor?.setValue(value || '')
const focus = () => editor?.focus()

// 文本格式化功能 - 使用store中的高级格式化逻辑
const formatText = () => {
  if (!editor) return
  
  const model = editor.getModel()
  if (!model) return
  
  // 获取当前内容
  const currentText = model.getValue()
  if (!currentText) return
  
  // 使用store中的高级格式化功能
  const formattedText = editorStore.advancedFormatText(currentText)
  
  // 如果内容没有变化，就不执行操作
  if (formattedText === currentText) {
    return
  }
  
  // 保存当前光标位置
  const position = editor.getPosition()
  
  // 执行格式化操作
  editor.executeEdits('format-text', [
    {
      range: model.getFullModelRange(),
      text: formattedText
    }
  ])
  
  // 尝试恢复光标位置
  if (position) {
    try {
      editor.setPosition(position)
    } catch (e) {
      // 如果位置无效，设置到文档末尾
      const lineCount = editor.getModel().getLineCount()
      editor.setPosition({ lineNumber: lineCount, column: 1 })
    }
  }
  
  // 触发内容变化事件
  emit('update:modelValue', editor.getValue())
}

defineExpose({
  getValue,
  setValue,
  focus,
  formatText,
  editor: () => editor
})

onBeforeUnmount(() => {
  // 完全清理编辑器实例
  if (editor) {
    try {
      editor.dispose()
    } catch (e) {
      console.warn('Editor dispose error:', e)
    }
    editor = null
  }
  if (diffEditor) {
    try {
      diffEditor.dispose()
    } catch (e) {
      console.warn('DiffEditor dispose error:', e)
    }
    diffEditor = null
  }
  
  // 清理DOM容器
  const container = document.getElementById(editorId)
  if (container) {
    cleanupContainer(container)
  }

  window.removeEventListener('resize', updateIsMobile)
  
  // 断开 MutationObserver
  if (menuKiller) {
    menuKiller.disconnect()
    menuKiller = null
  }
  
  // 清理定时器
  if (originalWrapTimer) {
    clearTimeout(originalWrapTimer)
    originalWrapTimer = null
  }
  
  if (window._monacoThemeCleanup) {
    window._monacoThemeCleanup()
    delete window._monacoThemeCleanup
  }
})
</script>

<style scoped>
.monaco-editor-simple {
  width: 100%;
  height: 100%;
  min-height: 100%;
  border: none !important;
  outline: none !important;
  box-shadow: none !important;
}

/* 移除所有边框和确保100%高度 */
:deep(.monaco-editor) {
  height: 100% !important;
  min-height: 100% !important;
  border: none !important;
  outline: none !important;
  box-shadow: none !important;
}

:deep(.monaco-editor .overflow-guard) {
  height: 100% !important;
  min-height: 100% !important;
  border: none !important;
}

:deep(.monaco-editor .monaco-scrollable-element) {
  height: 100% !important;
  min-height: 100% !important;
}

/* 移除编辑器的所有边框线 */
:deep(.monaco-editor .lines-content) {
  border: none !important;
  outline: none !important;
}

:deep(.monaco-editor .view-lines) {
  border: none !important;
  outline: none !important;
}

:deep(.monaco-editor .view-line) {
  border: none !important;
  outline: none !important;
}

/* 移除滚动条边框 */
:deep(.monaco-scrollable-element .scrollbar) {
  background: transparent !important;
  border: none !important;
  box-shadow: none !important;
}

:deep(.monaco-scrollable-element > .slider) {
  border: none !important;
}

/* 移除overview ruler的边框 */
:deep(.monaco-editor .overview-ruler) {
  border: none !important;
  display: none !important;
}

/* 移除decorations的边框 */
:deep(.monaco-editor .decorationsOverviewRuler) {
  border: none !important;
  display: none !important;
}

/* 确保输入框没有边框 */
:deep(.monaco-editor .inputarea) {
  border: none !important;
  outline: none !important;
}

.monaco-editor-container {
  width: 100%;
  height: 100%;
}

/* Diff操作按钮容器 */
.diff-actions {
  position: absolute;
  bottom: 100px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 10;
}

/* 工具栏容器 */
.action-toolbar {
  display: inline-flex;
  align-items: center;
  background: #ffffff;
  border: 1.5px solid transparent;
  border-radius: 8px;
  padding: 4px 8px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  background-image: 
    linear-gradient(#ffffff, #ffffff),
    linear-gradient(135deg, #3b82f6, #8b5cf6, #3b82f6);
  background-origin: border-box;
  background-clip: padding-box, border-box;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  
  /* 入场动画 */
  animation: toolbarAppear 0.4s cubic-bezier(0.4, 0, 0.2, 1) forwards;
  opacity: 0;
  transform: translateY(10px);
}

/* 入场动画关键帧 */
@keyframes toolbarAppear {
  to {
    opacity: 1;
    transform: translateY(0);
  }
}



/* 按钮分隔线 */
.btn-separator {
  width: 1px;
  height: 20px;
  background: #cbd5e1;
  margin: 0 6px;
}

/* 工具栏按钮基础样式 */
.toolbar-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  font-size: 13px;
  font-weight: 400;
  color: #525252;
  background: transparent;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  white-space: nowrap;
}



/* 按钮文字 */
.toolbar-btn span {
  font-size: 12px;
  letter-spacing: 0.01em;
}



/* 暗色主题 */
@media (prefers-color-scheme: dark) {
  .action-toolbar {
    background: #1f2937;
    background-image: 
      linear-gradient(#1f2937, #1f2937),
      linear-gradient(135deg, #60a5fa, #a78bfa, #60a5fa);
    background-origin: border-box;
    background-clip: padding-box, border-box;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.4);
  }
  
  .btn-separator {
    background: #6b7280;
  }
  
  .toolbar-btn {
    color: #a3a3a3;
  }
}

/* 移动端适配 */
@media (max-width: 768px) {
  .diff-actions {
    bottom: 70px;
  }
  
  .action-toolbar {
    padding: 3px 6px;
  }
  
  .btn-separator {
    height: 16px;
    margin: 0 4px;
  }
  
  .toolbar-btn {
    padding: 4px 8px;
    gap: 4px;
  }
  
  .toolbar-btn span {
    font-size: 11px;
  }
  
  .toolbar-btn svg {
    width: 16px;
    height: 16px;
  }
}



/* 新增：移除Diff视图中删除区域的斜线背景 */
/* :deep(.monaco-editor .diagonal-fill) {
  background-image: none !important;
} */
</style>