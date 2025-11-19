<template>
  <MonacoEditorSimple
    v-model="content"
    placeholder="全屏Monaco编辑器测试..."
    language="javascript"
    theme="auto"
  />
</template>

<script setup>
import { ref } from 'vue'
import MonacoEditorSimple from '@/components/Editor/MonacoEditorSimple.vue'

const content = ref(`console.log('全屏Monaco编辑器测试');

// 这是一个全屏编辑器测试
// 测试100%高度是否有效
// 测试无边框是否正常

function test() {
  console.log('如果你能看到这个编辑器占满整个屏幕，那么100%高度就是有效的！');
}`)
</script>

<style scoped>
.monaco-test-page {
  padding: 20px;
  max-width: 1200px;
  margin: 0 auto;
  min-height: 100vh;
  background-color: rgb(249 250 251);
}

.dark .monaco-test-page {
  background-color: rgb(17 24 39);
}

.test-section {
  background: white;
  border-radius: 8px;
  padding: 20px;
  box-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.1);
}

.dark .test-section {
  background: rgb(31 41 55);
  box-shadow: 0 1px 3px 0 rgb(255 255 255 / 0.1);
}

.editor-container {
  border-radius: 6px;
  overflow: hidden;
  background: white;
}

.dark .editor-container {
  background: rgb(17 24 39);
}

.test-controls {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.btn {
  padding: 8px 16px;
  border-radius: 6px;
  border: none;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-primary {
  background-color: rgb(59 130 246);
  color: white;
}

.btn-primary:hover {
  background-color: rgb(37 99 235);
}

.btn-secondary {
  background-color: rgb(107 114 128);
  color: white;
}

.btn-secondary:hover {
  background-color: rgb(75 85 99);
}

.btn-accent {
  background-color: rgb(16 185 129);
  color: white;
}

.btn-accent:hover {
  background-color: rgb(5 150 105);
}

.dark .btn-primary {
  background-color: rgb(37 99 235);
}

.dark .btn-primary:hover {
  background-color: rgb(29 78 216);
}

.dark .btn-secondary {
  background-color: rgb(75 85 99);
}

.dark .btn-secondary:hover {
  background-color: rgb(55 65 81);
}

.dark .btn-accent {
  background-color: rgb(5 150 105);
}

.dark .btn-accent:hover {
  background-color: rgb(4 120 87);
}
</style>
