<template>
  <div class="diff-wrapper" :style="styleObject">
    <!-- 切换按钮 -->
    <button class="toggle-btn" @click="toggleView">
      {{ sideBySide ? '内联视图' : '并排视图' }}
    </button>

    <!-- Diff 容器 -->
    <div :id="editorId" class="monaco-diff-editor flex-1"></div>
  </div>
</template>

<script setup>
import * as monaco from 'monaco-editor/esm/vs/editor/editor.api.js'
import { onMounted, onBeforeUnmount, ref, watch, computed, nextTick } from 'vue'
import 'monaco-editor/min/vs/editor/editor.main.css'

// Props: original and modified strings for diff
const props = defineProps({
  original: {
    type: String,
    default: '这是原始内容\n第二行\n第三行'
  },
  modified: {
    type: String,
    default: '这是原始内容\n第二行被修改\n新增一行\n第三行'
  },
  language: {
    type: String,
    default: 'plaintext'
  },
  height: {
    type: String,
    default: '400px'
  },
  width: {
    type: String,
    default: '100%'
  }
})

const editorId = `monaco-diff-${Math.random().toString(36).slice(2)}`
let diffEditor = null

const sideBySide = ref(false)

const updateDiffOptions = () => {
  if (!diffEditor) return
  diffEditor.updateOptions({
    renderSideBySide: sideBySide.value,
    // 强制并排视图不自动回退
    useInlineViewWhenSpaceIsLimited: false,
    renderSideBySideInlineBreakpoint: 0
  })
  diffEditor.layout() // 重新布局以应用更改
}

const toggleView = () => {
  sideBySide.value = !sideBySide.value
  updateDiffOptions()
}

// 修改 styleObject: wrapper flex column
const styleObject = computed(() => ({
  height: props.height,
  width: props.width,
  display: 'flex',
  'flex-direction': 'column'
}))

// 创建 diff 编辑器
const createEditor = () => {
  const el = document.getElementById(editorId)
  if (!el) return

  if (diffEditor) {
    diffEditor.dispose()
    diffEditor = null
  }

  diffEditor = monaco.editor.createDiffEditor(el, {
    renderSideBySide: sideBySide.value,
    useInlineViewWhenSpaceIsLimited: false,
    renderSideBySideInlineBreakpoint: 0,
    automaticLayout: true,
    originalEditable: false,
    readOnly: false,
    theme: 'vs',
    scrollBeyondLastLine: false
  })

  const originalModel = monaco.editor.createModel(props.original, props.language)
  const modifiedModel = monaco.editor.createModel(props.modified, props.language)

  diffEditor.setModel({
    original: originalModel,
    modified: modifiedModel
  })
}

onMounted(() => {
  // 先创建，然后按钮可用
  nextTick(createEditor)
})

// 当内容变化时更新模型
watch(() => props.original, (val) => {
  if (diffEditor) {
    const model = diffEditor.getModel()
    if (model?.original) model.original.setValue(val)
  }
})

watch(() => props.modified, (val) => {
  if (diffEditor) {
    const model = diffEditor.getModel()
    if (model?.modified) model.modified.setValue(val)
  }
})

onBeforeUnmount(() => {
  if (diffEditor) diffEditor.dispose()
})
</script>

<style scoped>
.diff-wrapper {
  position: relative;
}
.toggle-btn {
  position: absolute;
  top: 6px;
  right: 6px;
  z-index: 10;
  padding: 4px 8px;
  font-size: 12px;
  background: #2563eb;
  color: #fff;
  border-radius: 4px;
  border: none;
  cursor: pointer;
}
.toggle-btn:hover {
  background: #1e40af;
}
.monaco-diff-editor {
  flex: 1;
  border: 1px solid #e5e7eb;
}
</style> 