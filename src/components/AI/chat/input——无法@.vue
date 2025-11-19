<template>
  <div class="border-t mr-4 border-gray-100 dark:border-gray-700 ">
    <!-- 修改提及标签显示区域，限制最多显示2行 -->
    <div class="relative">
      <!-- 添加数量提示，当有较多标签时显示 -->
      <div v-if="totalMentionsCount > 6" class="absolute right-0 top-0 bg-gray-100 text-xs px-1.5 py-0.5 rounded-md text-gray-600" style="z-index: 1;">
        共 {{ totalMentionsCount }} 项
      </div>
      <div class="mentions-container mb-2 flex flex-wrap gap-1" style="max-height: 4.5rem; overflow: hidden;">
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
      <div v-for="(mention, index) in filteredSelectedMentions" 
           :key="index" 
           class="mention-tag px-2 py-1 text-xs rounded-md flex items-center gap-1"
           :class="mention.type === 'chapter' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'">
        <span v-if="mention.type === 'chapter'" class="mention-icon">
          <Icon icon="tabler:file-text" class="w-3.5 h-3.5" />
        </span>
        <span v-else class="mention-icon">
          <Icon icon="tabler:user" class="w-3.5 h-3.5" />
        </span>
        <span>{{ mention.text }}</span>
        <span v-if="mention.displayExtra" class="text-xs text-gray-500 ml-1">{{ mention.displayExtra }}</span>
        <span class="delete-icon ml-1 cursor-pointer" @click="removeMention(index)">×</span>
      </div>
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
          <span>快速对话已用完，将采用慢速请求</span>
        </div>
      </div>
      
      <!--  :maxlength="20000" -->
      <!-- 在编辑模式下使用单独的输入框 -->
      <a-textarea
        v-if="props.isEditing"
        v-model:value="editingMessage" 
        :rows="3"
        :autoSize="{ minRows: 2, maxRows: 7 }"
        placeholder="请输入消息,输入@可以唤起菜单..."
        :class="['flex-1 chat-textarea', isDark ? 'dark-textarea dark-mode-input' : '']" 
        @input="handleEditingInput"
        @keydown="handleKeydown"
        @scroll="hidePopover"
        @compositionend="handleCompositionEnd"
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
        @compositionend="handleCompositionEnd"
        ref="textareaRef"
      />
      
      <!-- 发送/停止按钮 -->
      <div class="absolute right-3 bottom-3 cursor-pointer" :class="indexStore.isMobile ? 'w-7 h-7' : 'w-5 h-5'">
        <!-- 加载中或响应中显示停止图标 (保留 SVG) -->
        <svg 
          v-if="loading || isResponding"
          @click="$emit('stop')" 
          viewBox="0 0 1024 1024" 
          :width="indexStore.isMobile ? 24 : 20" 
          :height="indexStore.isMobile ? 24 : 20" 
          class="hover:text-red-500 cursor-pointer transition-colors"
          fill="currentColor"
        >
          <path d="M256 256h512v512H256z"></path>
        </svg>
        
        <!-- 否则显示发送图标 -->
        <Icon 
          v-else
          icon="ic:round-send" 
          @click="handleSend"
          :width="indexStore.isMobile ? 24 : 20" 
          :height="indexStore.isMobile ? 24 : 20" 
        />
      </div>
      
      <!-- @提及弹出框 -->
      <el-popover
        ref="popoverRef"
        :visible="popoverVisible"
        placement="top-start"
        trigger="manual"
        :virtual-ref="virtualRef"
        virtual-triggering
        :width="200"
        popper-class="mention-popover"
        @hide="popoverVisible = false"
        @show="console.log('弹出框显示事件触发')"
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
                'not-indexed': item.data?.type === 'chapter' && item.indexed === false
              }
            ]" 
            @mousedown.prevent="selectMenuItem(item)"
            @mouseenter="activeIndex = index"
            @click.prevent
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

<script setup>
import { ref, reactive, computed, onMounted, onUnmounted, nextTick, watch } from 'vue'
import { Icon } from '@iconify/vue'
import $ from 'jquery'
import 'jquery.caret'
import { menuData, getIconChar, searchAllMenuItems, fetchMenuData } from './menuData'
import { ElPopover } from 'element-plus'
import { useChatStore } from '@/stores/chatStroe'
import { useEditorStore } from '@/stores/editorStore'
import { useIndexStore } from '@/stores/index'
import { useAuthStore } from '@/stores/authStore'
import { defineEmits, defineProps, defineExpose } from 'vue'

