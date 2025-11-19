<template>
  <div class="flex flex-col  h-full">
    <!-- 消息列表区域 -->
    <div class="flex-1 pr-2 min-h-0 overflow-y-auto relative" ref="messageList" 
    :class="{'pb-[100px]': messages.length > 0}"
    >
      <!-- 加载更多按钮 - 只在有更多页可加载时显示 -->
      <div v-if="messages.length > 0 && currentPage < totalPages" 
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
        v-else
        v-for="(msg, index) in messages"
        :key="index"
        :content="msg.content"
        :role="msg.role"
        :isResponding="isResponding && index === messages.length - 1"
        :references="msg.references"
        :messageId="index"
        @update-message="handleUpdateMessage"
        @replace-content="handleReplaceContent"
        @append-content="handleAppendContent"
      />
    </div>
    
    <!-- 输入框区域 -->
    <ChatInput 
      ref="inputRef"
      :loading="loading"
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
import { ref, nextTick, onMounted, computed } from 'vue'
import { message } from 'ant-design-vue'
import { aiAPI } from '@/api/ai'
import { useChatStore } from '@/stores/chatStroe'
import { useEditorStore } from '@/stores/editorStore'
import { storeToRefs } from 'pinia'
import { watch } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const chatStore = useChatStore()
const editorStore = useEditorStore()
const { messages, loading, isResponding, currentMessage, currentPage, totalPages } = storeToRefs(chatStore)
const { currentChapterId, novelId: storeNovelId } = storeToRefs(editorStore)
const messageList = ref<HTMLElement | null>(null)
const isLoadingMore = ref(false)
const inputRef = ref(null)

// 在组件挂载时设置消息列表元素
onMounted(() => {
  chatStore.setMessageListEl(messageList.value)
})

const options = ref([
  { label: '选项1', value: '1' },
  { label: '选项2', value: '2' },
  { label: '选项3', value: '3' },
])

interface RequestData {
  groupId: number
  referenceIndices: {
    chapterIndices: Array<{
      novelId: number
      chapterId: number
    }>
    roleIndices: number[]
  }
  content: string
  inspiration?: string
  wordCount?: number
}

// 停止响应函数
const stopResponse = () => {
  chatStore.cancelCurrentRequest() // 使用 store 中的方法取消请求
  message.info('已停止AI响应')
}

