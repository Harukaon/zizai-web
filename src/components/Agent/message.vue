<template>
  <div class="w-full mb-4 last:mb-0">
    <!-- 用户消息：灰色气泡，宽度为满宽，背景色调整为更浅的灰色 -->
    <div 
      v-if="role === 'user' && !isEditing"
      class="w-full rounded-lg p-3 bg-gray-100 dark:bg-[#1D2533] text-gray-800 dark:text-gray-100 relative cursor-pointer"
      @click="handleMessageClick"
    >
      <!-- 不需要额外的可点击区域，整个div已经有点击事件 -->
      
      <!-- 引用列表 - 优化大量引用的显示 -->
      <div v-if="hasReferences" 
           class="reference-list mb-2 pb-2 border-b border-gray-200 dark:border-gray-700">
        <div class="flex items-center justify-between">
          <div class="text-xs text-gray-500 dark:text-gray-400 mb-1">引用：</div>
          
          <!-- 简单数量指示器 -->
          <div v-if="hasExcessReferences" class="text-xs text-blue-600 dark:text-blue-400">
            +{{ totalReferencesCount - (displayedChapters.length + displayedCharacters.length + displayedCharts.length + displayedPrompts.length) }} 更多
          </div>
        </div>
        
        <div class="flex flex-wrap gap-1">
          <!-- 章节引用 -->
          <template v-if="references.chapters.length > 0">
            <div v-for="(chapter, index) in displayedChapters" 
                 :key="'ch-'+index" 
                 class="reference-tag px-2 py-1 text-xs rounded-md bg-blue-100 text-blue-700 flex items-center">
              <span class="reference-icon mr-1 flex-shrink-0">
                <Icon icon="tabler:file-text" :width="14" :height="14" />
              </span>
              <span class="reference-text">{{ chapter.title }}</span>
            </div>
            
            <!-- 章节更多标记 -->
            <div v-if="hasMoreChapters" 
                 class="reference-tag px-2 py-1 text-xs rounded-md bg-blue-50 text-blue-700 flex items-center cursor-pointer"
                 @click="toggleReferenceExpand">
              <span class="reference-icon mr-1">
                <Icon icon="tabler:plus" :width="14" :height="14" />
              </span>
              <span>{{ references.chapters.length - maxDisplayCount }} 个文章</span>
            </div>
          </template>
          
          <!-- 角色引用 -->
          <template v-if="references.characters.length > 0">
            <div v-for="(character, index) in displayedCharacters" 
                 :key="'char-'+index" 
                 class="reference-tag px-2 py-1 text-xs rounded-md bg-green-100 text-green-700 flex items-center">
              <span class="reference-icon mr-1 flex-shrink-0">
                <Icon icon="tabler:user" :width="14" :height="14" />
              </span>
              <span class="reference-text">{{ character.name }}</span>
            </div>
            
            <!-- 角色更多标记 -->
            <div v-if="hasMoreCharacters" 
                 class="reference-tag px-2 py-1 text-xs rounded-md bg-green-50 text-green-700 flex items-center cursor-pointer"
                 @click="toggleReferenceExpand">
              <span class="reference-icon mr-1">
                <Icon icon="tabler:plus" :width="14" :height="14" />
              </span>
              <span>{{ references.characters.length - maxDisplayCount }} 个角色</span>
            </div>
          </template>

          <!-- 图表引用 -->
          <template v-if="references.charts && references.charts.length > 0">
            <div v-for="(chart, index) in displayedCharts" 
                 :key="'chart-'+index" 
                 class="reference-tag px-2 py-1 text-xs rounded-md bg-purple-100 text-purple-700 flex items-center">
              <span class="reference-icon mr-1 flex-shrink-0">
                <Icon icon="tabler:chart-bar" :width="14" :height="14" />
              </span>
              <span class="reference-text">{{ chart.chartTypeName }}</span>
            </div>
            
            <!-- 图表更多标记 -->
            <div v-if="hasMoreCharts" 
                 class="reference-tag px-2 py-1 text-xs rounded-md bg-purple-50 text-purple-700 flex items-center cursor-pointer"
                 @click="toggleReferenceExpand">
              <span class="reference-icon mr-1">
                <Icon icon="tabler:plus" :width="14" :height="14" />
              </span>
              <span>{{ references.charts.length - maxDisplayCount }} 个图表</span>
            </div>
          </template>

          <!-- 提示词引用 -->
          <template v-if="references.prompts && references.prompts.length > 0">
            <div v-for="(prompt, index) in displayedPrompts" 
                 :key="'prompt-'+index" 
                 class="reference-tag px-2 py-1 text-xs rounded-md bg-pink-100 text-pink-700 flex items-center">
              <span class="reference-icon mr-1 flex-shrink-0">
                <Icon icon="tabler:wand" :width="14" :height="14" />
              </span>
              <span class="reference-text">{{ prompt.title }}</span>
            </div>
            <!-- 提示词更多标记 -->
            <div v-if="hasMorePrompts" 
                 class="reference-tag px-2 py-1 text-xs rounded-md bg-pink-50 text-pink-700 flex items-center cursor-pointer"
                 @click="toggleReferenceExpand">
              <span class="reference-icon mr-1">
                <Icon icon="tabler:plus" :width="14" :height="14" />
              </span>
              <span>{{ references.prompts.length - maxDisplayCount }} 个提示词</span>
            </div>
          </template>
        </div>
      </div>
      
      <!-- 消息内容 - 普通文本显示 -->
      <div class="user-message-content relative z-10" ref="contentRef">
        <div class="whitespace-pre-wrap break-words">{{ content }}</div>

        <!-- 溢出指示器 (移到内容区域内部) -->
        <div v-if="isOverflowing" class="overflow-indicator">
          <span>...</span>
        </div>
      </div>
    </div>
    
    <!-- 编辑模式 - 显示输入框 -->
    <div v-else-if="role === 'user' && isEditing" class="w-full editing-message-container">
      <ChatInput 
        ref="editInputRef"
        :initial-message="content"
        :is-editing="true"
        :references="references"
        :use-raw-content="true"
        @send="handleEditComplete"
        @cancel-edit="agentStore.clearEditingState()"
      />
    </div>
    

    <!-- 工具消息：显示工具执行结果 -->
    <ToolMessage 
      v-else-if="role === 'tool'"
      :tool-name="toolName"
      :tool-call-id="toolCallId"
      :tool-type="getToolType(toolName)"
      :content="content"
      :status="computedToolStatus"
      :execution-time="toolExecutionTime"
      :arguments="arguments"
    >
      <!-- 使用Text组件来渲染工具消息内容 -->
      <Text 
        :content="content" 
        :is-user-message="false"
        @replace-content="handleReplaceContent"
        @append-content="handleAppendContent"
      />
    </ToolMessage>

    <!-- 助手消息：思考中等待状态（仅限特定thinking类型） -->
    <div
      v-else-if="role === 'assistant' && type === 'thinking' && content == ''"
      class="w-full text-gray-800 dark:text-gray-100"
    >
      <div class="flex items-center text-gray-500 dark:text-gray-400 text-sm">
        <!-- 正常思考状态 -->
        <span class="btn-shine">思考中</span>
      </div>
    </div>

    <!-- 深度思考中：独立的深度思考消息类型（可以被移除） -->
    <div 
      v-else-if="role === 'assistant' && type === 'deep_thinking'"
      class="w-full"
    >
      <!-- 深度思考头部 -->
      <div class="flex items-center text-gray-500 dark:text-gray-400 text-sm mb-2">
        <Icon icon="mdi:brain" width="24" height="24" class="mr-2 thinking-icon" />
        <span class="thinking-text">深度思考中</span>
      </div>
      
      <!-- 思考内容区域 -->
      <div class="thinking-content max-h-40 overflow-y-auto text-gray-400 dark:text-gray-500 text-sm leading-relaxed pl-8">
        <Text 
          :content="content" 
          :is-user-message="false" 
          @replace-content="handleReplaceContent" 
          @append-content="handleAppendContent"
        />
      </div>
    </div>

    <!-- 正常助手消息 -->
    <div
      v-else
      class="w-full text-gray-800 dark:text-gray-100"
    >
      <Text
        :content="content"
        :is-user-message="false"
        @replace-content="handleReplaceContent"
        @append-content="handleAppendContent"
      />

      <!-- 等待响应状态：显示在助手消息内容之后 -->
      <div
        v-if="role === 'assistant' && agentStore.isWaitingResponse"
        class="flex items-center text-gray-500 dark:text-gray-400 text-sm mt-2"
      >
        <span class="btn-shine">思考中</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import Text from './text.vue'