// 引入从源文件拆分出的可复用组件
import { getTextarea, getJQueryTextarea } from './utils/textareaUtils'
import { useDragDrop } from './composables/useDragDrop'
import { useChapterReference } from './composables/useChapterReference'
import { useMention } from './composables/useMention'
import { useMenuSearch } from './composables/useMenuSearch'

// 引入样式
import './styles/input.css'

// 定义props和emits
const props = defineProps({
  loading: { type: Boolean, default: false },
  isResponding: { type: Boolean, default: false },
  isEditing: { type: Boolean, default: false },
  initialMessage: { type: String, default: '' },
  references: { type: Object, default: null },
  useRawContent: { type: Boolean, default: false } // 添加一个标志，表示是否使用原始内容
})

const emit = defineEmits(['send', 'stop', 'cancel-edit'])

// 基础状态设置
const chatStore = useChatStore()
const editorStore = useEditorStore()
const indexStore = useIndexStore()
const editor = useEditorStore() // 冗余引用，为了兼容旧代码

// 创建message的计算属性来代替直接使用ref
const message = computed({
  get() {
    return chatStore.inputMessage
  },
  set(value) {
    chatStore.setInputMessage(value)
  }
})

// 引用相关状态
const selectedMentions = ref([])
const batchMentions = ref([])
const showUnindexedWarning = ref(false)
const textareaRef = ref(null)

// 添加 authStore
const authStore = useAuthStore()

// 编辑模式下的专用消息变量，不会与chatStore同步
const editingMessage = ref('')

// 编辑模式下的输入处理函数
const handleEditingInput = (e) => {
  // 不需要与 chatStore 同步，只需要处理提及相关逻辑
  originalHandleInput(e)
}

// @提及相关状态 - 先定义这些变量，再使用它们
const popoverVisible = ref(false)
const currentMention = ref('')
const lastAtPos = ref(-1)
const activeIndex = ref(0)
const menuPath = ref([])
const popoverRef = ref(null)

// 添加计算属性检查是否显示额度用完提示
const showQuotaWarning = computed(() => {
  const userInfo = authStore.userInfo
  if (!userInfo) return false
  
  // 只有会员(非free)且额度为0时才显示提示
  return userInfo.subscriptionPlan !== 'free' && 
         userInfo.llmQuota === 0
})

// 调试函数，监视关键状态变化
const debugState = () => {
  // 监视 popoverVisible 状态
  watch(() => popoverVisible.value, (newVal, oldVal) => {
    console.log('弹出框状态变化:', { newVal, oldVal })
  })
  
  // 监视 currentMention 状态
  watch(() => currentMention.value, (newVal) => {
    console.log('当前提及文本变化:', newVal)
    console.log('过滤菜单项:', filteredMenuItems.value)
  })
}

// 添加暗色模式检测
const isDark = ref(false)

// 添加动态菜单数据
const dynamicMenuData = ref(menuData)

// 检查未索引章节的函数 - 必须在 useMention 调用前定义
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

// 使用菜单搜索组件 - 必须在 debugState 调用前定义
const { filteredMenuItems } = useMenuSearch({
  dynamicMenuData,
  currentMention,
  menuPath,
  searchAllMenuItems
})

// 使用@提及功能组件 - 必须在使用这些函数前定义
const {
  handleInput: originalHandleInput,
  hidePopover,
  handleGlobalClick,
  insertMention: originalInsertMention,
  selectMenuItem,
  scrollActiveItemIntoView,
  handleCompositionEnd,
  handleKeydown: mentionHandleKeydown
} = useMention({
  // 使用一个计算属性来处理编辑和非编辑状态
  message: computed({
    get: () => props.isEditing ? editingMessage.value : message.value,
    set: (val) => {
      if (props.isEditing) {
        editingMessage.value = val
      } else {
        message.value = val
      }
    }
  }),
  selectedMentions,
  chatStore,
  editor,
  editorStore, // 添加 editorStore
  dynamicMenuData,
  getTextarea,
  getJQueryTextarea,
  checkUnindexedChapter,
  textareaRef,
  popoverVisible,
  currentMention,
  lastAtPos,
  activeIndex,
  menuPath,
  popoverRef,
  filteredMenuItems,
  batchMentions,
  indexStore
})

