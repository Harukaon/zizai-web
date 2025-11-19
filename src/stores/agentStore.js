import { defineStore } from 'pinia'
import { ref, computed, watch, nextTick } from 'vue'
import { toolsAPI } from '@/api/tools' // 引入新的API
import { useEditorStore } from '@/stores/editorStore'
import { useChatStore } from '@/stores/chatStroe' // 引入 chatStore 来获取模型选择
// import { useAuthStore } from '@/stores/authStore' // 暂时不需要

export const useAgentStore = defineStore('agent', () => {
  // --- 核心状态 (对齐 v2 文档) ---
  const messages = ref([]) // 存储 Message 对象的数组
  const conversationId = ref(null) // 当前对话ID
  const conversationList = ref([]) // 对话列表（兼容原有逻辑）
  const groupId = ref(null) // 当前组ID（兼容原有逻辑）

  const toolMessageMap = new Map() // tool_id -> tool message
  const isTyping = ref(false)
  // --- 历史记录相关状态 ---
  const historyList = ref([]) // Tools 对话组列表
  const isLoadingHistory = ref(false) // 是否正在加载历史记录
  const historyCurrentPage = ref(1) // 历史记录当前页
  const historyTotalPages = ref(0) // 历史记录总页数
  const tempix = ref(0)
  // --- UI & 交互状态 ---
  const isLoading = ref(false) // 是否正在等待后端响应
  const isResponding = ref(false) // AI是否正在流式输出
  const isWaitingResponse = ref(false) // 是否在等待后端响应（2秒超时检测）
  
  // --- 错误状态管理 ---
  const hasError = ref(false) // 是否有错误
  const maxRoundsReached = ref(false) // 是否达到最大轮次限制

  const agentMessageListEl = ref(null) // Agent聊天列表的DOM元素引用，用于滚动 (独立于chatStore)
  const abortController = ref(null) // 用于中断请求
  
  // 等待响应的定时器
  let waitingResponseTimer = null
  // 移除了 currentMessage，直接操作 messages.value
  
  // 事件队列和处理相关
  let queue = ref([])
  let isProcessing = false;
  const currentMessage = ref('');
  
  // --- 模型和配置相关 ---
  const selectedPromptId = ref(null) // 选中的提示词ID
  const useFastChannel = ref(false) // 是否使用快速通道
  
  // 使用 chatStore 的模型配置
  const chatStore = useChatStore()
  const selectedModelKey = computed(() => chatStore.selectedModelKey)
  const availableModels = computed(() => chatStore.availableModels)
  
  // 当前选中的模型对象
  const selectedModel = computed(() => {
    if (selectedModelKey.value === 'auto') return null
    return availableModels.value.find(m => m.modelKey === selectedModelKey.value) || null
  })
  
  // --- 分页相关 ---
  const currentPage = ref(1) // 当前页
  const totalPages = ref(0) // 总页数
  
  // --- 对话长度相关 ---
  const MAX_CONVERSATION_LENGTH = 120000 // 最大对话长度
  
  // 计算当前对话总字数
  const totalConversationLength = computed(() => {
    return messages.value.reduce((total, message) => {
      const messageLength = message.content?.length || 0
      return total + messageLength
    }, 0)
  })
  
  // 判断对话是否超出长度限制
  const isConversationTooLong = computed(() => {
    return totalConversationLength.value > MAX_CONVERSATION_LENGTH
  })

  // --- 编辑状态管理 (独立于chatStore) ---
  const editingMessageIndex = ref(-1) // 当前正在编辑的消息索引
  const inputMessage = ref('') // 输入框消息状态
  const selectedQuote = ref(null) // 选中的引用

  // --- 编辑状态相关方法 ---
  // 设置当前正在编辑的消息索引
  const setEditingMessageIndex = (index) => {
    editingMessageIndex.value = index
  }

  // 检查消息是否处于编辑状态
  const isMessageEditing = (index) => {
    return editingMessageIndex.value === index
  }

  // 清除编辑状态
  const clearEditingState = () => {
    editingMessageIndex.value = -1
  }

  // 设置输入框消息
  const setInputMessage = (text) => {
    inputMessage.value = text
  }

  // 获取输入框消息
  const getInputMessage = () => inputMessage.value

  // 清空输入框消息
  const clearInputMessage = () => {
    inputMessage.value = ''
  }

  // 设置引用
  const setQuote = (quote) => {
    selectedQuote.value = quote
  }

  // 清空引用
  const clearQuote = () => {
    selectedQuote.value = null
  }
  
  // --- 错误状态管理方法 ---
  // 设置错误状态
  const setError = () => {
    hasError.value = true
  }
  
  // 清除错误状态
  const clearError = () => {
    hasError.value = false
  }

  // 设置最大轮次状态
  const setMaxRoundsReached = () => {
    maxRoundsReached.value = true
  }

  // 清除最大轮次状态
  const clearMaxRoundsReached = () => {
    maxRoundsReached.value = false
  }

  // 继续对话（发送"继续"消息）
  const continueConversation = () => {
    clearMaxRoundsReached()
    // 发送"继续"消息 (使用当前选择的提示词)
    sendMessage('继续', null, selectedPromptId.value)
  }

  // --- 消息管理方法 ---
  // 添加用户消息
  const addUserMessage = (content, references = null) => {
    const userMessage = {
      conversationId: conversationId.value,
      role: 'user',
      content: content,
      references: references,
      createTime: new Date().toISOString()
    }
    messages.value.push(userMessage)
  }

  // 添加助手消息
  const addAssistantMessage = (content = '') => {
    const assistantMessage = {
      messageId: Date.now() + 1,
      conversationId: conversationId.value,
      role: 'assistant',
      content: content,
      createTime: new Date().toISOString()
    }
    messages.value.push(assistantMessage)
  }

  // 移除了 setCurrentMessage 和 clearCurrentMessage

  // 设置响应状态
  const setResponding = (responding) => {
    isResponding.value = responding
  }

  // 设置中断控制器
  const setAbortController = (controller) => {
    abortController.value = controller
  }

  // 启动等待响应计时器
  const startWaitingResponseTimer = () => {
    clearWaitingResponseTimer() // 清除之前的定时器
    waitingResponseTimer = setTimeout(() => {
      if (isLoading.value && !isResponding.value) {
        isWaitingResponse.value = true
      }
    }, 1000) // 1秒后显示等待状态
  }

  // 清除等待响应计时器
  const clearWaitingResponseTimer = () => {
    if (waitingResponseTimer) {
      clearTimeout(waitingResponseTimer)
      waitingResponseTimer = null
    }
    isWaitingResponse.value = false
  }

  // 重置等待响应计时器（收到消息时调用）
  const resetWaitingResponseTimer = () => {
    clearWaitingResponseTimer()
    if (isLoading.value) {
      startWaitingResponseTimer()
    }
  }

  // 检查是否接近底部
  const isNearBottom = () => {
    if (!agentMessageListEl.value) return true
    const { scrollTop, scrollHeight, clientHeight } = agentMessageListEl.value
    return scrollHeight - scrollTop - clientHeight < 100
  }

  /**
   * 处理WebSocket工具消息，包括消息ID更新和章节操作通知
   * @param {Object} message 完整的WebSocket消息对象
   * @returns {boolean} 是否成功处理
   */
  const updateToolMessage = (message) => {
    // 验证消息格式
    if (!message || !message.params) {
      console.warn('工具消息缺少必要参数:', message);
      return false;
    }
    
    const { action, messageId, conversationId } = message.params;
    
    // 处理特定的工具操作
    if (action) {
      return handleToolAction(action, message.params);
    }
    
    // 处理消息ID更新（向后兼容）
    if (messageId) {
      return handleMessageIdUpdate(messageId, conversationId);
    }
    
    console.warn('工具消息类型未知:', message);
    return false;
  }

  /**
   * 处理工具操作通知
   * @param {string} action 操作类型
   * @param {Object} params 参数
   * @returns {boolean} 是否成功处理
   */
  const handleToolAction = (action, params) => {
    try {
      switch (action) {
        case 'chapter_title_updated':
          return handleChapterTitleUpdated(params);
        default:
          console.warn('未知的工具操作:', action);
          return false;
      }
    } catch (error) {
      console.error('处理工具操作时出错:', error);
      return false;
    }
  }

  /**
   * 处理章节标题更新通知
   * @param {Object} params 参数
   * @returns {boolean} 是否成功处理
   */
  const handleChapterTitleUpdated = (params) => {
    const { chapterId, oldTitle, newTitle, novelId } = params;
    
    
    
    // 导入editorStore来更新章节列表
    try {
      const editorStore = useEditorStore();
      
      // 更新章节列表中的标题
      const chapters = editorStore.chapters;
      const chapterIndex = chapters.findIndex(c => c.chapterId === chapterId);
      
      if (chapterIndex !== -1) {
        chapters[chapterIndex].title = newTitle;
        
        
        // 如果是当前编辑的章节，也更新currentChapter
        if (editorStore.currentChapterId === chapterId && editorStore.currentChapter) {
          editorStore.currentChapter.title = newTitle;
          
        }
        
        return true;
      } else {
        console.warn('未找到对应的章节:', chapterId);
        return false;
      }
    } catch (error) {
      console.error('更新章节标题时出错:', error);
      return false;
    }
  }

  /**
   * 处理消息ID更新
   * @param {string} messageId 消息ID
   * @param {string} conversationId 对话ID
   * @returns {boolean} 是否成功更新
   */
  const handleMessageIdUpdate = (messageId, conversationId) => {
    // 固定处理user类型消息
    const role = 'user';
    
    // 查找匹配的消息并更新ID
    for (let i = messages.value.length - 1; i >= 0; i--) {
      const msg = messages.value[i];
      
      // 只匹配user类型且未设置ID的消息
      if (msg.role === role && !msg.messageId) {
        
        msg.messageId = messageId;
        return true;
      }
    }
    
    console.warn('未找到匹配的用户消息:', messageId);
    return false;
  }

  // --- 历史记录相关方法 ---
  /**
   * 中断当前AI的回复
   */
  const cancelCurrentRequest = () => {
    
    if (abortController.value) {
      abortController.value.abort();
      abortController.value = null;
    }
    // 重置状态，确保UI正确显示
    isLoading.value = false;
    isResponding.value = false;
    clearWaitingResponseTimer(); // 清除等待响应定时器
    
    // 停止队列处理并清空队列
    isProcessing = false;
    queue.value = []; // 立即清空事件队列
    currentMessage.value = ''; // 清空打字机缓存变量
    
  };


  // 初始化方法
  const init = async () => {
    // 清空当前状态
    conversationId.value = null
    messages.value = []
    // clearCurrentMessage() // 移除
    cancelCurrentRequest()
    
    // 重新获取聊天组列表
    await fetchHistoryList()
    
    // 如果有历史记录，选中最新的一个
    if (historyList.value.length > 0) {
      const latestGroup = historyList.value[0] // API返回的列表默认就是按时间倒序的
      await switchConversation(latestGroup.groupId || latestGroup.conversationId)
    }
  }

  // 不再自动初始化，改为按需初始化
  // 首次使用时会通过 watch 或手动调用 init()

// 监听conversationId变化，自动加载历史记录
// watch(conversationId, async (newId, oldId) => {
//   if(historyList.value.length == 0) return;
//   if (newId && newId !== oldId) {
//     // 加载对应对话的历史消息
//     if (messages.value.length === 0) { // 只在消息列表为空时加载
//       await switchConversation(newId)
//       
//       // 会错误导致重复加载 请不要使用该方法
//     }
//   }
// })

  /**
   * 获取对话组历史列表
   * @param {number} [pageNum=1] 页码
   * @param {number} [pageSize=10] 每页数量
   * @param {number} [novelId] 小说ID，可选参数
   */
  const fetchHistoryList = async (pageNum = 1, pageSize = 10, novelId = currentNovelId.value) => {
    try {
      isLoadingHistory.value = true
      const response = await toolsAPI.getHistoryList({ pageNum, pageSize, novelId })
      
      if (response.code === 200 && response.data) {
        historyList.value = response.data.records || []
        historyCurrentPage.value = response.data.current || 1
        historyTotalPages.value = response.data.pages || 1
      }
    } catch (error) {
      console.error('获取历史记录失败:', error)
    } finally {
      isLoadingHistory.value = false
    }
  }

  /**
   * 切换到指定对话组
   * @param {number} groupId 对话组ID
   */
  const switchConversation = async (groupId) => {
    try {
      // 如果ID相同且已有消息，则不重复加载
      if (conversationId.value === groupId && messages.value.length > 0) {
        return;
      }
      
      // 清空当前消息
      messages.value = []
      conversationId.value = groupId
      isLoading.value = true
      
      // 加载该对话组的历史消息
      const response = await toolsAPI.getHistoryDetail({
        groupId: groupId,
        pageNum: 1,
        pageSize: 50 // 加载最近50条消息
      })
      
      if (response.code === 200 && response.data && response.data.records) {
        // 按照后端返回的原始顺序处理每条消息，不合并
        const rawMessages = response.data.records.sort((a, b) => a.sequenceNumber - b.sequenceNumber)
        const historyMessages = []
        
        // 先建立工具调用映射表，从 assistant 消息中提取 arguments
        const toolCallArgsMap = new Map(); // toolCallId -> arguments
        
        rawMessages.forEach((record) => {
          if (record.messageType === 'assistant' && record.toolCalls) {
            record.toolCalls.forEach(toolCall => {
              if (toolCall.id && toolCall.arguments) {
                try {
                  // 尝试解析 arguments
                  const parsedArgs = typeof toolCall.arguments === 'string' 
                    ? JSON.parse(toolCall.arguments) 
                    : toolCall.arguments;
                  toolCallArgsMap.set(toolCall.id, parsedArgs);
          
                } catch (e) {
                  console.warn('解析历史工具参数失败:', toolCall.arguments);
                  toolCallArgsMap.set(toolCall.id, toolCall.arguments);
                }
              }
            });
          }
        });

        // 按顺序处理每条消息，每种类型都独立显示
        rawMessages.forEach((record) => {
          if (record.messageType === 'user') {
            // 用户消息
            historyMessages.push({
              messageId: record.messageId,
              conversationId: groupId,
              role: 'user',
              content: record.content,
              createTime: record.createTime
            })
          } else if (record.messageType === 'assistant') {
            // 助手消息（可能包含工具调用信息，但工具调用本身不在这里渲染）
            historyMessages.push({
              messageId: record.messageId,
              conversationId: groupId,
              role: 'assistant',
              content: record.content || '',
              toolCalls: record.toolCalls || [], // 保留工具调用信息用于调试
              createTime: record.createTime
            })
          } else if (record.messageType === 'tool') {
            // 工具消息，作为独立消息显示，从映射表中获取参数
            const toolMessage = {
              messageId: record.messageId,
              conversationId: groupId,
              role: 'tool',
              content: record.content || '',
              toolName: record.toolName || 'unknown_tool',
              toolCallId: record.toolCallId,
              status: 'completed', // 历史记录中的工具都是已完成的
              createTime: record.createTime
            };
            
            // 从映射表中获取对应的 arguments
            if (record.toolCallId && toolCallArgsMap.has(record.toolCallId)) {
              toolMessage.arguments = toolCallArgsMap.get(record.toolCallId);
              
            }
            
            historyMessages.push(toolMessage);
          }
        })
        
        // 设置消息列表
        messages.value = historyMessages
        
        // 更新分页信息
        currentPage.value = response.data.current || 1
        historyCurrentPage.value = response.data.current || 1
        historyTotalPages.value = response.data.pages || 1
        
        // 滚动到底部显示最新消息
        nextTick(() => {
          scrollToBottom()
        })
      }
    } catch (error) {
      console.error('切换对话组失败:', error)
    } finally {
      isLoading.value = false
    }
  }

  /**
   * 创建新对话组
   */
  const createNewConversation = async () => {
    // 清空当前状态，开始新对话
    messages.value = []
    conversationId.value = null
    groupId.value = null
    
    // 新对话将在第一次发送消息时自动创建
    
  }

  /**
   * 加载更多历史消息
   * @param {number} page 页码
   * @param {number} size 每页条数
   * @returns {Promise<void>} 
   */
  const loadMoreMessages = async (page = currentPage.value + 1, size = 10) => {
    if (!conversationId.value) return;
    
    try {
      isLoadingHistory.value = true;
      
      // 获取历史消息
      const response = await toolsAPI.getHistoryDetail({
        groupId: conversationId.value,
        pageNum: page,
        pageSize: size
      });
      
      if (response.code === 200 && response.data && response.data.records) {
        // 按照后端返回的原始顺序处理每条消息
        const rawMessages = response.data.records.sort((a, b) => a.sequenceNumber - b.sequenceNumber);
        const historyMessages = [];
        
        // 先建立工具调用映射表，从 assistant 消息中提取 arguments
        const toolCallArgsMap = new Map(); // toolCallId -> arguments
        
        rawMessages.forEach((record) => {
          if (record.messageType === 'assistant' && record.toolCalls) {
            record.toolCalls.forEach(toolCall => {
              if (toolCall.id && toolCall.arguments) {
                try {
                  // 尝试解析 arguments
                  const parsedArgs = typeof toolCall.arguments === 'string' 
                    ? JSON.parse(toolCall.arguments) 
                    : toolCall.arguments;
                  toolCallArgsMap.set(toolCall.id, parsedArgs);
          
                } catch (e) {
                  console.warn('解析历史工具参数失败(loadMore):', toolCall.arguments);
                  toolCallArgsMap.set(toolCall.id, toolCall.arguments);
                }
              }
            });
          }
        });

        // 处理消息
        rawMessages.forEach((record) => {
          if (record.messageType === 'user') {
            // 用户消息
            historyMessages.push({
              messageId: record.messageId,
              conversationId: conversationId.value,
              role: 'user',
              content: record.content,
              createTime: record.createTime
            });
          } else if (record.messageType === 'assistant') {
            // 助手消息
            historyMessages.push({
              messageId: record.messageId,
              conversationId: conversationId.value,
              role: 'assistant',
              content: record.content || '',
              toolCalls: record.toolCalls || [],
              createTime: record.createTime
            });
          } else if (record.messageType === 'tool') {
            // 工具消息，从映射表中获取参数
            const toolMessage = {
              messageId: record.messageId,
              conversationId: conversationId.value,
              role: 'tool',
              content: record.content || '',
              toolName: record.toolName || 'unknown_tool',
              toolCallId: record.toolCallId,
              status: 'completed', // 历史记录中的工具都是已完成的
              createTime: record.createTime
            };
            
            // 从映射表中获取对应的 arguments
            if (record.toolCallId && toolCallArgsMap.has(record.toolCallId)) {
              toolMessage.arguments = toolCallArgsMap.get(record.toolCallId);
              
            }
            
            historyMessages.push(toolMessage);
          }
        });
        
        // 更新页面信息
        currentPage.value = page;
        historyCurrentPage.value = page;
        historyTotalPages.value = response.data.pages || 1;
        
        // 在列表前面添加历史消息（向上加载）
        messages.value = [...historyMessages, ...messages.value];
        
        return response.data;
      }
    } catch (error) {
      console.error('加载更多历史消息失败:', error);
    } finally {
      isLoadingHistory.value = false;
    }
  }

  // 创建并切换到新组（兼容旧接口）
  const createAndSwitchGroup = async () => {
    await createNewConversation()
  }

  // 设置快速通道
  const setUseFastChannel = (value) => {
    useFastChannel.value = value
  }

  // 设置选中的提示词ID
  const setSelectedPromptId = (id) => {
    selectedPromptId.value = id
  }

  // --- 编辑器/上下文相关 ---
  const editorStore = useEditorStore()
  const currentNovelId = computed(() => editorStore.novelId)
  const currentChapterId = computed(() => editorStore.currentChapter?.chapterId)

  // 清空历史记录和消息的方法
  const clearHistoryAndMessages = () => {
    // 清空历史记录
    historyList.value = []
    historyCurrentPage.value = 1
    historyTotalPages.value = 0
    
    // 清空当前消息
    messages.value = []
    
    // 重置对话相关状态
    conversationId.value = null
    isLoading.value = false
    isResponding.value = false
    isTyping.value = false
    
    // 清空编辑状态
    clearEditingState()
    clearInputMessage()
    clearQuote()
    
    
  }

  // 监听小说ID变化，自动重新初始化
  // 让 watch 立即执行一次回调（即使第一次 newId === oldId 也会触发）
  watch(
    currentNovelId,
    (newId, oldId) => {
      init();
    },
    { immediate: true }
  )

  // --- Actions ---

  const removeThinkingMessage = () => {
    const lastMessage = messages.value[messages.value.length - 1];
    if (lastMessage && lastMessage.type === 'thinking' && lastMessage.content == "") {
      messages.value.pop();
    }
  }

  // 移除深度思考消息的函数
  const removeDeepThinkingMessage = () => {
    const lastMessage = messages.value[messages.value.length - 1];
    if (lastMessage && lastMessage.type === 'deep_thinking') {
      messages.value.pop();
    }
  }

// 这是一个辅助函数，用来等待 isTyping 变为 false
function waitForTypingToEnd() {
  return new Promise(resolve => {
    // 设置一个定时器，每隔一小段时间（比如50毫秒）就检查一次
    const intervalId = setInterval(() => {
      if (!isTyping.value) {
        // 条件满足了！
        clearInterval(intervalId); // 清除定时器，停止检查
        resolve(); // 让 Promise 完成，这样 await 就会结束
      }
    }, 50); // 检查的频率
  });
}

  const processQueue = async () => {
    if (isProcessing) {
      return; 
    }
    isProcessing = true;
    
    while (queue.value.length > 0) {
      const event = queue.value.shift();

      switch (event.type) {
        case 'content':
          // 收到内容事件时，重置等待响应计时器
          resetWaitingResponseTimer();
          // 出现content事件时，移除深度思考消息
          
          if(messages.value.length > 0  && messages.value[messages.value.length - 1].type === 'deep_thinking') {
            removeDeepThinkingMessage();
            messages.value.push({
              messageId: Date.now(),
              conversationId: conversationId.value,
              role: 'assistant',
              content: '',
              createTime: new Date().toISOString()
            });
        }
          currentMessage.value += event.data.replace(/\\n/g, '\n');
          break;

        case 'thinking':
          // 收到思考事件时，重置等待响应计时器
          resetWaitingResponseTimer();
          removeThinkingMessage();

          // 处理深度思考事件 - 使用独立的消息类型
          const lastDeepThinkingMsg = messages.value[messages.value.length - 1];
          if (lastDeepThinkingMsg && lastDeepThinkingMsg.role === 'assistant' && lastDeepThinkingMsg.type === 'deep_thinking') {
            // 更新现有的深度思考消息
            lastDeepThinkingMsg.content += event.data.replace(/\\n/g, '\n');
          } else {
            // 创建新的深度思考消息
            messages.value.push({
              messageId: `deep_thinking_${Date.now()}`,
              conversationId: conversationId.value,
              role: 'assistant',
              content: event.data.replace(/\\n/g, '\n'),
              type: 'deep_thinking', // 使用新的消息类型
              createTime: new Date().toISOString()
            });
          }
          break;

        case 'conversation_id':
          // 收到对话ID事件时，重置等待响应计时器
          resetWaitingResponseTimer();
          if (event.data.newConversationId && !conversationId.value) {
            conversationId.value = event.data.newConversationId;
          }
          break;

        case 'tool_call_start':
          // 收到工具调用开始事件时，重置等待响应计时器
          resetWaitingResponseTimer();
          await waitForTypingToEnd();
          removeThinkingMessage();
          removeDeepThinkingMessage(); // 出现工具调用时，也移除深度思考消息
          const toolId = event.data.tool_id || event.data.toolCallId;
          const toolMsg = {
            messageId: `tool_${Date.now()}`,
            conversationId: conversationId.value,
            role: 'tool',
            content: '',
            toolName: event.data.tool_name || 'unknown_tool',
            toolCallId: toolId,
            status: 'executing',
            createTime: new Date().toISOString()
          };
          messages.value.push(toolMsg);
          if (toolId) toolMessageMap.set(toolId, toolMsg);
          break;

        case 'tool_executing':
          // 收到工具执行事件时，重置等待响应计时器
          resetWaitingResponseTimer();
          const executingToolId = event.data.tool_id || event.data.toolCallId;
          if (executingToolId) {
            // 通过数组中的响应式对象进行更新，确保触发UI更新
            const msgIndex = messages.value.findIndex(msg => msg.toolCallId === executingToolId);
            if (msgIndex !== -1) {
              messages.value[msgIndex].status = 'executing';
              // 保存工具参数，供前端展示
              if (event.data.arguments) {
                messages.value[msgIndex].arguments = event.data.arguments;
              }
            }
          }
          break;

        case 'tool_executed':
          // 收到工具执行完成事件时，重置等待响应计时器
          resetWaitingResponseTimer();
          await waitForTypingToEnd();
          const executedToolId = event.data.tool_id || event.data.toolCallId;
          if (executedToolId) {
            // 通过数组中的响应式对象进行更新，确保触发UI更新
            const msgIndex = messages.value.findIndex(msg => msg.toolCallId === executedToolId);
            if (msgIndex !== -1) {
              const msgToUpdate = messages.value[msgIndex];
              msgToUpdate.status = event.data.success === false ? 'failed' : 'completed';
              msgToUpdate.content = event.data.result || event.data.output || '';

              // 保存工具参数和执行时间
              if (event.data.arguments) {
                msgToUpdate.arguments = event.data.arguments;
              }
              if (event.data.execution_time_ms) {
                msgToUpdate.executionTime = event.data.execution_time_ms;
              }

              // 统一处理所有章节相关工具的刷新逻辑
              const chapterRelatedTools = [
                'create_chapter',           // 创建章节
                'update_chapter_title',     // 修改章节标题
                'replace_chapter_content',  // 替换章节内容
                'apply_chapter_patch',      // 应用章节补丁
                'apply_fuzzy_patch'         // 应用模糊补丁
              ];
              
              if (chapterRelatedTools.includes(msgToUpdate.toolName) && event.data.success !== false) {
                // 1. 刷新章节列表
                if (currentNovelId.value) {
                  editorStore.fetchChapters(currentNovelId.value).then(() => {
                    
                    // 2. 如果修改的是当前章节，同时更新当前章节对象
                    const chapterId = event.data.arguments?.chapterId;
                    if (chapterId && editorStore.currentChapterId && String(chapterId) === String(editorStore.currentChapterId)) {
                      // 从刷新后的章节列表中找到当前章节，更新currentChapter对象
                      const updatedChapter = editorStore.chapters.find(ch => String(ch.chapterId) === String(chapterId));
                      if (updatedChapter && editorStore.currentChapter) {
                        // 更新当前章节的标题等信息，保持响应式
                        Object.assign(editorStore.currentChapter, updatedChapter);
                      }
                      
                      // 刷新当前章节的草稿内容
                      editorStore.updateChapterDraftStatus({ chapterId });
                    }
                  }).catch(error => {
                    console.error('刷新章节列表失败:', error);
                  });
                }
              }
            }
          }
          
          currentMessage.value = ""; // 为下一个AI回复重置
          
          const lastMsg = messages.value[messages.value.length - 1];
          if (!(lastMsg && lastMsg.role === 'assistant' && lastMsg.type === 'thinking')) {
            messages.value.push({ role: 'assistant', content: "", type: 'thinking', messageId: 'thinking-indicator' });
          }
          break;

        case 'done':
          await waitForTypingToEnd();
          removeThinkingMessage();
          removeDeepThinkingMessage(); // 对话结束时移除深度思考消息
          currentMessage.value = ""; // 重置，以免残留上一次内容
          isLoading.value = false;
          isResponding.value = false;
          abortController.value = null;
          clearWaitingResponseTimer(); // 清除等待响应定时器
          queue.value = []; // 立即清空事件队列
          break;

        case 'message_persisted':
          // 处理消息持久化事件，更新消息ID
          resetWaitingResponseTimer();
          const { messageId, conversationId: msgConversationId, messageType } = event.data;
          if (messageId && messageType === 'user') {
            handleMessageIdUpdate(messageId, msgConversationId);
          }
          break;

        case 'conversation_complete':
          await waitForTypingToEnd();
          removeThinkingMessage();
          removeDeepThinkingMessage();
          currentMessage.value = "";
          isLoading.value = false;
          isResponding.value = false;
          abortController.value = null;
          clearWaitingResponseTimer();
          
          // 处理对话完成状态，但不影响已完成的工具状态
          if (event.data && event.data.status === 'failed') {
            console.warn('对话完成但状态为失败:', event.data);
            setError();
          } else if (event.data && event.data.status === 'max_tool_calls_reached') {
            console.log('对话达到最大工具调用次数限制:', event.data);
            setMaxRoundsReached(); // 设置达到最大轮次状态，触发前端显示继续按钮
            clearError(); // 清除错误状态，因为这不是错误而是正常的限制
          } else {
            // 对话成功完成，清除任何错误状态
            clearError();
          }
          break;

        case 'error':
          await waitForTypingToEnd();
          console.error('SSE Error:', event.data.error);
          removeThinkingMessage();
          removeDeepThinkingMessage(); // 错误时移除深度思考消息
          currentMessage.value = ""; // 出错时同样清理
          isLoading.value = false;
          isResponding.value = false;
          clearWaitingResponseTimer(); // 清除等待响应定时器
    queue.value = []; // 立即清空事件队列

          break;

        case 'max_rounds_reached':
          await waitForTypingToEnd();
          removeThinkingMessage();
          removeDeepThinkingMessage();
          currentMessage.value = "";
          isLoading.value = false;
          isResponding.value = false;
          clearWaitingResponseTimer();
          queue.value = [];
          setMaxRoundsReached(); // 设置达到最大轮次状态
          break;

        case 'heartbeat':
          // heartbeat 事件不重置等待响应计时器，只是保持连接活跃
          // 不做任何处理，让计时器继续运行
          break;

        default:
          // 未知事件类型，记录日志但不重置计时器
          console.warn('Unknown event type:', event.type, event);
          break;
      }
    }
    isProcessing = false;
  }
  // 用户消息
  //tool_call_start
  //tool_call_start
  //tool_call_start
  //tool_executing
  //tool_call_start
  //tool_executed
  //tool_call_start
  //...
    /**
   * 发送消息并处理流式响应
   * @param {string} text 用户输入的消息文本
   * @param {object} [references] 用户附加的引用信息
   */
  const sendMessage = async (text, references = null, promptId = null) => {
    if (isLoading.value) return;

    // 开始新对话时清除错误状态和轮次限制状态
    clearError();
    clearMaxRoundsReached();

    isLoading.value = true;
    isResponding.value = true;
    abortController.value = null;

    // 启动等待响应计时器
    startWaitingResponseTimer();

    // 1. 构造用户消息并推入列表
    const userMessage = {
      conversationId: conversationId.value,
      role: 'user',
      content: text,
      references: references,
      createTime: new Date().toISOString()
    };
    messages.value.push(userMessage);
    
    // 2. 添加思考中消息
    messages.value.push({ role: 'assistant',content: "", type: 'thinking', messageId: 'thinking-indicator' });

    // 3. 发送消息后立即滚动到底部，显示用户消息和思考状态
    await nextTick();
    scrollToBottom();

    // 4. 构建请求体 (按照 ToolChatRequest 格式)
    const requestBody = {
      conversationId: conversationId.value,
      novelId: currentNovelId.value,
      currentChapterId: currentChapterId.value,
      message: text,
      referenceIndices: references,
    };

    // 只有当选择的模型不是 auto 时才添加 modelKey
    if (selectedModelKey.value !== 'auto') {
      requestBody.modelKey = selectedModelKey.value;
    }

    // 添加提示词ID (如果有选择的话)
    if (promptId) {
      requestBody.promptId = promptId;
    }

    // 4. 调用 tools API
    try {
      const controller = new AbortController();
      abortController.value = controller;

      const result = await toolsAPI.chatWithTools(requestBody, {
        onMessage: (delta, messageType) => {
          // 仅保留事件入口
          
          
          // 根据消息类型决定事件类型
          const eventType = messageType === 'thinking' ? 'thinking' : 'content';
          queue.value.push({ type: eventType, data: delta })
        },
        onConversationId: (newConversationId) => {
          // 仅保留事件入口
          queue.value.push({ type: 'conversation_id', data: { newConversationId } })
        },
        onToolEvent: (eventType, data) => {
          // 仅保留事件入口
          queue.value.push({ type: eventType, data: data })
        },
        onError: (error) => {
          // 仅保留事件入口
          queue.value.push({ type: 'error', data: { error } })
        },
        onDone: () => {
          // 仅保留事件入口
          queue.value.push({ type: 'done' })
        }
      }, controller);
    
      abortController.value = result.controller;
    
    } catch (error) {
      console.error('发送消息失败:', error);
      removeThinkingMessage();
      removeDeepThinkingMessage(); // 发送失败时移除深度思考消息
      isLoading.value = false;
      isResponding.value = false;
      abortController.value = null;
      clearWaitingResponseTimer(); // 清除等待响应定时器
    queue.value = []; // 立即清空事件队列
    
    }
  };

  // “一直监听”的实现
watch(
  queue,
  () => {
    // 只要队列有变化，就尝试去处理它
    processQueue();
  },
  { deep: true } // 必须加 deep:true 来监听数组内部的 push 等操作
);
let typingSpeed = 50

// 添加打字机效果函数
const typeMessage = async () => {
  typingSpeed = 50
  isTyping.value = true
  isResponding.value = true // 使用 agentStore 自己的状态
  
  // 获取最后一条消息
  const lastMessage = messages.value[messages.value.length - 1]

  if (!lastMessage || lastMessage.content === "中断生成") {
    isTyping.value = false
    isResponding.value = false
    return
  }

  let idx = lastMessage.content?.length || 0  
  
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
    if (!isResponding.value || lastMessage.content === "中断生成") {
      worker.terminate();
      break;
    }
    
    const remainingChars = currentMessage.value.length - idx
    
    // 根据剩余字符数动态调整速度
    if(remainingChars < 10) {
      typingSpeed = 10
    } else if(remainingChars < 50) {
      typingSpeed = 20
    } else if(remainingChars < 100) {
      typingSpeed = 25
    } else if (remainingChars < 200) {
      typingSpeed = 20
    } else if (remainingChars < 400) {
      typingSpeed = 9
    } else if (remainingChars < 50000) {
      typingSpeed = 2
    } else {
      lastMessage.content = currentMessage.value
      idx = currentMessage.value.length
      worker.terminate();
      break;
    }
    
    lastMessage.content = currentMessage.value.slice(0, idx + 1)
    idx++
    
    await new Promise((resolve) => {
      worker.onmessage = function() {
        resolve();
      }
      worker.postMessage(typingSpeed);
    });
    
    // 实时检查用户位置，而不是使用固定的shouldScroll变量
    scrollToBottom() // scrollToBottom函数内部已经包含isNearBottom检查
  }
  
  worker.terminate();
  
  isTyping.value = false
  // 注意：这里的 responding 状态由 'done' 或 'error' 事件在队列中统一处理
  // isResponding.value = false 
}

// 监听 currentMessage 的变化
watch(currentMessage, (newValue) => {
  if (newValue && !isTyping.value) {
    typeMessage()
  }
})

  /**
   * 从指定消息ID开始，删除该消息及之后的所有消息
   * @param {number} messageId 消息ID
   * @returns {Promise<boolean>} 是否删除成功
   */
  const deleteMessagesFrom = async (messageId) => {
    if (!messageId) {
      console.warn('删除消息失败：消息ID不能为空');
      return false;
    }
    
    try {
      isLoading.value = true;
      // 调用后端API
      await toolsAPI.deleteMessagesFrom(messageId);
      
      // 在本地状态中也删除对应消息
      // 找到指定消息在数组中的位置
      const messageIndex = messages.value.findIndex(msg => msg.messageId === messageId);
      
      if (messageIndex !== -1) {
        // 删除该消息及之后的所有消息
        messages.value.splice(messageIndex);
      }
      
      return true;
    } catch (error) {
      console.error('删除消息失败:', error);
      return false;
    } finally {
      isLoading.value = false;
    }
  }

  // --- 滚动相关 (保持不变) ---
  const setMessageListEl = (el) => {
    agentMessageListEl.value = el;
  };

  const forceScrollToBottom = async () => {
    await nextTick();
    if (agentMessageListEl.value) {
      agentMessageListEl.value.scrollTop = agentMessageListEl.value.scrollHeight;
    }
  };
  
  const scrollToBottom = async () => {
    if (isNearBottom()) {
      await forceScrollToBottom();
    }
  };

 
  // 后续实现
  // - fetchConversationList()
  // - switchConversation(id)
  // - fetchMessagesForConversation(id)
  // - createNewConversation()

  return {
    messages,
    conversationId,
    conversationList,
    groupId,
    isLoading,
    isResponding,
    isWaitingResponse, // 导出等待响应状态
    //移除了 currentMessage,
    // 历史记录相关
    historyList,
    isLoadingHistory,
    historyCurrentPage,
    historyTotalPages,
    fetchHistoryList,
    switchConversation,
    createNewConversation,
    init,
    // 模型和配置
    selectedModelKey,
    selectedPromptId,
    useFastChannel,
    availableModels,
    selectedModel,
    // 分页
    currentPage,
    totalPages,
    // 对话长度
    MAX_CONVERSATION_LENGTH,
    totalConversationLength,
    isConversationTooLong,
    // 编辑状态管理
    editingMessageIndex,
    inputMessage,
    selectedQuote,
    setEditingMessageIndex,
    isMessageEditing,
    clearEditingState,
    setInputMessage,
    getInputMessage,
    clearInputMessage,
    setQuote,
    clearQuote,
    // 错误状态管理
    hasError,
    setError,
    clearError,
    // 最大轮次状态管理
    maxRoundsReached,
    setMaxRoundsReached,
    clearMaxRoundsReached,
    continueConversation,
    // 消息管理
    addUserMessage,
    addAssistantMessage,
    //移除了 setCurrentMessage,
    //移除了 clearCurrentMessage,
    setResponding,
    setAbortController,
    isNearBottom,
    updateToolMessage,
    loadMoreMessages,
    createAndSwitchGroup,
    setUseFastChannel,
    setSelectedPromptId,
    // 等待响应相关方法
    startWaitingResponseTimer,
    clearWaitingResponseTimer,
    resetWaitingResponseTimer,
    // 其他功能
    sendMessage,
    cancelCurrentRequest,
    deleteMessagesFrom,
    setMessageListEl,
    scrollToBottom,
    forceScrollToBottom,
    clearHistoryAndMessages,
  }
})