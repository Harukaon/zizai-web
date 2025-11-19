import { defineStore } from 'pinia'
import { ref, computed, watch, nextTick } from 'vue'
import { aiAPI } from '@/api/ai'
import { useEditorStore } from '@/stores/editorStore'
import { useAuthStore } from '@/stores/authStore'

export const useChatStore = defineStore('chat', () => {
  const messages = ref([])
  const loading = ref(false)
  const isResponding = ref(false)
  const groupId = ref(null)
  const groupList = ref([])
  const currentPage = ref(1)
  const pageSize = ref(10)
  const total = ref(0)
  const messageListEl = ref(null)
  const selectedQuote = ref(null)
  const abortController = ref(null)
  const currentMessage = ref('') // 当前打字机显示的消息内容
  const totalPages = ref(0)
  
  // 设置最大对话长度限制
  const MAX_CONVERSATION_LENGTH = 120000
  
  // 计算当前对话总字数
  const totalConversationLength = computed(() => {
    return messages.value.reduce((total, message) => {
      // API返回的消息结构可能是content或userContent/assistantContent
      let messageLength = 0;
      
      if (message.content) {
        // 如果直接有content字段
        messageLength = message.content.length || 0;
      } else {
        // 如果是API返回的结构，分别计算用户消息和AI回复
        const userLength = message.userContent?.length || 0;
        const assistantLength = message.assistantContent?.length || 0;
        messageLength = userLength + assistantLength;
      }
      
      return total + messageLength;
    }, 0);
  })
  
  // 判断对话是否超出长度限制
  const isConversationTooLong = computed(() => {
    return totalConversationLength.value > MAX_CONVERSATION_LENGTH
  })
  
  // 新增：输入框消息状态
  const inputMessage = ref('')
  
  // 新增：当前正在编辑的消息索引
  const editingMessageIndex = ref(-1)
  
  // ---------- 本地持久化相关 ----------
  const STORAGE_KEYS = {
    useFastChannel: 'chat_useFastChannel',           // bool
    novelPromptMap: 'chat_novelPromptMap',           // { [novelId]: promptId|null }
    novelModelMap:  'chat_novelModelMap'             // { [novelId]: modelKey }
  }

  const loadJson = (key, fallback) => {
    try {
      const val = localStorage.getItem(key)
      return val ? JSON.parse(val) : fallback
    } catch (_) {
      return fallback
    }
  }

  // 各小说→提示词 / 模型 的映射
  const novelPromptMap = ref(loadJson(STORAGE_KEYS.novelPromptMap, {}))
  const novelModelMap  = ref(loadJson(STORAGE_KEYS.novelModelMap,  {}))
  
  // 新增：模型选择相关状态
  const availableModels = ref([]) // 可用模型列表，格式: [{modelKey: string, description: string}]
  const selectedModelKey = ref('auto') // 当前选中的模型key，默认为'auto'

  // 读取快速通道默认值（无记录默认为true）
  const storedFast = loadJson(STORAGE_KEYS.useFastChannel, true)
  const useFastChannel = ref(storedFast)

  const selectedPromptId = ref(null)

  // -- Computed Properties --

  // 获取当前选定模型的完整信息
  const selectedModel = computed(() => {
    return availableModels.value.find(m => m.modelKey === selectedModelKey.value) || null
  })

  // -- Actions --

  const setUseFastChannel = (value) => {
    useFastChannel.value = value
  }

  const setSelectedPromptId = (id) => {
    selectedPromptId.value = id
  }
  
  // 获取可用模型列表
  const fetchAvailableModels = async () => {
    try {
      const res = await aiAPI.getModelList()
      if (res.code === 200 && res.data) {
        availableModels.value = res.data
      } else {
        console.error('获取可用模型列表失败:', res)
        availableModels.value = []
      }
    } catch (error) {
      console.error('获取可用模型列表异常:', error)
      availableModels.value = []
    }
  }
  
  // 设置选中的模型Key
  const setSelectedModelKey = (key) => {
    selectedModelKey.value = key
  }
  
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
  
  // 新增：设置输入框消息
  const setInputMessage = (text) => {
    inputMessage.value = text
  }
  
  // 新增：获取输入框消息
  const getInputMessage = () => inputMessage.value
  
  // 新增：清空输入框消息
  const clearInputMessage = () => {
    inputMessage.value = ''
  }
  
  // 取消当前请求的方法
  const cancelCurrentRequest = () => {
    if (abortController.value) {
      abortController.value.abort()
      abortController.value = null
      loading.value = false
      isResponding.value = false
      
      // 如果最后一条消息是AI且内容为空，直接设置内容为"中断生成"
      if (messages.value.length > 0) {
        const lastMessage = messages.value[messages.value.length - 1]
        if (lastMessage.role === 'assistant' && !lastMessage.content) {
          lastMessage.content = "中断生成"
        }
      }
    }
  }
  
  // 设置中断控制器
  const setAbortController = (controller) => {
    abortController.value = controller
  }
  
  // 设置当前消息
  const setCurrentMessage = (content) => {
    currentMessage.value = content
  }
  
  // 清除当前消息
  const clearCurrentMessage = () => {
    currentMessage.value = ''
  }
  
  /**
   * 获取当前所有对话组列表
   * @param {number} page 页码
   * @param {number} size 每页条数
   * @returns {Promise} 返回对话组列表数据
   */
  const refreshGroupList = async (page = 1, size = 50) => {
    loading.value = true
    try {
      // 从editorStore获取novelId
      const editorStore = useEditorStore()
      const novelId = editorStore.novelId
      
      // 检查novelId是否存在
      if (!novelId) {
        throw new Error('小说ID不存在，请先选择一个小说')
      }
      
      const res = await aiAPI.getHistoryList({
        pageNum: page,
        pageSize: size,
        novelId // 添加novelId参数
      })
      groupList.value = res.data.records
      
      return res
    } catch (error) {
      console.error('获取对话组列表失败:', error)
    } finally {
      loading.value = false
    }
  }

  /**
   * 切换对话组（完全替换消息模式）
   * @param {number} id 对话组ID
   */
  const switchGroup = async (id) => {
    if (id === groupId.value) return
    
    // 取消当前正在进行的请求
    cancelCurrentRequest()
    
    // 清除当前消息
    clearCurrentMessage()
    
    groupId.value = id
  }

  // 初始化方法
  const init = async () => {
    // 清空当前状态
    groupId.value = null
    messages.value = []
    clearCurrentMessage()
    cancelCurrentRequest()
    
    // 获取可用模型列表
    await fetchAvailableModels()
    // 重新获取聊天组列表
    await refreshGroupList()
    
    // 如果有历史记录，选中最新的一个
    if (groupList.value.length > 0) {
      const latestGroup = groupList.value[0] // API返回的列表默认就是按时间倒序的
      await switchGroup(latestGroup.groupId)
    }
  }

  // 在创建 store 时自动初始化
  nextTick(() => {
    init()
  })

  // 监听groupId变化，自动加载历史记录
  watch(groupId, async (newGroupId, oldGroupId) => {
    if(groupList.value.length == 0)return;
    if (newGroupId && newGroupId !== oldGroupId ) {
      // 重置页码
      currentPage.value = 1
      // 加载历史记录
      await refreshMessages({ page: 1, size: 10, append: false })
      // 滚动到底部
      await forceScrollToBottom()
    }
  })
 
  /**
   * 刷新或追加消息列表
   * @param {Object} options 选项
   * @param {number} [options.page] 页码，默认为当前页
   * @param {number} [options.size] 每页条数，默认为当前每页条数
   * @param {boolean} [options.append=false] 是否追加模式，默认为false（替换模式）
   * @returns {Promise} 返回消息列表数据
   */
  const refreshMessages = async (options = {}) => {
    if (!groupId.value) return
    
    const { 
      page = currentPage.value, 
      size = 10,
      append = false 
    } = options
    
    try {
      const params = {
        groupId: groupId.value,
        pageNum: page,
        pageSize: size
      }
      
      const res = await aiAPI.getHistoryDetail(params)
      
      if (res.code === 200 && res.data) {
        const records = res.data.records || res.data.list || []
        const processedMessages = []
        
        // 适配新的API数据结构
        records.forEach(record => {
          // 解析引用信息
          let references = null
          if (record.referenceJson) {
            try {
              // 解析 JSON 字符串
              const parsedReferences = JSON.parse(record.referenceJson)
              
              // 转换为组件期望的格式
              references = {
                chapters: parsedReferences.chapterIndices || [],
                characters: parsedReferences.roleIndices || [],
                charts: parsedReferences.chartIndices || [],
                prompts: parsedReferences.promptIndices || []
              }
            } catch (e) {
              console.error('解析引用信息失败:', e)
            }
          }
          
          // 添加用户消息
          if (record.userContent) {
            processedMessages.push({
              role: 'user',
              content: record.userContent,
              // 添加转换后的引用信息
              references,
              // 保存messageId用于后续删除操作
              messageId: record.messageId
            })
          }
          
          // 添加助手消息
          if (record.assistantContent) {
            processedMessages.push({
              role: 'assistant',
              content: record.assistantContent,
              // 保存messageId用于后续删除操作
              messageId: record.messageId
            })
          }
        })
        
        // 如果是追加模式，将新消息添加到列表前面
        if (append) {
          messages.value = [...processedMessages, ...messages.value]
        } else {
          messages.value = processedMessages
        }
        
        // 更新分页信息
        totalPages.value = res.data.pages || res.data.totalPages || 0
        
        // 追加模式下更新当前页
        if (append) {
          currentPage.value = page
        } else {
          currentPage.value = 1
        }
        
        // 记录调试信息
        
        return res.data
      }
    } catch (error) {
      console.error('获取历史记录失败:', error)
      throw error
    }
  }
  
  /**
   * 加载更多历史消息
   * @param {number} page 页码
   * @param {number} size 每页条数
   * @returns {Promise} 返回消息列表数据
   */
  const loadMoreMessages = async (page, size = 10) => {
    return await refreshMessages({ page, size, append: true })
  }
  
  /**
   * 创建对话组并切换
   * @returns {Promise<number>} 返回新创建的对话组ID
   */
  const createAndSwitchGroup = async () => {
    // 取消当前正在进行的请求
    cancelCurrentRequest()
    
    // 清除当前消息
    clearCurrentMessage()
    
    // 如果当前消息为空，直接返回
    if (messages.value.length === 0) return

    loading.value = true
    try {
      // 从editorStore获取novelId
      const editorStore = useEditorStore()
      const novelId = editorStore.novelId
      
      // 检查novelId是否存在
      if (!novelId) {
        throw new Error('小说ID不存在，请先选择一个小说')
      }
      
      const res = await aiAPI.createGroup({ novelId })
      groupId.value = res.data.groupId
      // 创建新组后清空消息
      messages.value = []
      // 刷新组列表
      await refreshGroupList()
      return res.groupId
    } catch (error) {
      console.error('创建对话组失败:', error)
    } finally {
      loading.value = false
    }
  }

  /**
   * 添加一条消息到当前会话
   * @param {Object} message 消息对象 {role: 'user'|'assistant', content: string}
   */
  const addMessage = (message) => {
    messages.value.push(message)
  }

  /**
   * 添加用户消息
   * @param {string} content 消息内容
   * @param {Array} references 引用列表
   */
  const addUserMessage = (content, references = null) => {
    const message = {
      id: Date.now(), // 使用时间戳作为临时ID
      role: 'user',
      content,
      timestamp: new Date().toISOString()
    }
    
    // 如果有引用信息，添加到消息中
    if (references) {
      message.references = references
    }
    
    messages.value.push(message)
  }

  /**
   * 添加助手消息
   * @param {string} content 消息内容
   */
  const addAssistantMessage = (content) => {
    addMessage({
      role: 'assistant',
      content
    })
  }

  /**
   * 更新最后一条消息的ID
   * @param {number} messageId 服务器返回的消息ID
   */
  const updateLastMessageId = (messageId) => {
    if (messages.value.length > 0) {
      const lastMessage = messages.value[messages.value.length - 1]
      
      // 确保是AI消息且还没有messageId
      if (lastMessage.role === 'assistant' && !lastMessage.messageId) {
        lastMessage.messageId = messageId
      }
    }
  }

  /**
   * 设置 AI 是否正在回复状态
   * @param {boolean} status 状态值
   */
  const setResponding = (status) => {
    isResponding.value = status
  }

  // 滚动相关方法
  const setMessageListEl = (el) => {
    messageListEl.value = el
  }

  // 检查是否在底部或接近底部（允许50px的误差）
  const isNearBottom = () => {
    if (!messageListEl.value) return true
    const { scrollHeight, scrollTop, clientHeight } = messageListEl.value
    return scrollHeight - scrollTop - clientHeight <= 50
  }

  // 强制滚动到底部
  const forceScrollToBottom = async () => {
    await nextTick()
    if (messageListEl.value) {
      messageListEl.value.scrollTop = messageListEl.value.scrollHeight
    }
  }

  // 智能滚动到底部（只有在接近底部时才滚动）
  const scrollToBottom = async () => {
    if (isNearBottom()) {
      await forceScrollToBottom()
    }
  }

  const setQuote = (text) => {
    selectedQuote.value = text
  }

  const clearQuote = () => {
    selectedQuote.value = null
  }

  /* ---------------- 持久化 watchers ---------------- */
  // fast-channel flag
  watch(useFastChannel, (val) => {
    localStorage.setItem(STORAGE_KEYS.useFastChannel, JSON.stringify(val))
  })

  const editorStore = useEditorStore()
  const currentNovelId = computed(() => editorStore.novelId)

  // 当小说变化时，恢复对应的 prompt / model
  watch(currentNovelId, (novelId) => {
    if (!novelId) return
    selectedPromptId.value = novelPromptMap.value[novelId] ?? null
    selectedModelKey.value = novelModelMap.value[novelId] ?? 'auto'
  }, { immediate: true })

  // promptId → 本地持久化
  watch([currentNovelId, selectedPromptId], ([novelId, promptId]) => {
    if (!novelId) return
    novelPromptMap.value[novelId] = promptId
    localStorage.setItem(STORAGE_KEYS.novelPromptMap, JSON.stringify(novelPromptMap.value))
  })

  // modelKey → 本地持久化
  watch([currentNovelId, selectedModelKey], ([novelId, modelKey]) => {
    if (!novelId) return
    novelModelMap.value[novelId] = modelKey
    localStorage.setItem(STORAGE_KEYS.novelModelMap, JSON.stringify(novelModelMap.value))
  })

  /* --------- 当额度耗尽时自动切换到普通通道 --------- */
  const authStore = useAuthStore()
  watch(() => authStore.userInfo?.llmQuota, (quota) => {
    if (quota === 0 && useFastChannel.value) {
      setUseFastChannel(false)
    }
  })

  return {
    messages,
    groupList,
    groupId,
    currentPage,
    totalPages,
    loading,
    isResponding,
    currentMessage,
    pageSize,
    total,
    inputMessage,
    editingMessageIndex,
    availableModels, 
    selectedModelKey,
    selectedPromptId,
    useFastChannel,
    selectedModel,
    MAX_CONVERSATION_LENGTH,   // 导出最大对话长度限制
    totalConversationLength,   // 导出当前对话总字数
    isConversationTooLong,     // 导出对话是否过长的标志
    fetchAvailableModels, 
    setSelectedModelKey,
    setSelectedPromptId,
    setUseFastChannel,
    setEditingMessageIndex,
    isMessageEditing,
    clearEditingState,
    setInputMessage,
    getInputMessage,
    clearInputMessage,
    cancelCurrentRequest,
    setAbortController,
    setCurrentMessage,
    clearCurrentMessage,
    refreshGroupList,
    switchGroup,
    refreshMessages,
    loadMoreMessages,
    createAndSwitchGroup,
    addMessage,
    addUserMessage,
    addAssistantMessage,
    updateLastMessageId,
    setResponding,
    setMessageListEl,
    scrollToBottom,
    forceScrollToBottom,
    isNearBottom,
    init,
    selectedQuote,
    setQuote,
    clearQuote
  }
}) 