<template>
  <a-modal
    :open="visible"
    title="小说大纲"
    @cancel="$emit('close')"
    :footer="null"
    :maskClosable="true"
    :destroyOnClose="true"
    width="750px"
    class="novel-modal"
  >
    <div class="space-y-5">
      <a-alert
        v-if="!outlineContent"
        message="小说大纲由AI自动生成"
        description="持续与AI交流，它会根据您的想法自动创建章节大纲。AI会分析您的需求，设计合理的故事结构。"
        type="info"
        show-icon
        class="bg-gray-50 border-gray-200 dark:bg-gray-700/30 dark:border-gray-600/50"
      />
      
      <div v-if="outlineContent">
        <div class="flex justify-between items-center mb-3">
          <h3 class="text-lg font-medium text-gray-800 dark:text-gray-200">故事大纲</h3>
          <a-button 
            v-if="!isEditing" 
            type="primary" 
            class="bg-indigo-600 hover:bg-indigo-700 border-indigo-600"
            @click="isEditing = true"
          >
            编辑大纲
          </a-button>
          <div v-else class="flex gap-2">
            <a-button @click="cancelEdit">取消</a-button>
            <a-button type="primary" class="bg-green-600 hover:bg-green-700 border-green-600" @click="saveEdit">保存</a-button>
          </div>
        </div>
        
        <a-textarea
          v-if="isEditing"
          v-model:value="editableOutline"
          :rows="16"
          class="w-full novel-textarea font-mono text-sm"
          placeholder="编辑大纲内容..."
        />
        
        <div v-else class="outline-display">
          <div class="markdown-body" v-html="renderedOutline"></div>
        </div>
      </div>
      
      <div v-else>
        <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">故事大纲</label>
        <a-textarea
          placeholder="与AI交流后自动生成章节大纲"
          :rows="12"
          :disabled="true"
          class="w-full novel-textarea"
        />
      </div>
      
      <!-- AI辅助按钮 -->
      <div class="mt-4 p-3 border border-dashed border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-800/50">
        <div class="flex items-center justify-between">
          <span class="text-sm text-gray-700 dark:text-gray-400">提示：在对话框中告诉AI您想要的故事类型和情节</span>
          <a-button type="primary" @click="$emit('close')" class="bg-gray-700 hover:bg-gray-800 border-gray-700 hover:border-gray-800 dark:bg-gray-600 dark:hover:bg-gray-700 dark:border-gray-600 dark:hover:border-gray-700">
            返回对话
          </a-button>
        </div>
      </div>
    </div>
  </a-modal>
</template>

<script setup>
import { inject, computed, ref } from 'vue';
import MarkdownIt from 'markdown-it';
import { message } from 'ant-design-vue';

const isDark = inject('isDark', false);
const isEditing = ref(false);
const editableOutline = ref('');

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  },
  outlineContent: {
    type: String,
    default: ''
  }
});

// 监听outlineContent变化
const watchOutlineContent = () => {
  if (props.outlineContent) {
    editableOutline.value = props.outlineContent;
  }
};

// 初始化时设置编辑内容
if (props.outlineContent) {
  editableOutline.value = props.outlineContent;
}

const emit = defineEmits(['close', 'update:outlineContent']);

// 取消编辑
const cancelEdit = () => {
  editableOutline.value = props.outlineContent;
  isEditing.value = false;
};

// 保存编辑
const saveEdit = () => {
  if (!editableOutline.value.trim()) {
    message.warning('大纲内容不能为空');
    return;
  }
  
  // 验证格式是否符合要求
  const sections = editableOutline.value.split('---');
  const isValidFormat = sections.every(section => {
    const trimmedSection = section.trim();
    // 空段落不检查
    if (!trimmedSection) return true;
    
    // 检查第一行是否以"#"开头
    const firstLine = trimmedSection.split('\n')[0].trim();
    return firstLine.startsWith('#');
  });
  
  if (!isValidFormat && sections.length > 1) {
    message.warning('大纲格式不符合要求，请确保每个部分的标题以"#"开头');
    return;
  }
  
  emit('update:outlineContent', editableOutline.value);
  isEditing.value = false;
  message.success('大纲已保存');
};

// 创建markdown渲染器
const md = new MarkdownIt({
  html: true,
  linkify: true,
  typographer: true,
  breaks: true,        // Convert '\n' in paragraphs into <br>
  indent: true,        // 保留缩进
  listIndent: '  '     // 两个空格的缩进
});

// 渲染大纲内容
const renderedOutline = computed(() => {
  if (!props.outlineContent) return '';
  return md.render(props.outlineContent);
});
</script>

<style scoped>
/* 自定义暗色模式下的一些颜色 */
.dark .bg-gray-750 {
  background-color: #1f2937;
}
.dark .border-gray-650 {
  border-color: #374151;
}

/* 保留一些特定的灰色调定制样式 */
:deep(.ant-alert-info) {
  @apply bg-gray-50 border-gray-200 dark:bg-gray-700/30 dark:border-gray-600/50;
}

/* 保留一些特定的表单元素灰色调 */
:deep(.novel-textarea.ant-input-disabled) {
  @apply bg-gray-50 text-gray-500 border-gray-200 dark:bg-gray-700/50 dark:text-gray-400 dark:border-gray-600;
}

:deep(.novel-textarea.ant-input-disabled::placeholder) {
  @apply text-gray-400 dark:text-gray-500;
}

/* 保留灰色调的按钮样式 */
:deep(.ant-btn-primary) {
  @apply bg-gray-700 hover:bg-gray-800 border-gray-700 hover:border-gray-800 dark:bg-gray-600 dark:hover:bg-gray-700 dark:border-gray-600 dark:hover:border-gray-700;
}

/* 大纲展示区样式 */
.outline-display {
  max-height: 70vh;
  overflow-y: auto;
  padding: 1rem;
  background-color: #f9f9f9;
  border: 1px solid #e0e0e0;
  border-radius: 0.5rem;
}

.dark .outline-display {
  background-color: #2a2a2a;
  border-color: #444;
}

/* Markdown正文渲染样式 */
:deep(.markdown-body) {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
  font-size: 16px;
  line-height: 1.6;
}

:deep(.markdown-body h1, .markdown-body h2, .markdown-body h3, .markdown-body h4) {
  margin-top: 24px;
  margin-bottom: 16px;
  font-weight: 600;
  line-height: 1.25;
}

:deep(.markdown-body h4) {
  font-size: 16px;
}

:deep(.markdown-body p, .markdown-body ul, .markdown-body ol) {
  margin-bottom: 16px;
}

:deep(.markdown-body ul, .markdown-body ol) {
  padding-left: 2em;
}

:deep(.markdown-body ul) {
  list-style-type: disc;
}

:deep(.markdown-body ul ul) {
  list-style-type: circle;
}

:deep(.markdown-body ul ul ul) {
  list-style-type: square;
}

:deep(.markdown-body li) {
  margin-top: 0.25em;
}

:deep(.markdown-body li + li) {
  margin-top: 0.25em;
}

:deep(.markdown-body li > p) {
  margin-top: 16px;
}

:deep(.markdown-body li > ul, .markdown-body li > ol) {
  margin-top: 0;
  margin-bottom: 0;
}

/* 暗色模式下的样式调整 */
.dark :deep(.markdown-body) {
  color: #e0e0e0;
}

.dark :deep(.markdown-body h1, .dark .markdown-body h2, .dark .markdown-body h3, .dark .markdown-body h4) {
  color: #f0f0f0;
}
</style> 