// 创建包装函数来处理输入事件
const handleInput = (e) => {
  // 调用原始的输入处理函数
  originalHandleInput(e)
}

// 全局点击处理包装，在编辑模式下特殊处理
const customHandleGlobalClick = (e) => {
  // 编辑模式下只处理提及弹出框，不清空消息
  if (props.isEditing) {
    // 如果点击的不是弹出框内部元素，则隐藏弹出框
    if (popoverVisible.value && !e.target.closest('.mention-popover')) {
      hidePopover()
    }
    return
  }
  
  // 非编辑模式下使用原来的处理函数
  handleGlobalClick(e)
}

// 创建包装函数来处理添加提及
const insertMention = (item) => {
  // 调用原始的添加提及函数
  originalInsertMention(item)
}

// 在这里调用 debugState，确保所有相关变量已定义
debugState()

// 监听编辑模式的变化
watch(() => props.isEditing, (isEditing, prevIsEditing) => {
  if (isEditing) {
    // 进入编辑模式时初始化临时消息
    editingMessage.value = props.initialMessage || ''
  }
})

// 监听 popoverVisible 状态变化
watch(() => popoverVisible.value, (newVal) => {
  if (newVal) {
    console.log('弹出框显示，触发位置更新');
    // 引用可见时强制更新位置
    nextTick(() => {
      if (popoverRef.value) {
        try {
          // 不同版本的 Element Plus 可能使用不同的方法名
          if (typeof popoverRef.value.updatePopper === 'function') {
            popoverRef.value.updatePopper();
          } else if (typeof popoverRef.value.update === 'function') {
            popoverRef.value.update();
          }
        } catch (e) {
          console.warn('更新弹出框位置时出错，这不影响功能:', e);
        }
      }
    });
  }
});

// 虚拟引用对象 - 用于@提及弹出框定位
const virtualRef = reactive({
  getBoundingClientRect: () => {
    try {
      // 强化版获取 textarea 元素
      let textarea = getTextarea();
      
      // 如果还是找不到，直接从 DOM 获取
      if (!textarea) {
        textarea = document.querySelector('.chat-textarea textarea') || 
                document.querySelector('textarea.chat-textarea') ||
                document.querySelector('.ant-input-textarea textarea');
      }
      
      if (!textarea) {
        console.error('无法找到textarea元素，使用固定位置');
        // 使用弹出框参考元素的位置或固定位置
        const inputArea = document.querySelector('.chat-textarea') || 
                        document.querySelector('.ant-input-textarea');
        if (inputArea) {
          const rect = inputArea.getBoundingClientRect();
          return { 
            top: rect.top + 30, 
            left: rect.left + 50, 
            bottom: rect.top + 50, 
            right: rect.left + 250,
            width: 200,
            height: 20
          };
        }
        return { top: 100, left: 100, bottom: 120, right: 300, width: 200, height: 20 };
      }
      
      let position = null;
      
      // 采用可靠的方式获取位置
      try {
        const $textarea = $(textarea);
        if ($textarea && typeof $textarea.caret === 'function') {
          position = $textarea.caret('offset');
          
          if (position && position.left && position.top) {
            console.log('使用 jQuery.caret 定位成功:', position);
            return {
              top: position.top,
              left: position.left,
              bottom: position.top + 20,
              right: position.left + 200,
              width: 200,
              height: 20
            };
          }
        }
      } catch (jqError) {
        console.warn('jQuery caret 定位失败:', jqError);
      }
      
      // 如果无法获取光标位置，则使用textarea的位置
      const textareaRect = textarea.getBoundingClientRect();
      console.log('使用元素位置 + 偏移量定位');
      
      return {
        top: textareaRect.top + 30, 
        left: textareaRect.left + 50,
        bottom: textareaRect.top + 50,
        right: textareaRect.left + 250,
        width: 200,
        height: 20
      };
    } catch (error) {
      console.error('获取虚拟引用矩形出错:', error);
      // 出错时返回默认值
      return { top: 100, left: 100, bottom: 120, right: 300, width: 200, height: 20 };
    }
  }
})

// 检查未索引章节的函数已在前面定义

// 使用拖拽功能组件
const {
  isDragOver,
  handleDragEnter,
  handleDragLeave,
  handleDragOver,
  handleDrop,
  addChapterMention,
  insertTextAtCursor
} = useDragDrop({
  message,
  selectedMentions,
  chatStore,
  editor,
  checkUnindexedChapter,
  getTextarea,
  getJQueryTextarea: () => getJQueryTextarea(textareaRef)
})