import ChatInput from './input.vue'
import ToolMessage from './toolMessage.vue'
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue'
import { useEditorStore } from '@/stores/editorStore'
import { useAgentStore } from '@/stores/agentStore'
import { message } from 'ant-design-vue'
import { Icon } from "@iconify/vue"

const editorStore = useEditorStore()
const agentStore = useAgentStore()
const editInputRef = ref(null)
const contentRef = ref(null)
const isOverflowing = ref(false)

// 使用agentStore中的独立编辑状态，避免与chatStore冲突
const isEditing = computed(() => {
  return agentStore.isMessageEditing(props.messageId)
})

const props = defineProps({
  content: String,
  role: String,
  isResponding: {
    type: Boolean,
    default: false
  },
  isLoading: { // 这个属性现在可能不再需要，但为了兼容性暂时保留
    type: Boolean,
    default: false
  },
  references: {
    type: Object,
    default: null
  },
  toolCalls: {
    type: Array,
    default: () => []
  },
  messageId: {
    type: [Number, String],
    default: null
  },
  // tool类型消息需要的属性
  toolName: {
    type: String,
    default: ''
  },
  toolCallId: {
    type: String,
    default: ''
  },
  toolType: {
    type: String,
    default: 'default' // 'default', 'search', 'generator', 'analyzer', etc.
  },
  toolStatus: {
    type: String,
    default: 'completed' // 'completed', 'failed', 'running', 'pending'
  },
  toolExecutionTime: {
    type: [Number, String],
    default: null
  },
  // 工具调用参数
  arguments: {
    type: [Object, String],
    default: null
  },
  // 新增：消息类型，用于区分普通消息和思考中消息
  type: {
    type: String,
    default: 'normal' // 'normal', 'thinking'
  }
})

