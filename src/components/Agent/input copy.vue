<template>
  <div class="border-t mr-4 border-gray-100 dark:border-gray-700 ">
    <!-- 修改提及标签显示区域，优化批量引用显示 -->
    <div class="mentions-container mb-2 flex flex-wrap gap-1">
      <!-- 默认章节引用 -->
      <div v-if="defaultChapterMention" 
           class="mention-tag px-2 py-1 text-xs rounded-md flex items-center gap-1 bg-purple-100 text-purple-700 border border-purple-200"
           title="当前章节引用">
        <span class="mention-icon">
          <Icon icon="tabler:file-text" class="w-3.5 h-3.5" />
        </span>
        <span>{{ defaultChapterMention.text }}</span>
        <span class="delete-icon ml-1 cursor-pointer" @click="removeDefaultMention">×</span>
      </div>
      
      <!-- 批量引用标签 -->
      <div v-for="(batch, index) in batchMentions" 
           :key="`batch-${index}`" 
           class="mention-tag px-2 py-1 text-xs rounded-md flex items-center gap-1"
           :class="batch.subtype === 'chapters' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'">
        <span v-if="batch.subtype === 'chapters'" class="mention-icon">
          <Icon icon="tabler:books" class="w-3.5 h-3.5" />
        </span>
        <span v-else class="mention-icon">
          <Icon icon="tabler:users" class="w-3.5 h-3.5" />
        </span>
        <span>{{ batch.title }}</span>
        <span class="text-xs text-gray-500 ml-1">({{ batch.count }})</span>
        <span class="delete-icon ml-1 cursor-pointer" @click="removeBatchMention(index)">×</span>
      </div>
      
      <!-- 单个引用标签 (过滤掉已在批量引用中的项) -->
      <div v-for="(mention, index) in filteredSingleMentions" 
           :key="index" 
           class="mention-tag px-2 py-1 text-xs rounded-md flex items-center gap-1"
           :class="mention.type === 'chapter' ? 'bg-blue-100 text-blue-700' : mention.type === 'character' ? 'bg-green-100 text-green-700' : 'bg-purple-100 text-purple-700'">
        <span v-if="mention.type === 'chapter'" class="mention-icon">
          <Icon icon="tabler:file-text" class="w-3.5 h-3.5" />
        </span>
        <span v-else-if="mention.type === 'character'" class="mention-icon">
          <Icon icon="tabler:user" class="w-3.5 h-3.5" />
        </span>
        <span v-else-if="mention.type === 'prompt'" class="mention-icon">
          <Icon icon="tabler:wand" class="w-3.5 h-3.5" />
        </span>
        <span v-else-if="mention.type === 'chart'" class="mention-icon">
          <Icon icon="tabler:chart-bar" class="w-3.5 h-3.5" />
        </span>
        <span>{{ mention.text }}</span>
        <span v-if="mention.displayExtra" class="text-xs text-gray-500 ml-1">{{ mention.displayExtra }}</span>
        <span class="delete-icon ml-1 cursor-pointer" @click="removeMention(index)">×</span>
      </div>
    </div>
    
    <div 
      class="relative border border-gray-200 dark:border-gray-600 rounded-lg pb-[30px] pt-2 px-2"
      @dragover="handleDragOver"
      @drop="handleDrop"
      @dragenter="handleDragEnter"
      @dragleave="handleDragLeave"
      :class="{'drag-over': isDragOver}"
    >
      <!-- 添加未索引提示区域 -->
      <div v-if="showUnindexedWarning" class="unindexed-warning py-1 px-2 mb-2 text-xs rounded-md bg-yellow-50 text-yellow-600 border border-yellow-200">
        <div class="flex items-center">
          <span class="mr-1">⚠️</span>
          <span>引用未索引的章节可能耗费额外额度</span>
        </div>
      </div>
      
      <!-- 添加额度用完提示区域 -->
      <div v-if="showQuotaWarning" class="quota-warning py-1 px-2 mb-2 text-xs rounded-md bg-gray-50 text-gray-500 border border-gray-200">
        <div class="flex items-center">
          <Icon icon="mdi:clock-outline" class="mr-1 w-3.5 h-3.5" />
          <span>快速对话已用完，将进入正常请求,高峰期会进入排队</span>
        </div>
      </div>
      
      <!-- 添加对话过长警告 -->
      <div v-if="showConversationLengthWarning" class="conversation-length-warning py-1.5 px-3 mb-2 text-xs rounded-md bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-gray-700">
        <div class="flex items-center justify-between">
          <div class="flex items-center">
            <Icon icon="mdi:alert-circle-outline" class="mr-1 w-4 h-4 flex-shrink-0" />
            <span>当前聊天记录太长了（{{ formatCharCount(chatStore.totalConversationLength) }}字），可能降低AI效率并增加额度消耗</span>
          </div>
          <a-button 
            type="link" 
            size="small" 
            class="text-gray-600 dark:text-gray-400 px-1.5 h-6 ml-2 flex-shrink-0" 
            @click="handleCreateNewChat"
          >
            新建对话
          </a-button>
        </div>
      </div>
      
      <!-- 在编辑模式下使用独立变量的输入框 -->
      <a-textarea
        v-if="props.isEditing"
        v-model:value="editingMessage" 
        :rows="3"
        :autoSize="{ minRows: 2, maxRows: 7 }"
        placeholder="请输入消息,输入@可以唤起菜单..."
        :class="['flex-1 chat-textarea', isDark ? 'dark-textarea dark-mode-input' : '']" 
        @input="handleInput"
        @keydown="handleKeydown"
        @scroll="hidePopover"
        ref="textareaRef"
      />
      
      <!-- 在非编辑模式下使用正常的输入框 -->
      <a-textarea
        v-else
        v-model:value="message" 
        :rows="3"
        :autoSize="{ minRows: 2, maxRows: 7 }"
        placeholder="请输入消息,输入@可以唤起菜单..."
        :class="['flex-1 chat-textarea', isDark ? 'dark-textarea dark-mode-input' : '']" 
        @input="handleInput"
        @keydown="handleKeydown"
        @scroll="hidePopover"
        ref="textareaRef"
      />
      
      <!-- 发送/停止按钮 -->
      <div class="absolute right-3 bottom-3 cursor-pointer" :class="indexStore.isMobile ? 'w-7 h-7' : 'w-5 h-5'">
        <!-- 加载中或响应中显示停止图标 (保留 SVG) -->
        <svg 
          v-if="loading || isResponding"
          class="text-red-500 hover:text-red-600 dark:text-red-400 dark:hover:text-red-300 cursor-pointer"
          @click="$emit('stop')"
          viewBox="0 0 1024 1024" xmlns="http://www.w3.org/2000/svg" 
          :width="indexStore.isMobile ? 24 : 20" 
          :height="indexStore.isMobile ? 24 : 20"
        >
            <path fill="currentColor" d="M512 64C264.6 64 64 264.6 64 512s200.6 448 448 448 448-200.6 448-448S759.4 64 512 64zm0 820c-205.4 0-372-166.6-372-372s166.6-372 372-372 372 166.6 372 372-166.6 372-372 372z"/>
            <path fill="currentColor" d="M360 338h304c4.4 0 8 3.6 8 8v304c0 4.4-3.6 8-8 8H360c-4.4 0-8-3.6-8-8V346c0-4.4 3.6-8 8-8z"/>
          </svg>
        <!-- 正常状态显示发送图标 (使用 Iconify) -->
        <Icon 
          v-else
          icon="mdi:send" 
          class="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 cursor-pointer"
          @click="handleSend"
          :width="indexStore.isMobile ? 24 : 20" 
          :height="indexStore.isMobile ? 24 : 20" 
        />
      </div>
      
      <!-- @提及弹出框 - 确保与两个输入框都正确关联 -->
      <el-popover
        ref="popoverRef"
        :visible="popoverVisible"
        placement="top-start"
        trigger="manual"
        :virtual-ref="virtualRef"
        virtual-triggering
        :width="200"
        popper-class="mention-popover"
        @show="updatePopoverPosition"
      >
        <div class="mention-list" @mousedown.prevent>
          <!-- 显示当前级别的菜单项，添加未索引样式 -->
          <div 
            v-for="(item, index) in filteredMenuItems" 
            :key="item.id || index" 
            :class="[
              'menu-item', 
              { 
                'active': index === activeIndex,
                'not-indexed': item.data?.type === 'chapter' && !item.indexed 
              }
            ]"
            @mousedown.prevent="selectMenuItem(item)"
          >
            <div class="menu-item-content">
              <a-avatar v-if="item.avatar" :size="24" :src="item.avatar" class="avatar" />
              <span v-else-if="item.icon" class="icon-text">
                <Icon :icon="getIconChar(item.icon)" width="18" height="18" />
              </span>
              <span>{{ item.title || item.name }}</span>
            </div>
            <span v-if="item.children" class="arrow-text">&gt;</span>
          </div>
          
          <div v-if="filteredMenuItems.length === 0" class="no-result">
            没有匹配的选项
          </div>
        </div>
      </el-popover>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, onUnmounted, nextTick, watch } from 'vue'
