<template>
  <div class="tiptap-container">
    <h1 class="mb-4 text-xl font-bold text-gray-800 dark:text-gray-200">Tiptap编辑器测试</h1>
    
    <!-- 编辑器工具栏 -->
    <div v-if="editor" class="tiptap-toolbar mb-2 flex flex-wrap gap-1 p-2 bg-gray-100 dark:bg-gray-800 rounded-t-lg">
      <button 
        @click="editor.chain().focus().toggleBold().run()"
        :class="{ 'is-active': editor.isActive('bold') }"
        class="toolbar-button"
      >
        加粗
      </button>
      <button 
        @click="editor.chain().focus().toggleItalic().run()"
        :class="{ 'is-active': editor.isActive('italic') }"
        class="toolbar-button"
      >
        斜体
      </button>
      <button 
        @click="editor.chain().focus().setParagraph().run()"
        :class="{ 'is-active': editor.isActive('paragraph') }"
        class="toolbar-button"
      >
        段落
      </button>
      <button 
        @click="editor.chain().focus().toggleHeading({ level: 2 }).run()"
        :class="{ 'is-active': editor.isActive('heading', { level: 2 }) }"
        class="toolbar-button"
      >
        标题2
      </button>
      <button 
        @click="editor.chain().focus().toggleHeading({ level: 3 }).run()"
        :class="{ 'is-active': editor.isActive('heading', { level: 3 }) }"
        class="toolbar-button"
      >
        标题3
      </button>
      <button 
        @click="editor.chain().focus().toggleBulletList().run()"
        :class="{ 'is-active': editor.isActive('bulletList') }"
        class="toolbar-button"
      >
        列表
      </button>
      <button 
        @click="editor.chain().focus().undo().run()"
        class="toolbar-button"
      >
        撤销
      </button>
      <button 
        @click="editor.chain().focus().redo().run()"
        class="toolbar-button"
      >
        重做
      </button>
    </div>
    
    <!-- 编辑器内容区域 -->
    <div class="editor-container">
      <editor-content :editor="editor" class="prose dark:prose-invert max-w-none" />
    </div>
    
    <!-- 当前内容长度显示 -->
    <div class="text-sm text-gray-500 dark:text-gray-400 mt-2">
      字数: {{ charCount }}
    </div>
    
    <!-- 显示HTML结果 -->
    <div class="mt-8">
      <h2 class="text-lg font-medium text-gray-700 dark:text-gray-300 mb-2">HTML 输出:</h2>
      <div class="bg-gray-100 dark:bg-gray-800 p-4 rounded overflow-auto max-h-60">
        <pre class="text-sm text-gray-700 dark:text-gray-300">{{ html }}</pre>
      </div>
    </div>

    <!-- 显示JSON结果 -->
    <div class="mt-4">
      <h2 class="text-lg font-medium text-gray-700 dark:text-gray-300 mb-2">JSON 输出:</h2>
      <div class="bg-gray-100 dark:bg-gray-800 p-4 rounded overflow-auto max-h-60">
        <pre class="text-sm text-gray-700 dark:text-gray-300">{{ json }}</pre>
      </div>
    </div>

    <!-- 版本对比按钮 -->
    <div class="mt-4">
      <button 
        @click="saveVersion" 
        class="mr-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded"
      >
        保存当前版本
      </button>
      <button 
        @click="showDiff = !showDiff" 
        :disabled="!previousVersion"
        class="px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {{ showDiff ? '隐藏差异' : '显示差异' }}
      </button>
    </div>
    
    <!-- 显示差异 -->
    <div v-if="showDiff && previousVersion" class="mt-4">
      <h2 class="text-lg font-medium text-gray-700 dark:text-gray-300 mb-2">版本对比:</h2>
      <div class="bg-gray-100 dark:bg-gray-800 p-4 rounded">
        <p class="text-sm text-gray-500 dark:text-gray-400 mb-2">
          差异对比功能需要安装diff库后实现。这里只展示两个版本的内容。
        </p>
        <div class="grid grid-cols-2 gap-4">
          <div>
            <h3 class="text-sm font-medium mb-1">旧版本</h3>
            <div class="bg-white dark:bg-gray-900 p-2 rounded text-sm">
              <div v-html="previousVersion"></div>
            </div>
          </div>
          <div>
            <h3 class="text-sm font-medium mb-1">当前版本</h3>
            <div class="bg-white dark:bg-gray-900 p-2 rounded text-sm">
              <div v-html="html"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import AuroraBackground from "@/components/ui/AuroraBackground.vue";
import { Motion } from "motion-v";
import { ref, computed, onBeforeUnmount } from 'vue'
import { useEditor, EditorContent } from '@tiptap/vue-3'
import StarterKit from '@tiptap/starter-kit'

// 编辑器内容和版本状态
const previousVersion = ref(null)
const showDiff = ref(false)
const charCount = ref(0)

// 创建编辑器实例
const editor = useEditor({
  content: '<p>欢迎使用Tiptap编辑器！这是一个用于小说写作的富文本编辑器示例。</p><p>可以进行各种文本格式化，还能跟踪版本变化。</p>',
  extensions: [
    StarterKit
  ],
  onUpdate: ({ editor }) => {
    // 更新HTML和JSON输出
    html.value = editor.getHTML()
    json.value = JSON.stringify(editor.getJSON(), null, 2)
    
    // 计算字符数
    const text = editor.getText()
    charCount.value = text.length
  },
  autofocus: true,
  editable: true,
})

// HTML和JSON输出
const html = ref('')
const json = ref('')

// 保存当前版本
const saveVersion = () => {
  previousVersion.value = html.value
}

// 清理编辑器实例
onBeforeUnmount(() => {
  editor.value.destroy()
})
</script>

<style>
.tiptap-container {
  max-width: 800px;
  margin: 2rem auto;
  padding: 0 1rem;
}

.editor-container {
  border: 2px solid #e2e8f0;
  border-radius: 0 0 0.5rem 0.5rem;
  min-height: 300px;
  padding: 1rem;
  background-color: white;
}

.dark .editor-container {
  border-color: #2d3748;
  background-color: #1a202c;
}

.toolbar-button {
  padding: 0.25rem 0.5rem;
  border-radius: 0.25rem;
  background-color: white;
  border: 1px solid #e2e8f0;
  font-size: 0.875rem;
  color: #4a5568;
  transition: all 0.2s;
}

.dark .toolbar-button {
  background-color: #2d3748;
  border-color: #4a5568;
  color: #e2e8f0;
}

.toolbar-button:hover {
  background-color: #edf2f7;
}

.dark .toolbar-button:hover {
  background-color: #4a5568;
}

.toolbar-button.is-active {
  background-color: #ebf8ff;
  border-color: #90cdf4;
  color: #2b6cb0;
}

.dark .toolbar-button.is-active {
  background-color: #2c5282;
  border-color: #63b3ed;
  color: #ebf8ff;
}

/* 编辑器内容样式 */
.ProseMirror {
  outline: none;
  min-height: 200px;
}

.ProseMirror p {
  margin: 1em 0;
}

.ProseMirror h2 {
  font-size: 1.5em;
  font-weight: bold;
  margin: 1em 0 0.5em;
}

.ProseMirror h3 {
  font-size: 1.25em;
  font-weight: bold;
  margin: 1em 0 0.5em;
}

.ProseMirror ul {
  list-style-type: disc;
  padding-left: 1.5em;
  margin: 1em 0;
}

.ProseMirror li {
  margin: 0.5em 0;
}
</style>