// 简化事件，不需要实际进行消息更新
const emit = defineEmits(['replace-content', 'append-content', 'update-message'])

// 处理 Text 组件触发的内容替换 / 追加事件
const handleReplaceContent = (newContent) => {
  emit('replace-content', newContent)
}

const handleAppendContent = (appendContent) => {
  emit('append-content', appendContent)
}

// 点击消息卡片时触发编辑模式
const handleMessageClick = (e) => {
  // 阻止事件冒泡，避免多次触发
  e.stopPropagation()

  // 检查消息是否有ID，没有ID的消息不能编辑
  if (!props.messageId) {
    return
  }
  
  // 使用agentStore设置独立编辑状态
  agentStore.setEditingMessageIndex(props.messageId)
  
  // 聚焦输入框
  setTimeout(() => {
    editInputRef.value?.focus()
  }, 100)
}

// 点击其他地方取消编辑状态
const handleDocumentClick = (e) => {
  if (isEditing.value) {
    // 查找当前编辑框元素
    const editContainer = document.querySelector('.editing-message-container')
    const mentionsContainer = document.querySelector('.mentions-container')
    const popoverElement = document.querySelector('.mention-popover')
    
    // 如果点击的元素是这些特殊区域，不取消编辑模式
    if (editContainer && editContainer.contains(e.target) || 
        mentionsContainer && mentionsContainer.contains(e.target) ||
        popoverElement && popoverElement.contains(e.target) ||
        e.target.closest('.mention-tag') ||
        e.target.closest('.el-popover')) {
      return
    }
    
    // 如果点击在编辑框外，则取消编辑
    agentStore.clearEditingState()
    // 清空输入框消息
    agentStore.clearInputMessage()
  }
}

