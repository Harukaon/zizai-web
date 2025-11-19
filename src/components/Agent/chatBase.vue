<template>
  <div class="flex flex-col h-full">
    <!-- 消息列表区域 -->
    <div class="flex-1 pr-2 min-h-0 overflow-y-auto relative" ref="messageListEl" 
         :class="{'pb-[100px]': messages.length > 0}">
      
      <!-- 加载更多按钮 - 只在有更多页可加载时显示 -->
      <div v-if="shouldShowLoadMore" 
           class="border-b border-gray-100 dark:border-gray-700 flex justify-center py-2">
        <button 
          @click="loadMoreHistory" 
          class="text-xs text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white flex items-center"
          :class="{'opacity-50 cursor-not-allowed': isLoadingMore}"
          :disabled="isLoadingMore"
        >
          <LoadingOutlined v-if="isLoadingMore" class="mr-1" :spin="true" />
          <ArrowUpOutlined v-else class="mr-1" />
          {{ isLoadingMore ? '加载中...' : '加载更多' }}
        </button>
      </div>
      
      <!-- 空状态界面 -->
      <div v-if="messages.length === 0" class="h-full flex items-center justify-center">
        <EmptyState @fill-question="handleFillQuestion" />
      </div>
      
      <!-- 消息列表 -->
      <Message
        v-for="(msg, index) in messages"
        :key="`${msg.messageId || index}-${msg.role}`"
        :content="msg.content"
        :role="msg.role"
        :isResponding="isResponding && index === messages.length - 1"
        :isLoading="msg.isLoading"
        :references="msg.references"
        :toolCalls="msg.toolCalls"
        :toolName="msg.toolName"
        :toolCallId="msg.toolCallId"
        :toolStatus="msg.status"
        :toolExecutionTime="msg.executionTime"
        :arguments="msg.arguments"
        :messageId="msg.messageId"
        :type="msg.type"
        @update-message="handleUpdateMessage"
        @replace-content="handleReplaceContent"
        @append-content="handleAppendContent"
      />
    </div>
    
    <!-- 输入框区域 -->
    <ChatInput 
      ref="inputRef"
      :loading="isLoading"
      :isResponding="isResponding"
      @send="handleSend"
      @stop="stopResponse"
    />
  </div>
</template>

<script setup lang="ts">
import Message from './message.vue'
import EmptyState from './EmptyState.vue'
import ChatInput from './input.vue'
import { LoadingOutlined, ArrowUpOutlined } from '@ant-design/icons-vue'
import { ref, onMounted, computed } from 'vue'
import { message } from 'ant-design-vue'
import { useAgentStore } from '@/stores/agentStore'
import { useEditorStore } from '@/stores/editorStore'
import { useChatStore } from '@/stores/chatStroe'
import { storeToRefs } from 'pinia'
import { watch } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const agentStore = useAgentStore()
const editorStore = useEditorStore()
const chatStore = useChatStore()

// 从 agentStore 获取状态
const { 
  messages, 
  isLoading, 
  isResponding,
  historyCurrentPage, 
  historyTotalPages 
} = storeToRefs(agentStore)

const messageListEl = ref<HTMLElement | null>(null)
const isLoadingMore = ref(false)
const inputRef = ref(null)

// 在组件挂载时设置消息列表元素
onMounted(() => {
  agentStore.setMessageListEl(messageListEl.value)
})

// 辅助函数：检查模型是否为Agent模型
const isAgentModel = (modelKey) => {
  return modelKey && modelKey.startsWith('[Agent]')
}

// 验证Agent模式下的发送条件（双重保险）
const validateAgentSend = () => {
  // 检查是否有选中的模型
  if (!chatStore.selectedModelKey || chatStore.selectedModelKey === 'auto') {
    return false
  }
  
  // 检查选中的模型是否为Agent模型
  if (!isAgentModel(chatStore.selectedModelKey)) {
    return false
  }
  
  return true
}

// 停止响应函数
const stopResponse = () => {
  agentStore.cancelCurrentRequest()
  message.info('已停止AI响应')
}

const handleSend = async (content, references = null, promptId = null) => {
  if (isLoading.value || isResponding.value) {
    return
  }
  
  // Agent模式下的发送前验证
  if (!validateAgentSend()) {
    return
  }
  
  // 使用 agentStore 的 sendMessage
  await agentStore.sendMessage(content, references, promptId)
}

// 添加处理填充问题的方法
const handleFillQuestion = (question: string) => {
  inputRef.value?.setMessage(question)
  // 聚焦输入框
  inputRef.value?.focus()
}

// 加载更多历史记录
const loadMoreHistory = async () => {
  if (isLoadingMore.value) return;
  
  try {
    isLoadingMore.value = true;
    // 调用agentStore中的方法加载更多历史消息
    await agentStore.loadMoreMessages(historyCurrentPage.value + 1);
  } catch (error) {
    console.error('加载历史记录失败:', error);
    message.error('加载历史记录失败，请重试');
  } finally {
    isLoadingMore.value = false;
  }
}

// 添加处理消息更新的方法
const handleUpdateMessage = async ({ id, content, references }) => {
  try {
    // 先显示加载状态
    isLoading.value = true;
    
    // 1. 删除该消息及其后续消息
    await agentStore.deleteMessagesFrom(id);
    
    // 2. 发送新消息 (使用当前选择的提示词)
    await agentStore.sendMessage(content, references, agentStore.selectedPromptId);
    
    // 成功提示
  } catch (error) {
    console.error('更新消息失败:', error);
    message.error('更新消息失败，请重试');
  } finally {
    isLoading.value = false;
  }
}

// 添加处理替换内容事件
const handleReplaceContent = (content) => {
  editorStore.replaceContent(content)
  message.success('内容已替换到编辑器，记得保存')
}

// 添加处理追加内容事件
const handleAppendContent = (content) => {
  editorStore.appendContent(content)
  message.success('内容已追加到编辑器，记得保存')
}

const shouldShowLoadMore = computed(() => {
  // 只有在有消息且历史记录已加载完成的情况下才判断
  return messages.value.length > 0 && 
         historyTotalPages.value > 0 && // 确保已加载历史记录
         historyCurrentPage.value < historyTotalPages.value && 
         historyTotalPages.value > 1;
});

// （移除调试日志）
</script>

<style scoped>
/* 思考中的动画样式 */
.thinking-dots::after {
  content: '';
  animation: thinkingDots 1.5s infinite;
}

@keyframes thinkingDots {
  0% { content: '.'; }
  33% { content: '..'; }
  66% { content: '...'; }
  100% { content: '.'; }
}
</style>