const handleSend = async (content, rawMentions = null, isEditing = false) => {
  if (loading.value || isResponding.value) {
    return
  }
  
  // 重置当前消息
  chatStore.clearCurrentMessage()
  
  if(chatStore.groupId == null) {
    // 首先从editorStore获取小说ID
    const novelId = storeNovelId.value
    
    // 检查novelId是否存在
    if (!novelId) {
      message.error('小说ID不存在，请先选择一个小说')
      return
    }
    
    const tmp = await aiAPI.createGroup({ novelId })
    chatStore.groupId = tmp.data.groupId
  }
  
  // 根据是否处于编辑状态决定引用处理逻辑
  let references = {};
  if (rawMentions && typeof rawMentions === 'object') {
    references = rawMentions;
  }
  
  // 确保引用对象有正确的结构，防止后续代码出错
  references.chapters = references.chapters || [];
  references.characters = references.characters || [];
  references.charts = references.charts || [];
  references.prompts = references.prompts || [];
  references.batch = references.batch || [];

  // 展开批量引用
  if (references.batch.length > 0) {
    const editor = editorStore;
    references.batch.forEach(batchItem => {
      if (batchItem.subtype === 'chapters') {
        const allChapters = editor.referenceIndices.chapterIndices.map(c => ({
          novelId: c.novelId,
          chapterId: c.chapterId,
          title: c.title
        }));
        references.chapters.push(...allChapters);
      } else if (batchItem.subtype === 'characters') {
        const allCharacters = editor.characters.map(c => ({
          characterId: c.characterId,
          name: c.name
        }));
        references.characters.push(...allCharacters);
    }
    });

    // 批量展开后去重
    references.chapters = [...new Map(references.chapters.map(item => [item.chapterId, item])).values()];
    references.characters = [...new Map(references.characters.map(item => [item.characterId, item])).values()];
  }

  chatStore.addUserMessage(content, references);
  
  // 首先从editorStore获取小说ID，如果不存在再从路由获取
  const novelId = storeNovelId.value || Number(route.params.novelId || route.query.novelId)
  
  
  
  // 确保引用对象有正确的结构
  if (!references.chapters) references.chapters = []
  if (!references.characters) references.characters = []
  if (!references.charts) references.charts = []
  if (!references.prompts) references.prompts = []
  

  const requestData = {
    groupId: chatStore.groupId,
    novelId, // 添加小说ID字段
    currentChapterId: currentChapterId.value, // 添加当前编辑的章节ID
    referenceIndices: {
      chapterIndices: references.chapters.map(c => ({ 
        novelId: c.novelId, 
        chapterId: c.chapterId,
        title: c.title
      })),
      roleIndices: references.characters.map(r => ({ 
        characterId: r.characterId,
        name: r.name
      })),
      chartIndices: references.charts, // charts is already in the correct format
      promptIndices: references.prompts.map(p => ({
        promptId: p.promptId,
        title: p.title
      }))
    },
    content,
    // 只有当选择的模型不是 auto 时才添加 modelKey
    ...(chatStore.selectedModelKey !== 'auto' && { modelKey: chatStore.selectedModelKey }),
    // 只有当选择了 promptId 时才发送
    ...(chatStore.selectedPromptId && { promptId: chatStore.selectedPromptId }),
    // 添加快速通道标志
    useFastChannel: chatStore.useFastChannel
  }
  
  // 记录发送前是否在底部（用于AI回复时判断）
  const shouldScroll = chatStore.isNearBottom()
  
  // 发送消息时直接滚动到底部
  await chatStore.forceScrollToBottom()
  
  try {
    // 创建新的中断控制器并保存到 store 中
    const controller = new AbortController()
    chatStore.setAbortController(controller)
    
    loading.value = true
    chatStore.setResponding(true) // 设置为正在响应状态
    // 添加AI消息占位
    chatStore.addAssistantMessage('')
    
    await aiAPI.write(requestData, (content, errorInfo) => {
      // 检查是否接收到错误信息
      if (errorInfo && errorInfo.error) {
        // 处理错误情况
        console.error('SSE错误:', errorInfo.error);
        
        // 获取最后一条消息，设置错误文本
        const lastMessage = messages.value[messages.value.length - 1];
        if (lastMessage && lastMessage.role === 'assistant') {
          // 使用统一的友好错误提示
          lastMessage.content += "服务异常，请联系管理员";
          
          // 在控制台保留原始错误信息，便于调试
          console.error('原始错误:', errorInfo.error);
        }
        
        // 立即结束响应状态
        chatStore.setResponding(false);
        loading.value = false;
        
        // 确保UI立即更新
        chatStore.setCurrentMessage("");
        
        return;
      }
      
      // 更新当前消息内容，用于打字机效果显示
      chatStore.setCurrentMessage(content)
    }, controller)
  } catch (error) {
    if (error.name === 'AbortError' || error.message?.includes('abort')) {
      console.log('请求被用户中断')
    } else {
      console.error('发送消息失败:', error)
    }
  } finally {
    loading.value = false
    // 注意：这里不要设置 isResponding 为 false，因为打字机效果还在进行
  }
}

const isTyping = ref(false)
let typingSpeed = 50