// 处理编辑完成
const handleEditComplete = (newContent, references) => {
  // 检查AI是否正在响应，如果是则阻止发送编辑后的消息
  if (agentStore.isResponding) {
    message.warning('正在回复中')
    return
  }
  
  // 触发消息更新事件
  emit('update-message', {
    id: props.messageId,
    content: newContent,
    references // 添加引用信息
  })
  
  // 退出编辑模式
  agentStore.clearEditingState()
  // 清空输入框消息
  agentStore.clearInputMessage()
}

// 添加和移除全局点击事件监听
onMounted(() => {
  document.addEventListener('click', handleDocumentClick)
})

onUnmounted(() => {
  document.removeEventListener('click', handleDocumentClick)
})

// 监听编辑状态变化，退出编辑时清空引用
watch(isEditing, (newValue, oldValue) => {
  // 当从编辑状态变为非编辑状态时，清空引用
  if (oldValue === true && newValue === false) {
    agentStore.clearQuote()
  }
})

// 监视props变化，检查工具调用信息
watch(() => props, (newProps) => {
 
}, { deep: true, immediate: true })

// 检查内容是否溢出
const checkOverflow = async () => {
  await nextTick()
  // 确保DOM已完全渲染
  setTimeout(() => {
    if (contentRef.value) {
      const element = contentRef.value;
      isOverflowing.value = element.scrollHeight > element.clientHeight + 5;
    }
  }, 100);
}

// 在组件挂载和内容更新时检查溢出
onMounted(checkOverflow);
watch(() => props.content, () => {
  // 内容变化时，重置状态并重新检查
  isOverflowing.value = false;
  checkOverflow();
}, { flush: 'post' });

// 引用显示控制
const maxDisplayCount = 3 // 每种类型最多显示的数量

// 计算属性：是否有引用
const hasReferences = computed(() => {
  return props.references && 
    (props.references.chapters?.length > 0 || 
     props.references.characters?.length > 0 || 
     props.references.charts?.length > 0 ||
     props.references.prompts?.length > 0)
})

// 计算属性：引用总数
const totalReferencesCount = computed(() => {
  if (!props.references) return 0
  return (props.references.chapters?.length || 0) + 
         (props.references.characters?.length || 0) + 
         (props.references.charts?.length || 0) +
         (props.references.prompts?.length || 0)
})

// 计算属性：是否有多余的引用需要折叠
const hasExcessReferences = computed(() => {
  if (!props.references) return false
  return (props.references.chapters?.length > maxDisplayCount) || 
         (props.references.characters?.length > maxDisplayCount) ||
         (props.references.charts?.length > maxDisplayCount) ||
         (props.references.prompts?.length > maxDisplayCount)
})

// 计算属性：显示的章节
const displayedChapters = computed(() => {
  if (!props.references || !props.references.chapters) return []
  return props.references.chapters.slice(0, maxDisplayCount)
})

// 计算属性：显示的角色
const displayedCharacters = computed(() => {
  if (!props.references || !props.references.characters) return []
  return props.references.characters.slice(0, maxDisplayCount)
})

// 计算属性：显示的图表
const displayedCharts = computed(() => {
  if (!props.references || !props.references.charts) return []
  return props.references.charts.slice(0, maxDisplayCount)
})

// 计算属性：是否还有更多章节
const hasMoreChapters = computed(() => {
  return props.references?.chapters?.length > maxDisplayCount
})

// 计算属性：是否还有更多角色
const hasMoreCharacters = computed(() => {
  return props.references?.characters?.length > maxDisplayCount
})

// 计算属性：是否还有更多图表
const hasMoreCharts = computed(() => {
  return props.references?.charts?.length > maxDisplayCount
})