// 使用章节引用功能组件
const {
  defaultChapterMention,
  hasManuallyMentionedDefaultChapter,
  filteredSelectedMentions,
  initDefaultChapterMention,
  removeDefaultMention,
  checkManualMentionOfCurrentChapter,
  updateDefaultChapterTitle
} = useChapterReference({
  selectedMentions,
  editor,
  editorStore
})

// 已在前面定义了@提及相关状态和 filteredMenuItems
// 这里不需要重复定义

// 提及标签的总数量
const totalMentionsCount = computed(() => {
  let count = 0
  
  // 默认章节引用
  if (defaultChapterMention.value) count++
  
  // 批量引用
  count += batchMentions.value.length
  
  // 单个引用
  count += filteredSelectedMentions.value.length
  
  return count
})

// 增强版监视并更新 textareaRef
const setupTextareaUtils = () => {
  // 初始化全局 textareaRef
  window._textareaRef = textareaRef;
  console.log('初始化 textareaRef:', !!textareaRef);
  
  // 监视 textareaRef 变化，确保在组件加载后更新
  watch(textareaRef, (newVal) => {
    window._textareaRef = newVal;
    console.log('textareaRef 更新:', !!newVal);
    
    // 尝试获取真正的 textarea 元素
    nextTick(() => {
      try {
        const realTextarea = document.querySelector('.chat-textarea textarea');
        if (realTextarea) {
          // 将真正的 textarea 元素保存到全局变量
          window._realTextarea = realTextarea;
          console.log('找到真正的 textarea 元素:', realTextarea);
        }
      } catch (e) {
        console.error('尝试获取真正的 textarea 元素失败:', e);
      }
    });
  });
  
  // 添加监听器，用于键盘事件和直接绑定@符号检测
  onMounted(() => {
    nextTick(() => {
      try {
        // 尝试获取真正的 textarea 元素
        const realTextarea = document.querySelector('.chat-textarea textarea');
        if (realTextarea) {
          // 将真正的 textarea 元素保存到全局变量
          window._realTextarea = realTextarea;
          console.log('组件挂载后找到真正的 textarea 元素:', realTextarea);
          
          // 直接绑定事件
          realTextarea.addEventListener('input', (e) => {
            // 直接检测@符号
            const text = e.target.value;
            const pos = e.target.selectionStart;
            
            // 如果输入了@符号，设置弹出框可见
            if (pos > 0 && text[pos-1] === '@') {
              console.log('捕获到@符号输入 (DOM事件)');
              popoverVisible.value = true;
            }
          });
        }
      } catch (e) {
        console.error('组件挂载后绑定事件失败:', e);
      }
    });
  });
}

// 立即调用设置函数
setupTextareaUtils();

// 使用@提及功能组件已在前面定义

// 适配函数: handleKeydown包装
const handleKeydown = (e) => {
  // 添加控制台调试输出
  console.log('handleKeydown被触发', e.key)
  
  // 如果是@字符，添加额外调试信息
  if (e.key === '@') {
    console.log('检测到@输入')
    // 让浏览器先完成当前字符输入
    setTimeout(() => {
      const $textarea = getJQueryTextarea(textareaRef)
      if ($textarea) {
        const pos = $textarea.caret('pos')
        const text = message.value
        console.log('输入@后的状态:', { pos, text })
      }
    }, 0)
  }
  
  // 调用提及功能的按键处理
  mentionHandleKeydown(e, props, emit, handleSend)
}

// 发送消息
const handleSend = () => {
  // 根据编辑状态获取相应的消息内容
  const content = props.isEditing ? editingMessage.value.trim() : message.value.trim()
  if (!content || (props.loading || props.isResponding) && !props.isEditing) {
    return
  }
  
  // 获取当前选中的引用，直接传递原始引用数据
  const selectedMentionsData = getSelectedMentions()
  
  // 编辑模式下的处理
  if (props.isEditing) {
    // 只在发送时才将编辑消息同步到 chatStore
    emit('send', content, selectedMentionsData)
    return
  }
  
  emit('send', content)
  // 使用chatStore方法清空消息
  chatStore.clearInputMessage()
}