import $ from 'jquery'
import 'jquery.caret'
import { menuData, getIconChar, searchAllMenuItems, fetchMenuData } from './menuData'
import { useEditorStore } from '@/stores/editorStore'
import { useChatStore } from '@/stores/chatStroe'
import { useIndexStore } from '@/stores/index'
import { useAuthStore } from '@/stores/authStore'
import { Icon } from "@iconify/vue"
import { ElPopover } from 'element-plus'
import { Button as AButton } from 'ant-design-vue'
import { storeToRefs } from 'pinia'

const props = defineProps({
  loading: {
    type: Boolean,
    default: false
  },
  isResponding: {
    type: Boolean,
    default: false
  },
  isEditing: {
    type: Boolean,
    default: false
  },
  initialMessage: {
    type: String,
    default: ''
  },
  references: {
    type: Object,
    default: null
  },
  useRawContent: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['send', 'stop', 'cancel-edit'])

// 使用chatStore中的inputMessage替代本地message
const chatStore = useChatStore()
const indexStore = useIndexStore() // 添加indexStore
// 创建message的计算属性来代替直接使用ref
const message = computed({
  get: () => chatStore.inputMessage,
  set: (value) => chatStore.setInputMessage(value)
})

// 统一管理当前文本状态，解决编辑模式下污染全局状态的bug
const currentText = computed({
  get: () => props.isEditing ? editingMessage.value : message.value,
  set: (val) => {
    if (props.isEditing) {
      editingMessage.value = val
    } else {
      chatStore.setInputMessage(val)
    }
  }
})

// 编辑模式下的独立输入变量
const editingMessage = ref('')

// 添加暗色模式检测
const isDark = ref(false)

// 初始化暗色模式状态
onMounted(() => {
  // 检查当前暗色模式状态
  isDark.value = document.documentElement.classList.contains('dark')
  
  // 监听主题变化
  const observer = new MutationObserver(() => {
    isDark.value = document.documentElement.classList.contains('dark')
  })
  
  observer.observe(document.documentElement, { 
    attributes: true, 
    attributeFilter: ['class'] 
  })
})

const textareaRef = ref(null)

// @提及相关状态
const popoverVisible = ref(false)
const activeIndex = ref(0)
const currentMention = ref('')
const lastAtPos = ref(-1)
const menuPath = ref([])
const popoverRef = ref(null)

// 角色列表和加载状态
const characters = ref([])
const loading = ref(false)
const saving = ref(false)

// 拖放相关状态
const isDragOver = ref(false)
const dragEnterCount = ref(0) // 用于跟踪多层嵌套元素的拖入/拖出事件

// 添加动态菜单数据
const dynamicMenuData = ref(menuData)
const editor = useEditorStore() // 获取编辑器状态

// 虚拟引用对象
const virtualRef = reactive({
  getBoundingClientRect: () => {
    const $textarea = getJQueryTextarea()
    const position = $textarea?.caret('offset') || { top: 0, left: 0, height: 0 }
    
    return {
      top: position.top,
      left: position.left,
      bottom: position.top + position.height,
      right: position.left + 100,
      width: 100,
      height: position.height || 20
    }
  }
})

// 添加选中的提及数组
const selectedMentions = ref([])

// 添加未索引警告状态
const showUnindexedWarning = ref(false)

// 新增默认章节引用相关状态
const defaultChapterMention = ref(null)
const hasManuallyMentionedDefaultChapter = ref(false)

// 编辑器store获取章节信息
const editorStore = useEditorStore()

// 批量引用相关状态
const batchMentions = ref([])

// 计算过滤后的单个引用标签
const filteredSingleMentions = computed(() => {
  // 首先过滤掉与默认章节重复的
  let mentions = [...filteredSelectedMentions.value]
  
  // 如果有批量引用，过滤掉被批量引用包含的单个引用
  if (batchMentions.value.length > 0) {
    mentions = mentions.filter(mention => {
      // 如果是角色引用，检查是否已被"所有角色"批量引用包含
      if (mention.type === 'character') {
        return !batchMentions.value.some(batch => batch.subtype === 'characters')
      }
      
      // 如果是章节引用，检查是否已被"所有章节"批量引用包含
      if (mention.type === 'chapter') {
        return !batchMentions.value.some(batch => batch.subtype === 'chapters')
      }

      // 如果是图表引用，检查是否已被"所有图表"批量引用包含
      if (mention.type === 'chart') {
        return !batchMentions.value.some(batch => batch.subtype === 'charts')
      }
      
      return true
    })
  }
  
  return mentions
})

// 发送消息
const handleSend = () => {
  // 根据编辑模式使用不同的变量
  const content = currentText.value.trim()
  if (!content || (props.loading || props.isResponding) && !props.isEditing) {
    return
  }
  
  // 获取当前选中的引用，直接传递原始引用数据
  const selectedMentions = getSelectedMentions()
  
  // 编辑模式处理
  if (props.isEditing) {
    console.log('编辑模式发送消息，引用信息:', selectedMentions)
    // 只在发送时才将编辑消息同步到 chatStore
    emit('send', content, selectedMentions)
    return
  }
  
  emit('send', content)
  // 使用chatStore方法清空消息
  chatStore.clearInputMessage()
}

// 获取textarea元素
const getTextarea = () => {
  if (!textareaRef.value) {
    return null;
  }
  // Antd a-textarea might expose the textarea via textareaRef.value.resizableTextArea.textArea
  // Or directly via textareaRef.value.$el if lucky, or textareaRef.value.textarea
  const potentialTextarea = 
       textareaRef.value.textarea || // Common pattern
       textareaRef.value?.resizableTextArea?.textArea || // Antd internal structure
       (textareaRef.value.$el instanceof HTMLTextAreaElement ? textareaRef.value.$el : textareaRef.value.$el?.querySelector('textarea')); // Fallbacks
  return potentialTextarea;
}

// 获取jQuery包装的textarea元素
const getJQueryTextarea = () => {
  const textarea = getTextarea()
  if (!textarea) {
     return null;
  }
  const $textarea = $(textarea);
  return $textarea;
}

// 更新 filteredMenuItems 计算属性，使用动态数据而不是静态的 menuData
const filteredMenuItems = computed(() => {
  // 如果有搜索词，进行全局搜索
  if (currentMention.value) {
    const searchText = currentMention.value.toLowerCase()
    return searchAllMenuItems(dynamicMenuData.value, searchText)
  }
  
  // 如果没有搜索词，显示当前层级的菜单项
  let items = dynamicMenuData.value
  for (const path of menuPath.value) {
    const parentItem = items.find(item => item.id === path.id)
    if (parentItem && parentItem.children) {
      items = parentItem.children
    }
  }
  
  return items
})

// 添加刷新菜单数据的函数
const refreshMenuData = async () => {
  try {
    const newMenuData = await fetchMenuData()
    dynamicMenuData.value = newMenuData
  } catch (error) {
    console.error('获取菜单数据失败:', error)
  }
}

// 处理拖动进入事件
const handleDragEnter = (event) => {
  event.preventDefault()
  dragEnterCount.value++
  isDragOver.value = true
}

// 处理拖动离开事件
const handleDragLeave = (event) => {
  event.preventDefault()
  dragEnterCount.value--
  if (dragEnterCount.value <= 0) {
    isDragOver.value = false
    dragEnterCount.value = 0
  }
}

// 处理拖动悬停事件
const handleDragOver = (event) => {
  event.preventDefault() // 必须阻止默认行为以允许放置
  event.dataTransfer.dropEffect = 'copy' // 显示为复制操作
}

// 处理放置事件
const handleDrop = (event) => {
  event.preventDefault()
  isDragOver.value = false
  dragEnterCount.value = 0
  
  // 尝试获取章节数据
  const chapterData = event.dataTransfer.getData('application/fiction-chapter')
  
  if (chapterData) {
    try {
      const chapter = JSON.parse(chapterData)
      if (chapter && chapter.type === 'chapter') {
        // 找到相应的章节数据
        const chapterItem = editor.chapters.find(c => String(c.chapterId) === String(chapter.chapterId))
        
        if (chapterItem) {
          console.log('在编辑模式下拖放章节:', props.isEditing, chapterItem.title)
          // 在编辑模式下特殊处理
          if (props.isEditing) {
            // 在编辑模式下也保留原有的引用
            addChapterMention(chapterItem, true)
          } else {
            // 非编辑模式下的正常处理
            addChapterMention(chapterItem)
          }
        }
      }
    } catch (error) {
      console.error('解析拖放的章节数据失败:', error)
    }
  } else {
    // 尝试获取纯文本，作为后备
    const text = event.dataTransfer.getData('text/plain')
    if (text) {
      insertTextAtCursor(text)
    }
  }
}

// 添加章节提及
const addChapterMention = (chapter, preserveOriginal = false) => {
  if (!chapter) return
  
  // 创建章节提及对象
  const mentionData = {
    id: `chapter-${chapter.chapterId}`,
    text: chapter.title,
    type: 'chapter',
    originalItem: {
      data: {
        type: 'chapter',
        chapterId: chapter.chapterId,
        novelId: editor.novelId,
        title: chapter.title,
        indexed: chapter.indexed || false
      }
    }
  }
  
  // 检查是否已经存在该提及
  const existingIndex = selectedMentions.value.findIndex(m => 
    m.type === 'chapter' && 
    m.originalItem?.data?.chapterId === chapter.chapterId
  )
  
  // 如果不存在，添加到选中提及数组
  if (existingIndex === -1) {
    selectedMentions.value.push(mentionData)
  }
  
  // 在当前输入框文本末尾添加引用
  const mentionText = `@${chapter.title} `
  
  // 根据编辑模式选择不同的处理方式
  if (props.isEditing) {
    // 编辑模式下使用独立变量
    const currentText = editingMessage.value || ''
    const textToAdd = currentText.endsWith(' ') ? mentionText : ' ' + mentionText
    editingMessage.value = currentText + textToAdd
  } else {
    // 非编辑模式下使用 chatStore
    const currentText = message.value || ''
    const textToAdd = currentText.endsWith(' ') ? mentionText : ' ' + mentionText
    chatStore.setInputMessage(currentText + textToAdd)
  }
  
  // 检查未索引章节
  checkUnindexedChapter()
}

// 在光标位置插入文本
const insertTextAtCursor = (text) => {
  const inputEl = document.getElementById('inputMessage')
  if (!inputEl) {
    // 如果找不到输入元素，尝试使用textarea ref
    const textarea = getTextarea()
    if (!textarea) return
    
    // 获取当前选择范围或光标位置
    const startPos = textarea.selectionStart
    const endPos = textarea.selectionEnd
    
    // 插入文本
    const currentValue = message.value || ''
    chatStore.setInputMessage(currentValue.substring(0, startPos) + text + currentValue.substring(endPos))
    
    // 更新光标位置到插入文本之后
    nextTick(() => {
      textarea.selectionStart = textarea.selectionEnd = startPos + text.length
      textarea.focus()
    })
    return
  }
  
  // 使用jQuery插件的方式处理
  const $textarea = getJQueryTextarea()
  if ($textarea) {
    const pos = $textarea.caret('pos')
    chatStore.setInputMessage(
      message.value.substring(0, pos) + 
      text + 
      message.value.substring(pos)
    )
    
    nextTick(() => {
      const newCursorPos = pos + text.length
      $textarea.caret('pos', newCursorPos)
      inputEl.focus()
    })
  }
}

// 在提及弹出窗口显示时刷新数据
watch(popoverVisible, async (newVal) => {
  if (newVal === true) {
    // 重置导航路径
    menuPath.value = []
    await refreshMenuData()
  }
})

// 添加更新已选提及标题的函数
const updateSelectedMentionsTitles = () => {
  if (!editor) return
  
  // 1. 更新普通提及标签
  if (selectedMentions.value.length > 0) {
    // 遍历所有已选提及，更新其标题
    selectedMentions.value.forEach((mention, index) => {
      // 更新章节标题
      if (mention.type === 'chapter' && mention.originalItem?.data?.chapterId) {
        const chapterId = mention.originalItem.data.chapterId
        // 在editor.chapters中查找该章节
        const chapter = editor.chapters.find(c => String(c.chapterId) === String(chapterId))
        
        if (chapter && chapter.title !== mention.text) {
          // 更新标题
          mention.text = chapter.title
          // 同时更新原始项目
          if (mention.originalItem) {
            mention.originalItem.title = chapter.title
            if (mention.originalItem.data) {
              mention.originalItem.data.title = chapter.title
            }
          }
        }
      }
    })
  }
  
  // 2. 更新默认章节引用
  if (defaultChapterMention.value && defaultChapterMention.value.originalItem?.data?.chapterId) {
    const chapterId = defaultChapterMention.value.originalItem.data.chapterId
    // 在editor.chapters中查找该章节
    const chapter = editor.chapters.find(c => String(c.chapterId) === String(chapterId))
    
    if (chapter && chapter.title !== defaultChapterMention.value.text) {
      // 更新标题
      defaultChapterMention.value.text = chapter.title
      
      // 同时更新原始项目
      if (defaultChapterMention.value.originalItem) {
        if (defaultChapterMention.value.originalItem.data) {
          defaultChapterMention.value.originalItem.data.title = chapter.title
        }
      }
    }
  }
}

// 监听编辑模式的变化
watch(() => props.isEditing, (isEditing, prevIsEditing) => {
  if (isEditing) {
    // 进入编辑模式时初始化编辑消息
    editingMessage.value = props.initialMessage || ''
  }
})

// 监听编辑器数据变化
watch(() => [
  editor.referenceIndices?.chapterIndices?.length, 
  editor.characters?.length,
  // 监听章节数组，捕获标题变化
  editor.chapters
], async () => {
  await refreshMenuData()
  // 更新已选提及的标题
  updateSelectedMentionsTitles()
}, { deep: true })

// 生命周期钩子
onMounted(async () => {
  await refreshMenuData()
  getJQueryTextarea() // 初始化jQuery对象
  document.addEventListener('click', handleGlobalClick)
  initDefaultChapterMention()
  const textarea = getTextarea()
  if (textarea) {
    textarea.addEventListener('compositionend', handleCompositionEnd)
  }
  
  // 如果是编辑模式且有初始消息，设置编辑模式的独立变量
  if (props.isEditing && props.initialMessage) {
    // 使用编辑模式下的独立变量，不影响 chatStore
    editingMessage.value = props.initialMessage
  } else if (!props.isEditing && props.initialMessage) {
    // 非编辑模式下才同步到 chatStore
    chatStore.setInputMessage(props.initialMessage)
  }
  
  // 如果有引用信息，恢复引用
  if (props.isEditing && props.references) {
    restoreReferences(props.references)
  }
})

onUnmounted(() => {
  document.removeEventListener('click', handleGlobalClick)
  
  const textarea = getTextarea()
  if (textarea) {
    textarea.removeEventListener('compositionend', handleCompositionEnd)
  }
})

// 暴露给父组件的方法 (更新为使用chatStore)
defineExpose({
  textareaRef,
  setMessage: (text) => {
    chatStore.setInputMessage(text)
  },
  getMessage: () => chatStore.getInputMessage(),
  focus: () => {
    textareaRef.value?.$el.querySelector('textarea')?.focus()
  },
  // 添加获取当前选中提及的方法
  getSelectedMentions: () => getSelectedMentions()
})

// 处理文本框输入
const handleInput = () => {
  const $textarea = getJQueryTextarea()
  if (!$textarea) return
  
  const pos = $textarea.caret('pos')
  const text = currentText.value
  
  console.log('处理输入:', { '编辑模式': props.isEditing, '光标位置': pos, '文本长度': text.length })
  
  // 检查当前位置的前一个字符是否为@
  if (pos > 0 && text[pos-1] === '@') {
    if (indexStore.isMobile) {
      const textarea = getTextarea()
      if (textarea) {
        textarea.blur()
        setTimeout(() => {
          textarea.focus()
          $textarea.caret('pos', pos)
          checkAtMention(pos, text)
        }, 10)
        return
      }
    }
  }
  checkAtMention(pos, text)
}

// 分离出检查@提及的逻辑
const checkAtMention = (pos, text) => {
  console.log('执行 checkAtMention:', { pos, textLength: text?.length, '编辑模式': props.isEditing })
  
  // 防止空文本或无效位置
  if (!text || pos === undefined || pos <= 0) {
    return
  }
  
  const atPos = text.lastIndexOf('@', pos - 1)
  console.log('找到@符号位置:', atPos)
  
  // 检查@是否有效：@后面没有空格直到光标位置
  if (atPos !== -1 && !text.substring(atPos, pos).includes(' ')) {
    currentMention.value = text.substring(atPos + 1, pos)
    lastAtPos.value = atPos
    menuPath.value = []
    if (filteredMenuItems.value.length > 0) {
      activeIndex.value = 0
    }
    
    console.log('显示@提及弹出框:', { 
      '当前提及': currentMention.value, 
      '最后@位置': lastAtPos.value, 
      '菜单项数量': filteredMenuItems.value?.length || 0 
    })
    
    popoverVisible.value = true
    
    // 更新虚拟引用位置
    const textarea = getTextarea()
    if (textarea) {
      const position = getCaretCoordinates(textarea, atPos)
      Object.assign(virtualRef, position)
      
      // 强制更新弹出框位置
      nextTick(() => {
        if (popoverRef.value && typeof popoverRef.value.updatePopper === 'function') {
          popoverRef.value.updatePopper()
        }
      })
    }
  } else {
    if (popoverVisible.value) {
      console.log('隐藏@提及弹出框')
      popoverVisible.value = false
    }
  }
}

// 添加一个监听输入事件的处理程序
const handleCompositionEnd = () => {
  // 输入法完成输入后，检查是否有@提及
  nextTick(() => {
    const $textarea = getJQueryTextarea()
    if (!$textarea) return
    
    const pos = $textarea.caret('pos')
    const text = message.value
    checkAtMention(pos, text)
  })
}

// 监听键盘事件，特别处理@字符
const handleKeydown = (e) => {
  // 支持Escape键取消编辑
  if (e.key === 'Escape' && props.isEditing) {
    emit('cancel-edit')
    // 清空输入框消息
    chatStore.clearInputMessage()
    e.preventDefault()
    return
  }
  
  // 如果是enter且没有弹出框，则发送消息
  if (e.key === 'Enter' && !e.shiftKey && !popoverVisible.value) {
    handleSend()
    e.preventDefault()
    return
  }
  
  // 特别处理@字符输入 - 检测到@符号时强制结束输入状态
  if (e.key === '@' && indexStore.isMobile) {
    // 由于键盘事件是在输入之前触发的，我们需要在输入后检查
    nextTick(() => {
      const $textarea = getJQueryTextarea()
      if (!$textarea) return
      
      const pos = $textarea.caret('pos')
      const text = message.value
      
      // 强制检查@提及
      checkAtMention(pos, text)
    })
  }
  
  if (!popoverVisible.value) return
  
  switch (e.key) {
    case 'Escape':
      // 如果在子菜单中，返回上一级
      if (menuPath.value.length > 0) {
        goBack()
      } else {
        // 只有在根菜单时才隐藏弹窗
        hidePopover()
      }
      e.preventDefault()
      break
    case 'ArrowDown':
      if (filteredMenuItems.value.length > 0) {
        activeIndex.value = (activeIndex.value + 1) % filteredMenuItems.value.length
        scrollActiveItemIntoView()
        e.preventDefault()
      }
      break
    case 'ArrowUp':
      if (filteredMenuItems.value.length > 0) {
        activeIndex.value = (activeIndex.value - 1 + filteredMenuItems.value.length) % filteredMenuItems.value.length
        scrollActiveItemIntoView()
        e.preventDefault()
      }
      break
    case 'Enter':
      if (filteredMenuItems.value.length > 0) {
        const item = filteredMenuItems.value[activeIndex.value]
        selectMenuItem(item)
        e.preventDefault()
      } else {
        // 如果没有匹配项，按回车关闭弹窗
        hidePopover()
      }
      break
  }
}

// 滚动当前选中项到可视区域
const scrollActiveItemIntoView = () => {
  nextTick(() => {
    const popperEl = popoverRef.value?.popperRef?.contentRef
    if (!popperEl) return
    
    const listEl = popperEl.querySelector('.mention-list')
    const activeItemEl = popperEl.querySelector('.menu-item.active')
    
    if (listEl && activeItemEl) {
      // 获取容器和当前选中项的位置信息
      const containerRect = listEl.getBoundingClientRect()
      const activeItemRect = activeItemEl.getBoundingClientRect()
      
      // 检查当前选中项是否在可视区域内
      const isInView = (
        activeItemRect.top >= containerRect.top &&
        activeItemRect.bottom <= containerRect.bottom
      )
      
      // 如果不在可视区域，则滚动到可见位置
      if (!isInView) {
        // 如果在可视区域上方，滚动到顶部
        if (activeItemRect.top < containerRect.top) {
          listEl.scrollTop -= (containerRect.top - activeItemRect.top + 5)
        } 
        // 如果在可视区域下方，滚动到底部
        else if (activeItemRect.bottom > containerRect.bottom) {
          listEl.scrollTop += (activeItemRect.bottom - containerRect.bottom + 5)
        }
      }
    }
  })
}

// 选择菜单项
const selectMenuItem = (item) => {
  if (!item) return
  
  // 处理批量引用
  if (item.data?.type === 'batch') {
    handleBatchReference(item)
    return
  }
  
  if (item.children && item.children.length > 0) {
    // 如果有子项，打开子菜单
    menuPath.value.push({
      id: item.id,
      title: item.title || item.name
    })
    activeIndex.value = 0
    // 重置警告状态
    showUnindexedWarning.value = false
  } else {
    // 检查是否是未索引的章节
    if (item.data?.type === 'chapter' && !item.indexed) {
      // 显示警告提示，但不阻止用户操作
      showUnindexedWarning.value = true
    } else {
      // 其他情况，重置警告
      showUnindexedWarning.value = false
    }
    
    // 直接插入提及
    insertMention(item)
  }
}

// 返回上级菜单
const goBack = () => {
  if (menuPath.value.length > 0) {
    menuPath.value.pop()
    activeIndex.value = 0
  }
}

// 插入提及内容到文本
const insertMention = (item) => {
  if (lastAtPos.value === -1) return
  
  const $textarea = getJQueryTextarea()
  if (!$textarea) return
  
  const pos = $textarea.caret('pos')
  const textarea = getTextarea()
  // 根据项目类型获取显示文本
  let displayText = ''
  if (item.data?.type === 'chart') {
    displayText = item.data.chartTypeName
  } else {
    displayText = item.title || item.name
  }
  
  // 添加到选中提及数组，增强章节的显示信息
  const mentionData = {
    id: item.id,
    text: displayText,
    type: item.data?.type || (item.id?.startsWith('chapter') ? 'chapter' : item.id?.startsWith('chart') ? 'chart' : 'character'),
    originalItem: item,
    // 添加额外显示信息，帮助区分重名章节
    displayExtra: item.data?.type === 'chapter' ? 
      `(ID:${item.data.chapterId})` : ''
  }
  
  // 检查是否已存在此提及（防止重复）
  const existingIndex = selectedMentions.value.findIndex(m => 
    m.id === mentionData.id && m.type === mentionData.type
  )
  
  if (existingIndex === -1) {
    console.log('添加新提及:', mentionData)
    selectedMentions.value.push(mentionData)
  }
  
  // 更新输入框文本（修复bug：使用currentText）
  const newText = currentText.value.substring(0, lastAtPos.value) + 
    '@' + displayText + ' ' + 
    currentText.value.substring(pos)
  currentText.value = newText
  
  nextTick(() => {
    const newCursorPos = lastAtPos.value + displayText.length + 2 // @ + 文本 + 空格
    $textarea.caret('pos', newCursorPos)
    textarea.focus()
    hidePopover()
  })
}

// 处理全局点击事件
const handleGlobalClick = (e) => {
  // 编辑模式下的特殊处理
  if (props.isEditing) {
    // 在编辑模式下，只处理弹出框的可见性，不清空消息
    if (popoverVisible.value) {
      const popperEl = popoverRef.value?.popperRef?.contentRef
      const textareaEl = textareaRef.value?.$el
      
      if (popperEl && textareaEl && 
          !popperEl.contains(e.target) && 
          !textareaEl.contains(e.target)) {
        hidePopover()
      }
    }
    return
  }
  
  // 非编辑模式下的正常处理
  if (!popoverVisible.value) return
  
  const popperEl = popoverRef.value?.popperRef?.contentRef
  const textareaEl = textareaRef.value?.$el
  
  if (popperEl && textareaEl && 
      !popperEl.contains(e.target) && 
      !textareaEl.contains(e.target)) {
    hidePopover()
  }
}

// 隐藏弹出框
const hidePopover = () => {
  if (popoverVisible.value) {
    popoverVisible.value = false
    // 重置当前提及和位置
    currentMention.value = ''
    lastAtPos.value = -1
  }
}

// 更新弹出框位置
const updatePopoverPosition = () => {
  nextTick(() => {
    // 获取当前活动的输入框
    const textarea = getTextarea()
    if (!textarea) return
    
    // 获取输入框光标位置
    const $textarea = getJQueryTextarea()
    if (!$textarea || typeof $textarea.caret !== 'function') return
    
    const pos = $textarea.caret('pos')
    const text = props.isEditing ? editingMessage.value : message.value
    
    // 如果有有效的@位置，更新虚拟引用位置
    if (lastAtPos.value >= 0 && lastAtPos.value < text.length) {
      const position = getCaretCoordinates(textarea, lastAtPos.value)
      Object.assign(virtualRef, position)
      
      // 强制更新弹出框位置
      if (popoverRef.value && typeof popoverRef.value.updatePopper === 'function') {
        popoverRef.value.updatePopper()
      }
    }
  })
}

// 修改removeMention方法，添加检查是否需要继续显示警告
const removeMention = (index) => {
  // 只从数组中移除标签，不修改文本框内容
  selectedMentions.value.splice(index, 1)
  
  // 检查剩余提及中是否还有未索引章节
  checkUnindexedChapter()
}

// 添加一个检查未索引章节的函数
const checkUnindexedChapter = () => {
  // 默认设为false
  showUnindexedWarning.value = false
  
  // 检查是否有任何未索引章节的提及
  for (const mention of selectedMentions.value) {
    if (mention.type === 'chapter' && mention.originalItem && !mention.originalItem.indexed) {
      showUnindexedWarning.value = true
      return
    }
  }
}

// 修改监听文本变化的函数，添加未索引检查
watch(currentText, (newText) => {
  // 检查每个已选提及是否仍在文本中
  selectedMentions.value = selectedMentions.value.filter(mention => {
    const mentionText = `@${mention.text}`
    return newText.includes(mentionText)
  })
  
  // 文本变化后检查是否还有未索引章节
  checkUnindexedChapter()
}, { deep: true })

// 初始化默认章节引用
const initDefaultChapterMention = () => {
  // 获取当前章节信息
  const currentChapterId = editorStore.currentChapterId
  const novelId = editorStore.novelId
  
  if (!currentChapterId || !novelId) {
    defaultChapterMention.value = null
    return
  }
  
  // 查找当前章节
  const currentChapter = editorStore.referenceIndices.chapterIndices.find(
    ch => ch.chapterId === currentChapterId && ch.novelId === novelId
  )
  
  if (!currentChapter) {
    defaultChapterMention.value = null
    return
  }
  
  // 设置默认章节引用
  defaultChapterMention.value = {
    type: 'chapter',
    text: currentChapter.title,
    originalItem: {
      data: {
        type: 'chapter',
        chapterId: currentChapterId,
        novelId: novelId,
        title: currentChapter.title,
        indexed: currentChapter.indexed
      }
    },
    isDefault: true // 标记为默认引用
  }
}

// 移除默认章节引用
const removeDefaultMention = () => {
  defaultChapterMention.value = null
}

// 检查是否已手动提及当前章节
const checkManualMentionOfCurrentChapter = () => {
  if (!defaultChapterMention.value) return false
  
  return selectedMentions.value.some(mention => 
    mention.type === 'chapter' && 
    mention.originalItem?.data?.chapterId === defaultChapterMention.value.originalItem.data.chapterId
  )
}

// 添加计算属性，过滤掉与默认章节相同的引用
const filteredSelectedMentions = computed(() => {
  if (!defaultChapterMention.value) return selectedMentions.value;
  
  return selectedMentions.value.filter(mention => {
    // 如果不是章节引用，直接保留
    if (mention.type !== 'chapter') return true;
    
    // 如果是章节引用，但与默认章节不同，则保留
    const defaultChapterId = defaultChapterMention.value.originalItem?.data?.chapterId;
    const mentionChapterId = mention.originalItem?.data?.chapterId;
    
    return defaultChapterId !== mentionChapterId;
  });
});

// 处理批量引用
const handleBatchReference = (item) => {
  const { subtype, title } = item.data
  
  // 检查是否已存在相同类型的批量引用
  const existingBatchIndex = batchMentions.value.findIndex(b => b.subtype === subtype)
  if (existingBatchIndex >= 0) {
    // 已存在，不重复添加
    hidePopover()
    return
  }
  
  // 收集要批量引用的项
  let items = []
  let count = 0
  
  if (subtype === 'chapters') {
    const chapters = editorStore.referenceIndices.chapterIndices || []
    count = chapters.length
    items = chapters.map(chapter => ({
      type: 'chapter',
      chapterId: chapter.chapterId,
      novelId: chapter.novelId,
      title: chapter.title
    }))
  } else if (subtype === 'characters') {
    const characters = editorStore.characters || []
    count = characters.length
    items = characters.map(character => ({
      type: 'character',
      characterId: character.characterId,
      name: character.name
    }))
  }
  
  // 添加批量引用
  const displayText = title || (subtype === 'chapters' ? '所有文章' : '所有角色')

  const alreadyBatch = existingBatchIndex >= 0

  // 仅首次添加标签/items
  if (!alreadyBatch && count > 0) {
    batchMentions.value.push({
      subtype,
      title: displayText,
      count,
      items
    })

    // 移除已单独添加的相关引用
    if (subtype === 'chapters') {
      selectedMentions.value = selectedMentions.value.filter(m => m.type !== 'chapter')
    } else if (subtype === 'characters') {
      selectedMentions.value = selectedMentions.value.filter(m => m.type !== 'character')
    }
  }

  /* ---- 文本插入：复用 insertMention 逻辑 ---- */
  const $textarea = getJQueryTextarea()
  if ($textarea && lastAtPos.value !== -1) {
    const pos = $textarea.caret('pos')
    const insertText = '@' + displayText + ' '
    currentText.value = currentText.value.substring(0, lastAtPos.value) +
                        insertText +
                        currentText.value.substring(pos)
    nextTick(() => {
      const newCursor = lastAtPos.value + insertText.length
      $textarea.caret('pos', newCursor)
      getTextarea()?.focus()
    })
  }
  /* ----------------------------------------- */
  
  hidePopover()
}

// 移除批量引用
const removeBatchMention = (index) => {
  batchMentions.value.splice(index, 1)
}

// 修改getSelectedMentions方法
const getSelectedMentions = () => {
  let allMentions = []
  
  // 添加默认章节引用
  if (defaultChapterMention.value) {
    allMentions.push(defaultChapterMention.value)
  }
  
  // 添加所有单个引用
  allMentions = allMentions.concat(filteredSingleMentions.value)
  
  // 处理批量引用，将批量引用展开为单个引用
  for (const batch of batchMentions.value) {
    if (batch.items && batch.items.length > 0) {
      for (const item of batch.items) {
        // 构造与单个引用相同格式的对象
        if (item.type === 'chapter') {
          allMentions.push({
            type: 'chapter',
            text: item.title,
            originalItem: {
              data: {
                type: 'chapter',
                chapterId: item.chapterId,
                novelId: item.novelId,
                title: item.title
              }
            }
          })
        } else if (item.type === 'character') {
          allMentions.push({
            type: 'character',
            text: item.name,
            originalItem: {
              data: {
                type: 'character',
                characterId: item.characterId,
                name: item.name
              }
            }
          })
        }
      }
    }
  }
  
  return allMentions
}

// 监听章节变化
watch(() => editorStore.currentChapterId, (newChapterId, oldChapterId) => {
  if (newChapterId === oldChapterId) return
  
  // 检查是否手动提及了之前的章节
  hasManuallyMentionedDefaultChapter.value = checkManualMentionOfCurrentChapter()
  
  // 如果没有手动提及，则移除旧的默认章节引用
  if (!hasManuallyMentionedDefaultChapter.value && defaultChapterMention.value) {
    defaultChapterMention.value = null
  }
  
  // 初始化新的默认章节引用
  initDefaultChapterMention()
}, { immediate: true })

// 修改恢复引用的方法，添加引用文本到输入框
const restoreReferences = (references) => {
  if (!references) return;
  
  console.log('恢复引用信息:', references);
  
  // 清空当前已选择的提及
  selectedMentions.value = [];
  batchMentions.value = [];
  
  // 保存将要添加到输入框的引用文本
  let mentionTexts = [];
  
  // 处理章节引用
  if (references.chapters && references.chapters.length > 0) {
    references.chapters.forEach(chapter => {
      const chapterTitle = chapter.title || `章节-${chapter.chapterId}`;
      // 构造与选择提及相同格式的对象
      selectedMentions.value.push({
        id: `chapter-${chapter.chapterId}`,
        text: chapterTitle,
        type: 'chapter',
        originalItem: {
          data: {
            type: 'chapter',
            chapterId: chapter.chapterId,
            novelId: chapter.novelId,
            title: chapterTitle
          }
        }
      });
      
      // 添加到引用文本列表
      mentionTexts.push(`@${chapterTitle}`);
    });
  }
  
  // 处理角色引用
  if (references.characters && references.characters.length > 0) {
    references.characters.forEach(character => {
      const characterName = character.name || `角色-${character.characterId}`;
      // 构造与选择提及相同格式的对象
      selectedMentions.value.push({
        id: `character-${character.characterId}`,
        text: characterName,
        type: 'character',
        originalItem: {
          data: {
            type: 'character',
            characterId: character.characterId,
            name: characterName
          }
        }
      });
      
      // 添加到引用文本列表
      mentionTexts.push(`@${characterName}`);
    });
  }
  
  // 处理图表引用
  if (references.charts && references.charts.length > 0) {
    references.charts.forEach(chart => {
      const chartTypeName = chart.chartTypeName || `图表-${chart.chartId}`;
      // 构造与选择提及相同格式的对象
      selectedMentions.value.push({
        id: `chart-${chart.chartId}`,
        text: chartTypeName,
        type: 'chart',
        originalItem: {
          data: {
            type: 'chart',
            chartId: chart.chartId,
            chartTypeName: chartTypeName
          }
        }
      });
      
      // 添加到引用文本列表
      mentionTexts.push(`@${chartTypeName}`);
    });
  }
  
  // 确保当前有消息文本
  let currentMessage = message.value || '';
  
  // 只有当useRawContent为false时，才修改消息内容
  if (!props.useRawContent && mentionTexts.length > 0) {
    // 如果当前消息开头已有引用，不重复添加
    const mentionTextString = mentionTexts.join(' ') + ' ';
    if (!currentMessage.startsWith(mentionTextString)) {
      // 在当前消息前添加引用文本
      currentMessage = mentionTextString + currentMessage;
      chatStore.setInputMessage(currentMessage);
    }
  }
  
  // 检查未索引章节
  checkUnindexedChapter();
};

// 添加authStore
const authStore = useAuthStore()

// 添加计算属性检查是否显示额度用完提示
const showQuotaWarning = computed(() => {
  const userInfo = authStore.userInfo
  if (!userInfo) return false
  
  // 只有会员(非free)且额度为0时才显示提示
  return userInfo.subscriptionPlan !== 'free' && 
         userInfo.llmQuota === 0
})

// 计算对话长度是否超出限制
const showConversationLengthWarning = computed(() => {
  return chatStore.isConversationTooLong
})

// 格式化字符数量的显示
const formatCharCount = (count) => {
  return count.toLocaleString()
}

// 计算超出限制的百分比
const exceedPercentage = computed(() => {
  if (!chatStore.isConversationTooLong) return 0;
  
  const exceedRatio = chatStore.totalConversationLength / chatStore.MAX_CONVERSATION_LENGTH;
  return Math.floor((exceedRatio - 1) * 100);
})

// 处理创建新对话按钮点击
const handleCreateNewChat = async () => {
  await chatStore.createAndSwitchGroup()
}
</script>

<style scoped>
/* Remove ElInput specific styles */
/* 
:deep(.el-textarea__inner) {
  border: none;
  background: transparent;
}

:deep(.dark-textarea > .el-textarea__inner) {
  color: #ffffff !important;
}

:deep(.dark .el-textarea__inner) {
  border: none;
  background: transparent;
}

:deep(.el-textarea__inner:focus) {
  box-shadow: none;
}

:deep(.el-textarea) {
  --el-input-border-color: transparent;
  --el-input-hover-border-color: transparent;
  --el-input-focus-border-color: transparent;
}
*/

/* Add styles for a-textarea */
.chat-textarea {
  border: none !important;
  background-color: transparent !important;
  box-shadow: none !important;
  resize: none !important; /* Ensure no resize handle */
}

.chat-textarea:focus {
  border-color: transparent !important; /* Ensure no focus border */
  box-shadow: none !important;
}

/* 暗黑模式下的文本输入框样式 */
.dark-textarea {
  color: #ffffff !important;
}

/* 添加暗黑模式下的placeholder样式 */
.dark-textarea::placeholder {
  color: rgba(255, 255, 255, 0.45) !important;
}

/* 为Ant Design组件添加深度选择器修改内部样式 */
:deep(.dark-textarea) textarea::placeholder {
  color: rgba(255, 255, 255, 0.45) !important;
}

/* @提及样式 - 优化高度和布局 */
.mention-list {
  max-height: 280px;
  overflow-y: auto;
}

.menu-item {
  padding: 6px 12px; /* 减小内边距 */
  display: flex;
  align-items: center;
  justify-content: space-between;
  cursor: pointer;
  border-bottom: 1px solid #f0f0f0;
  font-size: 13px; /* 稍微减小字体 */
  line-height: 1.4; /* 减小行高 */
}

.menu-item:last-child {
  border-bottom: none;
}

.menu-item:hover,
.menu-item.active {
  background-color: #f5f7fa;
}

.menu-item-content {
  display: flex;
  align-items: center;
  flex: 1;
}

.avatar {
  margin-right: 8px;
  width: 20px !important; /* 减小头像尺寸 */
  height: 20px !important;
}

.icon-text {
  margin-right: 8px;
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.arrow-text {
  color: #c0c4cc;
  font-weight: bold;
  font-size: 12px; /* 减小箭头字体 */
}

.no-result {
  padding: 8px;
  text-align: center;
  color: #909399;
  font-size: 13px;
}

:deep(.mention-popover) {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  border-radius: 4px;
  border: none;
  overflow: hidden;
}

/* 添加提及标签样式 */
.mentions-container {
  min-height: 26px;
}

.mention-tag {
  font-size: 0.75rem;
  border-radius: 0.375rem;
  display: flex;
  align-items: center;
  transition: all 0.2s;
}

.mention-tag:hover {
  filter: brightness(0.95);
}

.mention-icon {
  font-size: 0.875rem;
  margin-right: 2px;
}

.delete-icon {
  color: #909399;
  font-size: 0.875rem;
  cursor: pointer;
}

/* 未索引警告样式 */
.unindexed-warning {
  border-radius: 4px;
  font-size: 12px;
  line-height: 1.2;
}

/* 额度用完警告样式 */
.quota-warning {
  border-radius: 4px;
  font-size: 12px;
  line-height: 1.2;
}

/* 暗黑模式下的额度警告样式 - 修复选择器 */
:deep(.dark .quota-warning),
html.dark .quota-warning {
  background-color: rgba(75, 85, 99, 0.2);
  color: #9ca3af;
  border-color: rgba(75, 85, 99, 0.3);
}

/* 添加未索引章节的样式 */
.menu-item.not-indexed {
  color: #909399; /* 灰色文字 */
}

.menu-item.not-indexed:hover,
.menu-item.not-indexed.active {
  background-color: #f5f7fa;
  color: #606266; /* 悬停时稍深一点的灰色 */
}

/* 可以添加一个小图标或标记来额外提示未索引状态 */
.menu-item.not-indexed::after {
  content: "未索引";
  font-size: 0.7em;
  color: #F56C6C;
  margin-left: 4px;
  padding: 0 4px;
  border-radius: 2px;
}

/* 添加默认引用的特殊样式 */
.mention-tag.bg-purple-100 {
  border: 1px solid #d6bcfa; /* 改为实线边框 */
}

/* 添加批量引用的特殊样式 */
.mention-tag span.text-gray-500 {
  font-style: italic;
}

/* 添加暗黑模式输入框样式 */
.dark-mode-input {
  background-color: transparent !important;
}

:deep(.dark-mode-input) textarea {
  color: #f3f4f6 !important;
  background-color: transparent !important;
}

:deep(.dark-mode-input) textarea::placeholder {
  color: rgba(209, 213, 219, 0.5) !important;
}

/* 拖拽状态样式 */
.drag-over {
  border: 2px dashed #9CA3AF !important;
  background-color: rgba(156, 163, 175, 0.05);
  transition: all 0.2s ease-in-out;
}

/* 添加对话过长警告的样式 */
.conversation-length-warning {
  animation: pulse-warning 2s infinite alternate;
}

@keyframes pulse-warning {
  0% {
    opacity: 0.9;
  }
  100% {
    opacity: 1;
    box-shadow: 0 0 0 1px rgba(156, 163, 175, 0.2);
  }
}

/* 适配暗黑模式的对话过长警告 */
:deep(.dark) .conversation-length-warning,
html.dark .conversation-length-warning {
  box-shadow: 0 0 0 1px rgba(107, 114, 128, 0.2);
}
</style>