// displayedPrompts computed
const displayedPrompts = computed(() => {
  if (!props.references || !props.references.prompts) return []
  return props.references.prompts.slice(0, maxDisplayCount)
})
// hasMorePrompts computed
const hasMorePrompts = computed(() => {
  return props.references?.prompts?.length > maxDisplayCount
})

// 切换引用展开/折叠状态
const toggleReferenceExpand = () => {
  // This function is no longer needed as expand/collapse is removed.
  // Keeping it here for now, but it will be removed in a subsequent edit.
}

// 根据工具名称判断工具类型
const getToolType = (name) => {
  if (!name) return 'default'
  
  const nameLower = name.toLowerCase()
  // 特殊工具优先匹配
  if (nameLower === 'read_chapter_full_text') {
    return 'read_chapter_full_text'
  }
  if (nameLower.startsWith('read_chapter')) {
    return 'read_chapter'
  }
  
  // 常见工具类型判断
  if (nameLower.includes('search')) return 'search'
  if (nameLower.includes('read')) return 'file'
  if (nameLower.includes('generate')) return 'generator'
  if (nameLower.includes('analyze')) return 'analyzer'
  if (nameLower.includes('web')) return 'web'
  
  return 'default'
}

// 计算最终应传递给 ToolMessage 的状态
const computedToolStatus = computed(() => {
  // 直接使用后端返回的状态，不做内容推断
  return props.toolStatus || 'completed'
})

// （移除调试日志）
</script>