// 添加刷新菜单数据的函数
const refreshMenuData = async () => {
  try {
    const newMenuData = await fetchMenuData()
    dynamicMenuData.value = newMenuData
  } catch (error) {
    console.error('获取菜单数据失败:', error)
  }
}

// 修改removeMention方法，添加检查是否需要继续显示警告
const removeMention = (index) => {
  // 只从数组中移除标签，不修改文本框内容
  selectedMentions.value.splice(index, 1)
  
  // 检查剩余提及中是否还有未索引章节
  checkUnindexedChapter()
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
  allMentions = allMentions.concat(filteredSelectedMentions.value)
  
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

// 修改监听文本变化的函数，添加未索引检查
watch(message, (newText) => {
  // 检查每个已选提及是否仍在文本中
  selectedMentions.value = selectedMentions.value.filter(mention => {
    const mentionText = `@${mention.text}`
    return newText.includes(mentionText)
  })
  
  // 文本变化后检查是否还有未索引章节
  checkUnindexedChapter()
}, { deep: true })

// 在提及弹出窗口显示时刷新数据
watch(popoverVisible, async (newVal) => {
  if (newVal === true) {
    // 重置导航路径
    menuPath.value = []
    await refreshMenuData()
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
  updateDefaultChapterTitle()
}, { deep: true })

// 添加更新已选提及标题的函数
const updateSelectedMentionsTitles = () => {
  if (!editor) return
  
  // 遍历所有已选提及，更新其标题
  selectedMentions.value.forEach((mention) => {
    // 更新章节标题
    if (mention.type === 'chapter' && mention.originalItem?.data?.chapterId) {
      const chapterId = mention.originalItem.data.chapterId
      // 在editor.chapters中查找该章节
      const chapter = editor.chapters.find(c => String(c.chapterId) === String(chapterId))
      
      if (chapter && chapter.title !== mention.text) {
        // 更新标题
        mention.text = chapter.title
        // 同时更新原始项目
        if (mention.originalItem && mention.originalItem.data) {
          mention.originalItem.data.title = chapter.title
        }
      }
    }
  })
}

// 生命周期钩子
onMounted(async () => {
  await refreshMenuData()
  
  // 检查当前暗色模式状态
  isDark.value = document.documentElement.classList.contains('dark')
  
  // 监听主题变化
  const observer = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      if (mutation.attributeName === 'class') {
        isDark.value = document.documentElement.classList.contains('dark')
      }
    })
  })
  
  observer.observe(document.documentElement, { attributes: true })
  
  getJQueryTextarea(textareaRef) // 初始化jQuery对象
  document.addEventListener('click', customHandleGlobalClick)
  initDefaultChapterMention()
  
  const textarea = getTextarea(textareaRef)
  if (textarea) {
    textarea.addEventListener('compositionend', handleCompositionEnd)
  }
  
  // 如果是编辑模式且有初始消息，只设置临时编辑变量，不同步到 chatStore
  if (props.isEditing && props.initialMessage) {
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
  
  const textarea = getTextarea(textareaRef)
  if (textarea) {
    textarea.removeEventListener('compositionend', handleCompositionEnd)
  }
})

// 修改恢复引用的方法，添加引用文本到输入框
const restoreReferences = (references) => {
  if (!references) return;
  
  // 清空当前已选择的提及
  selectedMentions.value = [];
  batchMentions.value = [];
  
  // 保存将要添加到输入框的引用文本
  let mentionTexts = [];
  
  // 处理章节引用
  if (references.chapters && references.chapters.length > 0) {
    references.chapters.forEach(chapter => {
      const chapterTitle = chapter.title || `章节-${chapter.chapterId}`;
      
      // 添加到选中提及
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
      
      // 添加@引用文本
      mentionTexts.push(`@${chapterTitle}`);
    });
  }
  
  // 处理角色引用
  if (references.characters && references.characters.length > 0) {
    references.characters.forEach(character => {
      const characterName = character.name || `角色-${character.characterId}`;
      
      // 添加到选中提及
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
      
      // 添加@引用文本
      mentionTexts.push(`@${characterName}`);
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

// 暴露给父组件的方法 (更新为使用chatStore)
defineExpose({
  textareaRef,
  setMessage: (text) => {
    chatStore.setInputMessage(text)
  },
  getMessage: () => message.value,
  focus: () => {
    textareaRef.value?.$el.querySelector('textarea')?.focus()
  },
  getSelectedMentions
})
</script>