// 添加打字机效果函数
const typeMessage = async () => {
  const shouldScroll = chatStore.isNearBottom()
  typingSpeed = 50
  isTyping.value = true
  chatStore.setResponding(true) // 确保打字机效果期间也保持响应状态
  
  // 获取最后一条消息
  const lastMessage = messages.value[messages.value.length - 1]
  
  // 如果没有最后一条消息或消息已被中断，不执行打字机效果
  if (!lastMessage || lastMessage.content === "中断生成") {
    isTyping.value = false
    chatStore.setResponding(false)
    return
  }
  
  let idx = lastMessage.content.length
  
  // 创建持久化的Worker
  const workerCode = `
    self.onmessage = function(e) {
      const delay = e.data;
      setTimeout(function() {
        self.postMessage(0);
      }, delay);
    }
  `;
  
  const worker = new Worker(
    window.URL.createObjectURL(
      new Blob([workerCode], { type: 'application/javascript' })
    )
  );
  
  while(idx < currentMessage.value.length) {
    // 如果已经中断或最后一条消息内容变为"中断生成"，停止打字机效果
    if (!isResponding.value || lastMessage.content === "中断生成") {
      worker.terminate();
      break;
    }
    
    const remainingChars = currentMessage.value.length - idx
    
    // 根据剩余字符数动态调整速度
    if(remainingChars < 10) {
      typingSpeed = 50
    } else if(remainingChars < 50) {
      typingSpeed = 35
    } else if(remainingChars < 100) {
      typingSpeed = 25
    } else if (remainingChars < 200) {
      typingSpeed = 20
    } else if (remainingChars < 400) {
      typingSpeed = 9
    } else if (remainingChars < 50000) {
      typingSpeed = 2
    } else {
      // 直接输出全部内容
      lastMessage.content = currentMessage.value
      idx = currentMessage.value.length
      worker.terminate();
      break;
    }
    
    // 更新当前显示内容
    lastMessage.content = currentMessage.value.slice(0, idx + 1)
    idx++
    
    // 使用Worker执行延时，并通过消息传递当前的typingSpeed
    await new Promise((resolve) => {
      worker.onmessage = function() {
        resolve();
      }
      worker.postMessage(typingSpeed);
    });
    
    if (shouldScroll) {
      chatStore.scrollToBottom()
    }
  }
  
  // 确保Worker被终止
  worker.terminate();
  
  isTyping.value = false
  chatStore.setResponding(false) // 打字机效果完成后，设置响应状态为 false
}

// 监听 currentMessage 的变化
watch(currentMessage, (newValue) => {
  if (newValue && !isTyping.value) {
    typeMessage()
  }
})

// 添加处理填充问题的方法
const handleFillQuestion = (question: string) => {
  inputRef.value?.setMessage(question)
  // 聚焦输入框
  nextTick(() => {
    inputRef.value?.focus()
  })
}

// 加载更多历史记录
const loadMoreHistory = async () => {
  if (isLoadingMore.value) return
  
  try {
    isLoadingMore.value = true
    // 获取下一页
    const nextPage = currentPage.value + 1
    await chatStore.loadMoreMessages(nextPage)
    
    // 加载成功后保持滚动位置
    nextTick(() => {
      if (messageList.value && messageList.value.firstElementChild) {
        // 确保消息加载后滚动位置保持在原位置，避免跳动
        const secondChild = messageList.value.children[1]
        if (secondChild) {
          secondChild.scrollIntoView({ block: 'start' })
        }
      }
    })
  } catch (error) {
    console.error('加载更多历史记录失败:', error)
    message.error('加载历史记录失败')
  } finally {
    isLoadingMore.value = false
  }
}

// 添加处理消息更新的方法
const handleUpdateMessage = async ({ id, content, references }) => {
  if (id === undefined || id < 0 || id >= messages.value.length) {
    console.error('无效的消息ID:', id)
    return
  }

  try {
    // 找出当前消息ID及之后所有消息
    const currentMessage = messages.value[id]
    const messagesToDelete = messages.value.slice(id)
    
    // 获取后端消息ID列表
    const messageIds = messagesToDelete
      .filter(msg => msg.messageId) // 只筛选有messageId的消息
      .map(msg => msg.messageId)
    
    if (messageIds.length > 0) {
      // 调用API删除后端消息
      await aiAPI.batchDeleteMessages({
        groupId: chatStore.groupId,
        messageIds: messageIds
      })
    }
    
    // 从前端删除这些消息(从id开始的所有消息)
    messages.value.splice(id, messages.value.length - id)
    
    // 传递原始引用数据和isEditing=true标记
    await handleSend(content, references, true)
    
  } catch (error) {
    console.error('更新消息失败:', error)
    message.error('更新消息失败')
  }
}

// 添加处理替换内容事件
const handleReplaceContent = (content) => {
  // 调用editorStore的方法替换内容
  editorStore.replaceContent(content)
  message.success('内容已替换到编辑器，记得保存')
}

// 添加处理追加内容事件
const handleAppendContent = (content) => {
  // 调用editorStore的方法追加内容
  editorStore.appendContent(content)
  message.success('内容已追加到编辑器，记得保存')
}
</script>

<style scoped>
/* Removed el-textarea overrides */
</style>