<style scoped>
/* 思考中的闪光动画样式 */
.btn-shine {
  color: #9f9f9f;
  background: linear-gradient(to right, #9f9f9f 0%, #9f9f9f 40%, #fff 50%, #9f9f9f 60%, #9f9f9f 100%);
  background-position: 0;
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  animation: shine 2.5s infinite linear;
  font-weight: 400;
  width:100px;
  font-size: 14px;
  white-space: nowrap;
  font-style: italic;
  background-size: 300px 100%;
}

@keyframes shine {
  0% {
    background-position: -200px;
  }
  100% {
    background-position: 200px;
  }
}

/* 暗色模式下的思考中样式 */
.dark .btn-shine {
  background: linear-gradient(to right, #6b7280 0%, #6b7280 40%, #f3f4f6 50%, #6b7280 60%, #6b7280 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

/* 引用标签样式 */
.reference-tag {
  font-size: 0.7rem;
  display: flex;
  align-items: center;
  max-width: 150px;
  padding: 0.25rem 0.5rem;
  border-radius: 0.375rem;
  position: relative;
  z-index: 10;
}

/* 添加文本溢出样式 */
.reference-text {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* 确保图标不被压缩 */
.reference-icon {
  font-size: 0.8rem;
  flex-shrink: 0;
  margin-right: 0.25rem;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 额外标记的特殊样式 */
.reference-tag[class*="bg-blue-50"],
.reference-tag[class*="bg-green-50"],
.reference-tag[class*="bg-purple-50"] {
  transition: background-color 0.2s;
}

.reference-tag[class*="bg-blue-50"]:hover {
  background-color: #dbeafe;
}

.reference-tag[class*="bg-green-50"]:hover {
  background-color: #dcfce7;
}

.reference-tag[class*="bg-purple-50"]:hover {
  background-color: #f3e8ff;
}

.reference-tag[class*="bg-pink-50"] {
  transition: background-color 0.2s;
}
.reference-tag[class*="bg-pink-50"]:hover {
  background-color: #fce7f3;
}

.reference-list {
  font-size: 0.8rem;
  position: relative;
  z-index: 10;
}

/* 用户消息中的Markdown样式 */
.user-message-content :deep(.markdown-body) {
  background-color: transparent;
  color: inherit;
  font-size: inherit;
  line-height: inherit;
}

/* 用户消息中的引用样式 */
.user-message-content :deep(.markdown-body blockquote) {
  border-left: 3px solid #d1d5db;
  padding-left: 0.75rem;
  margin: 0.5rem 0;
  color: #6b7280;
}

.dark .user-message-content :deep(.markdown-body blockquote) {
  border-left-color: #4b5563;
  color: #9ca3af;
}

/* 确保代码块在用户消息中正确显示 */
.user-message-content :deep(.markdown-body pre) {
  background-color: rgba(0, 0, 0, 0.05);
  border-radius: 0.375rem;
  margin: 0.5rem 0;
}

.dark .user-message-content :deep(.markdown-body pre) {
  background-color: rgba(255, 255, 255, 0.05);
}

.user-message-content {
  max-height: 200px; /* 设置最大高度 */
  overflow: hidden;
  position: relative;
}

.overflow-indicator {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 24px;
  background: linear-gradient(to top, 
    rgba(243, 244, 246, 0.95) 0%, 
    rgba(243, 244, 246, 0.6) 100%
  );
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  font-size: 18px;
  color: #4b5563;
  pointer-events: none; /* 确保不影响点击事件 */
  z-index: 20;
}

.dark .overflow-indicator {
  background: linear-gradient(to top, 
    rgba(29, 37, 51, 0.95) 0%, 
    rgba(29, 37, 51, 0.6) 100%
  );
  color: #9ca3af;
}

/* 深度思考中的样式 */
.thinking-text {
  color: #9f9f9f;
  background: linear-gradient(to right, #9f9f9f 0%, #9f9f9f 40%, #a855f7 50%, #9f9f9f 60%, #9f9f9f 100%);
  background-position: 0;
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  animation: thinking-shine 3s infinite linear;
  font-weight: 500;
  font-size: 14px;
  white-space: nowrap;
  background-size: 300px 100%;
}

/* 深度思考图标的光效样式 */
.thinking-icon {
  color: #9f9f9f;
  background: linear-gradient(to right, #9f9f9f 0%, #9f9f9f 40%, #a855f7 50%, #9f9f9f 60%, #9f9f9f 100%);
  background-position: 0;
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  animation: thinking-shine 3s infinite linear;
  background-size: 300px 100%;
}

@keyframes thinking-shine {
  0% {
    background-position: -200px;
  }
  100% {
    background-position: 200px;
  }
}

/* 暗色模式下的深度思考中样式 */
.dark .thinking-text {
  background: linear-gradient(to right, #6b7280 0%, #6b7280 40%, #c084fc 50%, #6b7280 60%, #6b7280 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

/* 暗色模式下的深度思考图标样式 */
.dark .thinking-icon {
  background: linear-gradient(to right, #6b7280 0%, #6b7280 40%, #c084fc 50%, #6b7280 60%, #6b7280 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

/* 思考内容区域样式 */
.thinking-content {
  border-left: 2px solid #e5e7eb;
  padding-left: 1rem;
  margin-left: 0.75rem;
  font-style: italic;
}

.dark .thinking-content {
  border-left-color: #374151;
}

/* 思考内容中的markdown样式调整 */
.thinking-content :deep(.markdown-body) {
  background-color: transparent;
  color: inherit;
  font-size: inherit;
  line-height: inherit;
}

.thinking-content :deep(.markdown-body p) {
  margin: 0.25rem 0;
  color: inherit;
}

.thinking-content :deep(.markdown-body h1),
.thinking-content :deep(.markdown-body h2),
.thinking-content :deep(.markdown-body h3),
.thinking-content :deep(.markdown-body h4),
.thinking-content :deep(.markdown-body h5),
.thinking-content :deep(.markdown-body h6) {
  color: #6b7280;
  margin: 0.5rem 0 0.25rem 0;
  font-size: 1em;
  font-weight: 600;
}

.dark .thinking-content :deep(.markdown-body h1),
.dark .thinking-content :deep(.markdown-body h2),
.dark .thinking-content :deep(.markdown-body h3),
.dark .thinking-content :deep(.markdown-body h4),
.dark .thinking-content :deep(.markdown-body h5),
.dark .thinking-content :deep(.markdown-body h6) {
  color: #9ca3af;
}
</style>
