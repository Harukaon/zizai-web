<template>
  <div class="border-t mr-4 border-gray-100 dark:border-gray-700">
    <!-- 添加提及标签显示区域 -->
    <div class="mentions-container mb-2 flex flex-wrap gap-1">
      <!-- 显示数量指示器 -->
      <div v-if="validMentions.length > maxVisibleMentions" class="mention-counter px-2 py-1 text-xs rounded-md bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400">
        +{{ validMentions.length - maxVisibleMentions }} 更多
      </div>
      <!-- 单个引用标签 - 限制显示数量 -->
      <div v-for="(mention, index) in visibleMentions" 
           :key="index" 
           class="mention-tag px-2 py-1 text-xs rounded-md flex items-center gap-1"
           :class="getMentionTagClass(mention.dataType)">
        <span class="mention-icon">
          <Icon :icon="getMentionIcon(mention.dataType)" class="w-3.5 h-3.5" />
        </span>
        <span>{{ mention.label }}({{ mention.id }})</span>
        <span class="delete-icon ml-1 cursor-pointer" @click="removeMention(index)">×</span>
      </div>
    </div>
    
    <!-- Tiptap Editor -->
    <div
      class="relative border border-gray-200 dark:border-gray-600 rounded-lg pb-[30px] pt-2 px-2 transition-colors"
      :class="{'drag-over': isDragOver}"
      @dragover.prevent="handleDragOver"
      @drop.prevent="handleDrop"
      @dragenter.prevent="handleDragEnter"
      @dragleave.prevent="handleDragLeave"
    >
      <!-- Error Message Area -->
      <div v-if="agentStore.hasError" class="error-message-warning py-1.5 px-3 mb-2 text-xs rounded-md bg-red-50 text-red-700 border border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800/50">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center min-w-0 flex-1">
            <Icon icon="tabler:alert-circle" class="mr-2 w-4 h-4 flex-shrink-0" />
            <span>抱歉，好像出现了一点故障，重新试一下吧</span>
          </div>
          <button @click="agentStore.clearError()" class="p-1 flex-shrink-0 hover:opacity-75">
            <Icon icon="tabler:x" class="w-4 h-4" />
          </button>
        </div>
      </div>

      <!-- Max Rounds Reached Warning -->
      <div v-if="agentStore.maxRoundsReached" class="max-rounds-warning py-1.5 px-3 mb-2 text-xs rounded-md bg-orange-50 text-orange-700 border border-orange-200 dark:bg-orange-900/20 dark:text-orange-400 dark:border-orange-800/50">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center min-w-0 flex-1">
            <Icon icon="tabler:refresh-alert" class="mr-2 w-4 h-4 flex-shrink-0" />
            <span>当前工具调用次数到达上限，是否继续？</span>
          </div>
          <button @click="handleContinueConversation" class="px-3 py-1 text-xs bg-orange-500 text-white rounded hover:bg-orange-600 transition-colors flex-shrink-0">
            继续
          </button>
        </div>
      </div>

      <!-- Quoted Text Area -->
      <div v-if="selectedQuote" class="quoted-text-warning py-1.5 px-3 mb-2 text-xs rounded-md bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-900/50 dark:text-blue-400 dark:border-blue-800/50">
        <div class="flex items-start justify-between gap-2">
          <div class="flex items-start min-w-0 flex-1">
            <Icon icon="tabler:quote" class="mr-2 mt-0.5 w-4 h-4 flex-shrink-0" />
            <span class="quoted-text-content">{{ selectedQuote }}</span>
          </div>
          <button @click="agentStore.clearQuote()" class="p-1 -mr-1 -mt-1 text-blue-500 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 flex-shrink-0">
            <Icon icon="tabler:x" class="w-4 h-4" />
          </button>
        </div>
      </div>
      
      <!-- Warnings Area -->
      <div v-if="showConversationLengthWarning" class="conversation-length-warning py-1.5 px-3 mb-2 text-xs rounded-md bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-gray-700">
        <div class="flex items-center justify-between">
          <div class="flex items-center">
            <Icon icon="mdi:alert-circle-outline" class="mr-1 w-4 h-4 flex-shrink-0" />
            <span>当前聊天记录太长了 ({{ formatCharCount(agentStore.totalConversationLength) }}字)，可能降低AI效率并增加额度消耗</span>
          </div>
          <a-button type="link" size="small" class="text-gray-600 dark:text-gray-400 px-1.5 h-6 ml-2 flex-shrink-0" @click="handleCreateNewChat">
            新建对话
          </a-button>
        </div>
      </div>
      
      <!-- 大纲编辑界面提示 -->
      <div v-if="detailOutlineStore.isInOutlineWorkspace" class="outline-workspace-warning py-1.5 px-3 mb-2 text-xs rounded-md bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800/50">
        <div class="flex items-center">
          <Icon icon="tabler:info-circle" class="mr-1.5 w-4 h-4 flex-shrink-0" />
          <span>当前在大纲编辑界面，此输入框暂时不支持直接修改大纲，请使用聊天写作功能</span>
        </div>
      </div>
      <!-- 未选择提示词警告 - 已注释掉 
      <div v-if="showPromptWarning" class="prompt-warning py-1 px-2 mb-2 text-xs rounded-md bg-yellow-50 text-yellow-600 border border-yellow-200 dark:bg-yellow-900/50 dark:text-yellow-400 dark:border-yellow-800/50">
        <div class="flex items-center">
          <Icon icon="mdi:alert-outline" class="mr-1 w-3.5 h-3.5" />
          <span>未选择提示词，可能影响生成效果</span>
        </div>
      </div>
      -->
      <!-- <div v-if="showUnindexedWarning" class="unindexed-warning py-1 px-2 mb-2 text-xs rounded-md bg-yellow-50 text-yellow-600 border border-yellow-200 dark:bg-yellow-900/50 dark:text-yellow-400 dark:border-yellow-800/50">
        <div class="flex items-center">
            <Icon icon="mdi:alert-outline" class="mr-1 w-3.5 h-3.5" />
            <span>引用未索引的章节可能耗费额外额度</span>
        </div>
      </div> -->
      <!-- <div v-if="showQuotaWarning" class="quota-warning py-1 px-2 mb-2 text-xs rounded-md bg-gray-50 text-gray-500 border border-gray-200 dark:bg-gray-800 dark:text-gray-600 dark:border-gray-700">
        <div class="flex items-center">
          <Icon icon="mdi:clock-outline" class="mr-1 w-3.5 h-3.5" />
          <span>快速对话已用完，将进入正常请求,高峰期会进入排队</span>
        </div>
      </div>
       -->
      <editor-content :editor="editor" class="tiptap-editor" />

      <!-- Bottom Left Controls -->
      <div class="absolute left-3 bottom-3 flex items-center space-x-3">
        <!-- 原提示词下拉菜单和快速请求切换按钮已注释掉
        <a-dropdown :trigger="['click']" placement="topLeft">
        <div class="flex items-center px-2 h-5 rounded border border-gray-300 dark:border-gray-500 text-gray-500 dark:text-gray-400 text-xs cursor-pointer hover:border-gray-400 dark:hover:border-gray-400 transition-colors duration-200 max-w-[100px] overflow-hidden">
            <BookOutlined style="font-size: 12px" class="mr-1" />
          <span class="inline-block truncate max-w-[80px]">{{ getCurrentPromptTitle }}</span>
        </div>
          <template #overlay>
          <a-menu class="min-w-[220px] max-w-[260px] dark:bg-gray-800 dark:border-gray-700 model-dropdown overflow-hidden">
              <a-menu-item key="default" :class="{'ant-menu-item-selected': !selectedPromptId}" @click="selectPrompt(null)">
                <div class="text-xs text-gray-600 dark:text-gray-300">默认提示</div>
              </a-menu-item>
              <a-menu-item v-for="prompt in availablePrompts" :key="prompt.promptId" :class="{'ant-menu-item-selected': selectedPromptId === prompt.promptId}" @click="selectPrompt(prompt.promptId)">
                <div class="text-xs">
                <div class="font-medium text-gray-600 dark:text-gray-300 truncate max-w-[320px]">{{ prompt.title }}</div>
                <div v-if="prompt.description" class="text-gray-500 dark:text-gray-400 text-xs overflow-hidden" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;">{{ prompt.description }}</div>
          </div>
              </a-menu-item>
              <a-menu-item v-if="!availablePrompts || availablePrompts.length === 0">
                <div class="text-xs text-gray-400 dark:text-gray-500">暂无可用提示词</div>
              </a-menu-item>
            </a-menu>
          </template>
        </a-dropdown>

        <div class="flex items-center space-x-2 text-xs">
          <button
            class="relative w-9 h-5 flex items-center rounded-full transition-colors duration-200 focus:outline-none"
            :class="[
              useFastChannel ? 'bg-blue-500' : 'bg-gray-200 dark:bg-gray-700',
              isFastChannelOnly ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'
            ]"
            @click="toggleChannel"
            :disabled="isFastChannelOnly"
          >
            <span 
              class="inline-flex items-center justify-center w-4 h-4 rounded-full bg-white dark:bg-gray-200 shadow-sm transform transition-transform duration-200"
              :class="useFastChannel ? 'translate-x-4' : 'translate-x-0.5'"
            >
              <Icon v-if="useFastChannel" icon="iconoir:rocket" class="w-3 h-3 text-blue-500" />
            </span>
          </button>
          <span class="text-gray-400 dark:text-gray-500" :class="isFastChannelOnly ? 'opacity-60' : ''">{{ currentChannelLabel }}</span>
        </div>
        -->

        <!-- 提示词下拉菜单 -->
        <a-dropdown :trigger="['click']" placement="topLeft">
          <div class="flex items-center px-2 h-5 rounded border border-gray-300 dark:border-gray-500 text-gray-500 dark:text-gray-400 text-xs cursor-pointer hover:border-gray-400 dark:hover:border-gray-400 transition-colors duration-200 max-w-[100px] overflow-hidden">
            <BookOutlined style="font-size: 12px" class="mr-1" />
            <span class="inline-block truncate max-w-[80px]">{{ getCurrentPromptTitle }}</span>
          </div>
          <template #overlay>
            <a-menu class="min-w-[220px] max-w-[260px] dark:bg-gray-800 dark:border-gray-700 model-dropdown overflow-hidden">
              <a-menu-item key="default" :class="{'ant-menu-item-selected': !selectedPromptId}" @click="selectPrompt(null)">
                <div class="text-xs text-gray-600 dark:text-gray-300">默认提示</div>
              </a-menu-item>
              <a-menu-item v-for="prompt in availablePrompts" :key="prompt.promptId" :class="{'ant-menu-item-selected': selectedPromptId === prompt.promptId}" @click="selectPrompt(prompt.promptId)">
                <div class="text-xs">
                  <div class="font-medium text-gray-600 dark:text-gray-300 truncate max-w-[320px]">{{ prompt.title }}</div>
                  <div v-if="prompt.description" class="text-gray-500 dark:text-gray-400 text-xs overflow-hidden" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;">{{ prompt.description }}</div>
                </div>
              </a-menu-item>
              <a-menu-item v-if="!availablePrompts || availablePrompts.length === 0">
                <div class="text-xs text-gray-400 dark:text-gray-500">暂无可用提示词</div>
              </a-menu-item>
            </a-menu>
          </template>
        </a-dropdown>

        <!-- 模型标签显示（与 Chat 保持一致） -->
        <div class="flex items-center text-xs">
          <div
            class="px-2 py-1 rounded-md flex items-center gap-1 transition-colors duration-200"
            :class="modelLabelClass"
          >
            <Icon :icon="modelLabelIcon" class="w-3 h-3" />
            <span>{{ modelLabelText }}</span>
          </div>
        </div>

        <!-- 智能写作工具提示 -->
        <div v-if="!indexStore.isMobile" class="flex items-center text-xs text-gray-500 dark:text-gray-400 ml-3">
          <Icon icon="arcticons:chaton-ai" class="w-4 h-4 mr-1.5" />

          <span 
            @click="showToolsModal = true" 
            class="cursor-pointer hover:text-blue-500 dark:hover:text-blue-400 transition-colors underline"
          >
            查看AI可用工具
          </span>
        </div>

      </div>
          
      <!-- Send/Stop Button -->
      <div class="absolute right-3 bottom-3 cursor-pointer" :class="indexStore.isMobile ? 'w-7 h-7' : 'w-5 h-5'">
        <!-- 加载动画 -->
        <div v-if="loading || isResponding"
             class="relative flex items-center justify-center cursor-pointer group"
             @click="$emit('stop')"
             :style="{ width: indexStore.isMobile ? '24px' : '20px', height: indexStore.isMobile ? '24px' : '20px' }">
          <!-- 外圈旋转动画 -->
          <div class="absolute inset-0 rounded-full border-2 border-red-200 dark:border-red-800 border-t-red-500 dark:border-t-red-400 animate-spin"></div>
          <!-- 内圈脉冲动画 -->
          <div class="absolute inset-1 rounded-full bg-red-500/20 dark:bg-red-400/20 animate-pulse"></div>
          <!-- 停止图标 -->
          <div class="relative z-10 w-2 h-2 bg-red-500 dark:bg-red-400 rounded-sm group-hover:bg-red-600 dark:group-hover:bg-red-300 transition-colors"></div>
        </div>
        <!-- 发送按钮 -->
        <Icon 
          v-else 
          icon="streamline-sharp:ai-science-spark" 
          :class="[
            canSend 
              ? 'text-blue-500 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-300 cursor-pointer' 
              : 'text-gray-400 dark:text-gray-600 cursor-not-allowed'
          ]"
          @click="canSend ? handleSend() : null" 
          :width="indexStore.isMobile ? 24 : 20" 
          :height="indexStore.isMobile ? 24 : 20" 
        />
      </div>
    </div>
  </div>

  <!-- 智能写作工具弹窗 -->
  <ToolsModal v-model:open="showToolsModal" />
</template>

<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted, computed, nextTick } from 'vue';
import { useEditor, EditorContent } from '@tiptap/vue-3';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import Mention from '@tiptap/extension-mention';
import tippy from 'tippy.js';
import 'tippy.js/dist/tippy.css';

import { useAgentStore } from '@/stores/agentStore';
import { useIndexStore } from '@/stores/index';
import { useAuthStore } from '@/stores/authStore';
import { useEditorStore } from '@/stores/editorStore';
import { useDetailOutlineStore } from '@/stores/detailOutlineStore';
import { useChatStore } from '@/stores/chatStroe';
import { fetchMenuData, searchAllMenuItems, getIconChar } from './menuData';

import { Icon } from "@iconify/vue";
import { Button as AButton, Dropdown as ADropdown, Menu as AMenu, MenuItem as AMenuItem, Modal as AModal } from 'ant-design-vue';
import { BookOutlined } from '@ant-design/icons-vue';
import { getMyPromptBriefs } from '@/api/prompt';
import { mergeAttributes } from '@tiptap/core'
import { PopupMenu } from './popupMenu.js'
import ToolsModal from './ToolsModal.vue'

// 添加对 storeToRefs 的引用，用于创建响应式引用
import { storeToRefs } from 'pinia';

// Inline SVG strings for folder-like icons (16x16)
const svgIcons: Record<string,string> = {
  'antd-icon-folder': '<svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><path d="M3 7a2 2 0 012-2h5l2 2h7a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z"/></svg>',
  'antd-icon-document': '<svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><path d="M7 2h8l5 5v13a2 2 0 01-2 2H7a2 2 0 01-2-2V4a2 2 0 012-2z"/><path d="M14 2v6h6"/></svg>',
  'antd-icon-user': '<svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><path d="M5.121 17.804A9 9 0 0112 15a9 9 0 016.879 2.804"/><path d="M12 12a4 4 0 100-8 4 4 0 000 8z"/></svg>',
  'antd-icon-magic-stick': '<svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><path d="M14 10l7 7m-4-11l1 1m-9 9l-1 1m0-10l1-1m9 9l1 1M3 21l9-9"/></svg>',
  'antd-icon-star': '<svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>',
  'antd-icon-files': '<svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><rect x="8" y="2" width="12" height="16" rx="2"/><path d="M6 6H4a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2v-2"/></svg>',
  'antd-icon-users': '<svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>',
};

// helper function
function getSvg(iconKey: string | undefined){
  return svgIcons[iconKey || ''] || svgIcons['antd-icon-folder'];
}

const CustomMention = Mention.extend({
  name: 'mention',
  addAttributes() {
    return {
      id: { default: null },
      label: { default: null },
      dataType: {
        default: 'default',
        parseHTML: element => element.getAttribute('data-type') || 'default',
        renderHTML: attributes => ({ 'data-type': attributes.dataType }),
      },
      subtype: { default: null },
      indexed: { default: true },
      // for references
      novelId: { default: null },
      chapterId: { default: null },
      characterId: { default: null },
      chartId: { default: null },
      promptId: { default: null },
      mainPromptId: { default: null },
    }
  },
  renderHTML({ node, HTMLAttributes }) {
    return [
      'span',
      mergeAttributes({ class: 'mention-node' }, HTMLAttributes),
      `@${node.attrs.label}(${node.attrs.id})`,
    ]
  },
})

const props = defineProps({
  loading: Boolean,
  isResponding: Boolean,
  isEditing: Boolean,
  initialMessage: { type: String, default: '' },
  references: { type: Object, default: null }
});

const emit = defineEmits(['send', 'stop', 'cancel-edit']);

const agentStore = useAgentStore();
const indexStore = useIndexStore();
const authStore = useAuthStore();
const editorStore = useEditorStore();
const detailOutlineStore = useDetailOutlineStore();
const chatStore = useChatStore();

// 智能写作工具弹窗
const showToolsModal = ref(false);

// 辅助函数：检查模型是否为Agent模型
const isAgentModel = (modelKey) => {
  return modelKey && modelKey.startsWith('[Agent]')
}

// 计算属性：检查是否可以发送
const canSend = computed(() => {
  // 检查是否有选中的模型
  if (!chatStore.selectedModelKey || chatStore.selectedModelKey === 'auto') {
    return false
  }
  
  // 检查选中的模型是否为Agent模型
  if (!isAgentModel(chatStore.selectedModelKey)) {
    return false
  }
  
  return true
});

// 与 Chat 对齐的模型标签计算
const modelLabelText = computed(() => {
  const model: any = selectedModel.value
  if (!model) return 'Agent模式'
  const cost = Number(model.baseQuotaCost || 0)
  const userInfo: any = authStore.userInfo || {}
  const isNonMember = userInfo.subscriptionPlan === 'free'
  const hasQuota = typeof userInfo.llmQuota === 'number' ? userInfo.llmQuota > 0 : false

  const displayName = getDisplayModelName(model.modelKey)

  if (model.fastChannelOnly === false && cost === 0) {
    return `${displayName} - 免费`
  } else if (model.fastChannelOnly === false && cost > 0) {
    if (isNonMember && hasQuota) {
      return `${displayName} - ${cost}额度`
    }
    return `${displayName} - 会员专享`
  } else if (model.fastChannelOnly === true) {
    return `${displayName} - ${cost}额度`
  }
  return `${displayName}`
})

const modelLabelIcon = computed(() => {
  const model: any = selectedModel.value
  if (!model) return 'streamline-plump:ai-edit-robot'
  const cost = Number(model.baseQuotaCost || 0)
  if (model.fastChannelOnly === false && cost === 0) return 'mdi:ticket-percent-outline'
  if (model.fastChannelOnly === false && cost > 0) return 'lsicon:vip-filled'
  if (model.fastChannelOnly === true) return 'fa6-brands:superpowers'
  return 'streamline-plump:ai-edit-robot'
})

const modelLabelClass = computed(() => {
  const model: any = selectedModel.value
  if (!model) return 'text-blue-600 dark:text-blue-400'
  const cost = Number(model.baseQuotaCost || 0)
  if (model.fastChannelOnly === false && cost === 0) return 'text-green-600 dark:text-green-400'
  if (model.fastChannelOnly === false && cost > 0) return 'text-amber-600 dark:text-amber-400'
  if (model.fastChannelOnly === true) return 'text-blue-600 dark:text-blue-400'
  return 'text-blue-600 dark:text-blue-400'
})

function getDisplayModelName(modelKey: string) {
  if (!modelKey) return ''
  return isAgentModel(modelKey) ? modelKey.replace('[Agent]', '') : modelKey
}

// 提示词相关
const availablePrompts = ref([]);
const selectedPromptId = computed({
  get: () => agentStore.selectedPromptId,
  set: (val) => agentStore.setSelectedPromptId(val)
});

const getCurrentPromptTitle = computed(() => {
  if (!selectedPromptId.value) {
    return '默认提示';
  }
  const p = availablePrompts.value.find(item => item.promptId === selectedPromptId.value);
  return p ? p.title : '默认提示';
});

const selectPrompt = (id) => {
  selectedPromptId.value = id;
};

const fetchPrompts = async () => {
  try {
    const res = await getMyPromptBriefs();
    availablePrompts.value = res.data || [];
  } catch (e) {
    console.error('加载可用提示词失败', e);
  }
};

// 通道选择相关
const { selectedModel, useFastChannel, selectedQuote } = storeToRefs(agentStore);

// 缺少提示词警告（黄色）
const showPromptWarning = computed(() => !selectedPromptId.value);

const isFastChannelOnly = computed(() => {
  if (selectedModel.value?.fastChannelOnly) {
    // 如果模型仅限快速通道，强制将开关设为true
    agentStore.setUseFastChannel(true);
    return true;
  }
  return false;
});

const currentChannelLabel = computed(() => {
  if (isFastChannelOnly.value) {
    const cost = selectedModel.value?.baseQuotaCost || 1;
    return `× ${cost} 额度`;
  }
  return useFastChannel.value ? '快速' : '普通';
});

const showQuotaWarning = computed(() => {
  const userInfo = authStore.userInfo;
  if (!userInfo) return false;
  // 只有会员(非free)且额度为0时才显示提示
  return userInfo.subscriptionPlan !== 'free' && userInfo.llmQuota === 0;
});

const showUnindexedWarning = computed(() => {
  if (!editor.value) return false;
  const mentions = getMentionNodes();
  return mentions.some(mention => mention.dataType === 'chapter' && mention.indexed === false);
});

const toggleChannel = () => {
  if (isFastChannelOnly.value) return;
  agentStore.setUseFastChannel(!useFastChannel.value);
};

// 为 editorStore 的属性创建响应式引用
const { currentChapterId, novelId, referenceIndices, chapters, characters } = storeToRefs(editorStore);

// 添加拖放相关状态
const isDragOver = ref(false);
const dragEnterCount = ref(0);

// 添加默认章节引用相关状态
const defaultChapterMention = ref(null);

let editor = ref();
let suggestionPopup: any = null;
let suggestionContainer: HTMLElement | null = null;

// popup menu instance (encapsulates tree + navigation state)
const popupMenu = new PopupMenu();

// (removed obsolete currentPopupItems / activeIndex / menuPath - managed by PopupMenu now)

// --- Simplified mention suggestion powered by PopupMenu ---
const suggestionPlugin = {
  // Provide items to the suggestion system (root level + optional query filter)
  items: async ({ query }) => {
    const tree = await fetchMenuData();
    // 强制更新菜单数据，同时保留导航路径
    if (popupMenu.depth > 0) {
      popupMenu.updateRoot(tree);
    } else {
      popupMenu.setRoot(tree);
    }
    
    let items = popupMenu.items;
    if (query) {
      const lower = query.toLowerCase();
      items = items.filter(it => it.isBack || (it.title || '').toLowerCase().includes(lower));
    }
    return items;
  },

  render: () => {
    let popup: any, command: any;

    // Helper: regenerate DOM list based on popupMenu state
    function renderItems() {
      if (!suggestionContainer) return;
      const items = popupMenu.items;
      let html = '';
      items.forEach((item, idx) => {
        if (item.isBack) {
          html += `<div class="menu-item category-item" data-idx="${idx}" data-back="1"><span class="menu-item-content">← ${item.title}</span></div>`;
        } else if (item.children) {
          html += `<div class="menu-item category-item" data-idx="${idx}" data-folder="1"><div class="menu-item-content"><span class="icon-text">${getSvg(item.icon || 'antd-icon-folder')}</span><span>${item.title}</span></div></div>`;
        } else {
          html += `<div class="menu-item" data-idx="${idx}"><div class="menu-item-content"><span class="icon-text">${getSvg(item.icon)}</span><span>${item.title}</span></div></div>`;
        }
      });

      suggestionContainer.innerHTML = html;

      // @ts-ignore – Iconify is injected globally when available
      if ((window as any).Iconify && typeof (window as any).Iconify.scan === 'function') {
        (window as any).Iconify.scan(suggestionContainer);
      }

      highlightActive();

      // Attach click handler (once per render)
      suggestionContainer.querySelectorAll('.menu-item').forEach(el => {
        el.addEventListener('click', () => {
          const idx = Number(el.getAttribute('data-idx'));
          popupMenu.setActiveIndex(idx);
          handleSelect();
        }, { once: true });
      });
    }

    function highlightActive() {
      if (!suggestionContainer) return;
      const nodes = Array.from(suggestionContainer.querySelectorAll('.menu-item'));
      nodes.forEach((el, i) => {
        if (i === popupMenu.activeIndex) {
          el.classList.add('active');
          // Scroll the active item into view if it's not fully visible
          el.scrollIntoView({ block: 'nearest' });
        } else {
          el.classList.remove('active');
        }
      });
    }

    // Handle Enter key or mouse click selection
    function handleSelect() {
      const result: any = popupMenu.selectCurrent();
      if (!result) return;

      if (result.type === 'leaf') {
        const item = result.item;
        if (command) {
          const attrsDataType = item.data?.type || 'default';
          command({ id: item.id, label: item.title, dataType: attrsDataType, ...(item.data || {}) });
        }
        if (suggestionPopup) suggestionPopup.hide();
          } else {
        // folder entered or back navigated -> rerender list
        renderItems();
      }
    }

    return {
      onStart: props => {
        command = props.command;
        popupMenu.reset();

        const element = document.createElement('div');
        element.className = 'mention-list';
        suggestionContainer = element;

        popup = tippy(document.body, {
          getReferenceClientRect: props.clientRect,
          appendTo: () => document.body,
          content: element,
          showOnCreate: true,
          interactive: true,
          trigger: 'manual',
          placement: 'top-start',
          maxWidth: 350,
          zIndex: 99999,
        });

        suggestionPopup = popup;
        renderItems();
      },
      onUpdate: props => {
        command = props.command;
        renderItems();
      },
      onKeyDown: props => {
        switch (props.event.key) {
          case 'ArrowUp':
            popupMenu.moveUp();
            highlightActive();
            return true;
          case 'ArrowDown':
            popupMenu.moveDown();
            highlightActive();
            return true;
          case 'Enter':
            handleSelect();
            return true;
          case 'Escape':
            if (popupMenu.escape()) {
              renderItems();
              return true;
            }
            if (suggestionPopup) suggestionPopup.hide();
            return true;
        }
        return false;
      },
      onExit: () => {
        if (suggestionPopup) suggestionPopup.destroy();
        suggestionPopup = null;
        suggestionContainer = null;
      }
    }
  }
};

editor = useEditor({
  content: '',
  extensions: [
    StarterKit,
    Placeholder.configure({
      placeholder: () => {
        const basePlaceholder = '输入@可以唤起菜单';
        if (indexStore.isMobile) {
          return basePlaceholder;
        }
        return `${basePlaceholder}，Ctrl+Enter 发送`;
      },
    }),
    CustomMention.configure({
      suggestion: suggestionPlugin,
    }),
  ],
  editorProps: {
    handleKeyDown: (view, event) => {
      // Ctrl+Enter to send message
      if (event.ctrlKey && event.key === 'Enter') {
        event.preventDefault();
        handleSend();
        return true;
      }
      
      // 在空编辑器中按退格键时，移除默认引用
      if (
        event.key === 'Backspace' &&
        editor.value && editor.value.state.doc.content.size <= 2 &&
        defaultChapterMention.value
      ) {
        defaultChapterMention.value = null;
        return true; // 阻止默认行为并标记为已处理
      }
      return false; // 让其他处理器运行
    },
  },
});


onMounted(() => {
  fetchPrompts();
  if (props.isEditing) {
    restoreReferences();
  } else if (props.initialMessage) {
    editor.value?.commands.setContent(props.initialMessage);
  }
});

onUnmounted(() => {
  editor.value?.destroy();
  if (suggestionPopup) {
    suggestionPopup.destroy();
  }
});


watch(() => props.isEditing, (isEditing) => {
  if (isEditing) {
    restoreReferences();
      } else {
    editor.value?.commands.clearContent();
  }
});

function getMentionNodes() {
  const json = editor.value?.getJSON();
  const mentions = [];

  function traverse(nodes) {
    if (!nodes) return;
    nodes.forEach(node => {
      if (node.type === 'mention') {
        mentions.push(node.attrs);
      }
      if (node.content) {
        traverse(node.content);
      }
    });
  }

  traverse(json.content);
  return mentions;
}

// 添加显示提及的数组
const displayMentions = ref([]);
const maxVisibleMentions = 5; // 最多显示5个标签

// 计算属性：有效的提及（过滤掉无效的提及）
const validMentions = computed(() => {
  if (!displayMentions.value) return [];
  
  // 过滤掉无效的提及，如"暂无角色"、"暂无文章"等
  const result = displayMentions.value.filter(mention => {
    const invalidMentions = ['暂无角色', '暂无文章', '暂无内容', '未命名角色', '暂无图表'];
    if (invalidMentions.includes(mention.label)) return false;
    if (!mention.id) return false;
    if (!mention.dataType) return false;
    return true;
  });
  return result;
});

// 计算属性：可见的提及（限制数量），包含默认提及
const visibleMentions = computed(() => {
  let mentions = [];
  // 在非编辑模式下，如果存在默认提及且不在有效提及列表中，则添加它
  if (defaultChapterMention.value && !props.isEditing && !validMentions.value.some(m => m.id === defaultChapterMention.value.id)) {
    mentions.push(defaultChapterMention.value);
  }
  
  mentions = mentions.concat(validMentions.value);

  // 去重，以防默认提及也被包含在 validMentions 中
  const uniqueMentions = mentions.filter((mention, index, self) =>
    index === self.findIndex((m) => m.id === mention.id)
  );

  return uniqueMentions.slice(0, maxVisibleMentions);
});

// 处理拖拽悬停
const handleDragOver = (event) => {
  event.dataTransfer.dropEffect = 'copy';
};

// 处理拖拽进入
const handleDragEnter = (event) => {
  dragEnterCount.value++;
  isDragOver.value = true;
};

// 处理拖拽离开
const handleDragLeave = (event) => {
  dragEnterCount.value--;
  if (dragEnterCount.value <= 0) {
    isDragOver.value = false;
    dragEnterCount.value = 0;
  }
};

// 处理放置事件
const handleDrop = (event) => {
  isDragOver.value = false;
  dragEnterCount.value = 0;

  if (!editor.value) return;

  const chapterDataString = event.dataTransfer.getData('application/fiction-chapter');
  if (chapterDataString) {
    try {
      const chapterData = JSON.parse(chapterDataString);
      if (chapterData && chapterData.type === 'chapter') {
        // 创建提及节点
        const mentionNode = {
          type: 'mention',
          attrs: {
            id: `chapter-${chapterData.chapterId}`,
            label: chapterData.title,
            dataType: 'chapter',
            ...chapterData
          },
        };
        
        // 插入到编辑器，并在后面加一个空格
        editor.value.chain().focus().insertContent([mentionNode, { type: 'text', text: ' ' }]).run();
      }
    } catch (error) {
      console.error('解析拖放的章节数据失败:', error);
    }
  }
};


// 移除提及（优化版，直接操作编辑器）
function removeMention(index) {
  const mentionToRemove = visibleMentions.value[index];
  if (!editor.value || !mentionToRemove) return;

  const { state, view } = editor.value;
  let nodePos = -1;

  // 查找要删除的节点的确切位置
  state.doc.descendants((node, pos) => {
    if (node.type.name === 'mention' && node.attrs.id === mentionToRemove.id) {
      nodePos = pos;
      return false; // 找到后停止遍历
    }
  });

  if (nodePos !== -1) {
    // 使用事务删除节点
    const tr = state.tr.delete(nodePos, nodePos + state.doc.nodeAt(nodePos).nodeSize);
    view.dispatch(tr);
  }

  // 如果删除的是默认提及，则清空状态
  if (mentionToRemove.isDefault) {
    defaultChapterMention.value = null;
  }
}

// 在 getMentionNodes 函数后添加
function getMentionTagClass(type) {
  switch(type) {
    case 'chapter':
      return 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300';
    case 'character':
      return 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300';
    case 'chart':
      return 'bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300';
    case 'prompt':
      return 'bg-pink-100 text-pink-700 dark:bg-pink-900 dark:text-pink-300';
    case 'batch':
      return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300';
    default:
      return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300';
  }
}

function getMentionIcon(type) {
  switch(type) {
    case 'chapter':
      return 'tabler:file-text';
    case 'character':
      return 'tabler:user';
    case 'chart':
      return 'tabler:chart-bar';
    case 'prompt':
      return 'tabler:wand';
    case 'batch':
      return 'tabler:files';
    default:
      return 'tabler:at';
  }
}

// 监听编辑器内容变化，更新显示的提及
watch(() => editor.value?.getJSON(), () => {
  if (!editor.value) return;
  
  const mentions = getMentionNodes();
  // 过滤掉重复的提及（基于id或label，使逻辑更健壮）
  const uniqueMentions = [];
  mentions.forEach(mention => {
    // A mention is a duplicate if:
    // 1. It has a valid, non-'undefined' ID AND that ID already exists.
    // OR 2. Its label AND dataType match an existing one (for cases where ID is missing).
    const isDuplicate = uniqueMentions.some(m => {
      const idsMatch = m.id && !m.id.includes('undefined') && m.id === mention.id;
      const labelsMatch = m.label === mention.label && m.dataType === mention.dataType;
      const isDupe = idsMatch || labelsMatch;
      return isDupe;
    });

    if (!isDuplicate) {
      uniqueMentions.push(mention);
    }
  });
  
  displayMentions.value = uniqueMentions;
}, { deep: true });

// 实时更新提及标签的函数
function updateMentionLabels() {
  if (!editor.value) return;

  const { tr } = editor.value.state;
  let hasChanges = false;

  // 遍历编辑器文档中的所有节点
  editor.value.state.doc.descendants((node, pos) => {
    if (node.type.name === 'mention') {
      const { id, dataType, label } = node.attrs;
      let newLabel = label;

      // 检查章节标题是否已更新
      if (dataType === 'chapter') {
        const chapterData = chapters.value.find(c => `chapter-${c.chapterId}` === id);
        if (chapterData && chapterData.title !== label) {
          newLabel = chapterData.title;
        }
      } 
      // 检查角色名称是否已更新
      else if (dataType === 'character') {
        const charData = characters.value.find(c => `character-${c.characterId}` === id);
        if (charData && charData.name !== label) {
          newLabel = charData.name;
        }
      }

      // 如果标签已更改，则更新节点属性
      if (newLabel !== label) {
        tr.setNodeMarkup(pos, null, { ...node.attrs, label: newLabel });
        hasChanges = true;
      }
    }
  });

  // 如果有更改，则应用事务
  if (hasChanges) {
    // 阻止此事务被添加到撤销历史记录中
    tr.setMeta('addToHistory', false);
    editor.value.view.dispatch(tr);
  }

  // 同时更新默认提及标签的显示
  if (defaultChapterMention.value && defaultChapterMention.value.dataType === 'chapter') {
    const chapterData = chapters.value.find(c => `chapter-${c.chapterId}` === defaultChapterMention.value.id);
    if (chapterData && chapterData.title !== defaultChapterMention.value.label) {
      defaultChapterMention.value.label = chapterData.title;
    }
  }
}


// 监听来自 store 的数据变化，以实时更新标签
watch([chapters, characters], updateMentionLabels, { deep: true });


// 初始化默认章节引用
const initDefaultChapterMention = () => {
  if (!currentChapterId.value || !novelId.value) {
    defaultChapterMention.value = null;
    return;
  }
  
  const currentChapter = referenceIndices.value.chapterIndices.find(
    ch => ch.chapterId === currentChapterId.value && ch.novelId === novelId.value
  );
  
  if (!currentChapter) {
    defaultChapterMention.value = null;
    return;
  }
  
  defaultChapterMention.value = {
    id: `chapter-${currentChapter.chapterId}`,
    label: currentChapter.title,
    dataType: 'chapter',
    isDefault: true // 标记为默认引用
  };
};

// 监听当前章节变化，更新默认提及
watch(currentChapterId, () => {
  initDefaultChapterMention();
}, { immediate: true });


// 获取包含ID的文本内容
function getTextWithMentionIds() {
  if (!editor.value) return '';
  
  const json = editor.value.getJSON();
  let text = '';
  
  function extractText(nodes) {
    if (!nodes) return '';
    
    return nodes.map(node => {
      if (node.type === 'text') {
        return node.text || '';
      } else if (node.type === 'mention') {
        return `@${node.attrs.label}(${node.attrs.id})`;
      } else if (node.content) {
        return extractText(node.content);
      }
      return '';
    }).join('');
  }
  
  if (json.content) {
    text = extractText(json.content);
  }
  
  return text;
}

// 修改 handleSend 函数
const handleSend = () => {
  if (!editor.value) return;

  const mentionNodes = getMentionNodes();
  let userText = getTextWithMentionIds(); // 使用新的函数获取包含ID的文本
  const quotedText = selectedQuote.value

  if (!userText.trim() && !quotedText) return;

  let finalContent = userText;
  
  // 使用Markdown引用语法格式化引用内容
  if (quotedText) {
    // 确保引用文本每行前面都有 > 符号，并保持适当的空行
    const formattedQuote = quotedText
      .split('\n')
      .map(line => line.trim() ? `> ${line}` : `>`)
      .join('\n');
    
    finalContent = `${formattedQuote}\n\n${userText}`;
  }

  const references = {
    chapters: [],
    characters: [],
    charts: [],
    prompts: [],
    batch: [],
  };

  mentionNodes.forEach(mention => {
    switch (mention.dataType) {
      case 'chapter':
        references.chapters.push({ chapterId: mention.chapterId, novelId: mention.novelId, title: mention.label });
        break;
      case 'character':
        references.characters.push({ characterId: mention.characterId, name: mention.label });
        break;
      case 'chart':
        references.charts.push({ chartId: mention.chartId, chartTypeName: mention.label });
        break;
      case 'prompt':
        references.prompts.push({ promptId: mention.promptId, title: mention.label });
        break;
      case 'batch':
        references.batch.push({ subtype: mention.subtype, title: mention.label });
        break;
    }
  });

  emit('send', finalContent, references, selectedPromptId.value);

  agentStore.clearQuote()

  if (!props.isEditing) {
    editor.value.commands.clearContent();
    displayMentions.value = []; // 清空显示的提及
  }
};

// 修改 restoreReferences 函数，添加显示提及的逻辑
function restoreReferences() {
    if (!editor.value || !props.isEditing) {
      return;
    }

    const originalContent = props.initialMessage || '';
    const refs = props.references;
    
    // 处理可能以 > 开头的引用文本
    let content = originalContent;
    let extractedQuote = '';
    
    // 检查是否有引用文本 (以 > 开头的行)
    // 匹配以 > 开头的连续多行，且这些行位于内容开头
    const quoteRegex = /^(>\s?.+(?:\n>\s?.+)*)(?:\n\n|\n|$)/m;
    const quoteMatch = content.match(quoteRegex);
    
    if (quoteMatch) {
      // 提取引用内容
      extractedQuote = quoteMatch[0].trim();
      // 从原内容中移除引用部分，保留两个换行之后的内容
      content = content.replace(quoteRegex, '').trim();
      
      // 从引用文本中移除 > 前缀并设置为选中的引用
      const cleanQuote = extractedQuote
        .split('\n')
        .map(line => line.replace(/^>\s?/, ''))
        .join('\n');
      
      agentStore.setQuote(cleanQuote);
    }
    
    if (!refs || (!refs.chapters?.length && !refs.characters?.length && !refs.charts?.length && !refs.prompts?.length)) {
        editor.value.commands.setContent(content);
        return;
    }

    let tiptapContent = [];
    let lastIndex = 0;

    // 预处理所有引用，统一为带有 label 和 type 的格式，使查找更稳定
    const allRefs = [
      ...((refs.chapters || []).map(r => ({ ...r, label: r.title, type: 'chapter' }))),
      ...((refs.characters || []).map(r => ({ ...r, label: r.name, type: 'character' }))),
      ...((refs.charts || []).map(r => ({ ...r, label: r.chartTypeName, type: 'chart' }))),
      ...((refs.prompts || []).map(r => ({ ...r, label: r.title, type: 'prompt' }))),
    ];

    const regex = /@([^\s@()]+)(?:\(([^)]+)\))?/g; // Match @label or @label(id)
    let match;

    while ((match = regex.exec(content)) !== null) {
        const mentionLabel = match[1].trim(); // Trim is kept for safety, though regex should prevent it.
        const mentionId = match[2]; // The ID part inside parentheses, if present
        const mentionStart = match.index;
        const mentionEnd = mentionStart + match[0].length;

        // Add text before this mention
        if (mentionStart > lastIndex) {
            tiptapContent.push({
                type: 'text',
                text: content.substring(lastIndex, mentionStart),
            });
        }
        
        // Handle special batch mentions first
        if (mentionLabel === '引用所有文章' || mentionId === 'all-chapters') {
            tiptapContent.push({ type: 'mention', attrs: { id: 'all-chapters', label: '引用所有文章', dataType: 'batch', subtype: 'chapters' } });
            lastIndex = mentionEnd;
            continue;
        }
        if (mentionLabel === '引用所有角色' || mentionId === 'all-characters') {
            tiptapContent.push({ type: 'mention', attrs: { id: 'all-characters', label: '引用所有角色', dataType: 'batch', subtype: 'characters' } });
            lastIndex = mentionEnd;
            continue;
        }

        // Standard mention lookup - 优先使用ID查找，否则使用label查找
        let refData = null;
        if (mentionId) {
            // 如果有ID，尝试通过ID查找
            refData = allRefs.find(r => {
                const expectedId = `${r.type}-${r.chapterId || r.characterId || r.chartId || r.promptId}`;
                return expectedId === mentionId;
            });
        }
        // 如果没有通过ID找到，或者没有ID，则通过label查找
        if (!refData) {
            refData = allRefs.find(r => r.label === mentionLabel);
        }
        
        if (refData) {
            const id = `${refData.type}-${refData.chapterId || refData.characterId || refData.chartId || refData.promptId}`;
            const attrs = {
              ...refData,
              id,
              dataType: refData.type,
            };

            tiptapContent.push({ type: 'mention', attrs });
        } else {
             tiptapContent.push({ type: 'text', text: match[0] });
        }

        lastIndex = mentionEnd;
    }

    // Add remaining text
    if (lastIndex < content.length) {
        tiptapContent.push({
            type: 'text',
            text: content.substring(lastIndex),
        });
    }
    
    editor.value.commands.setContent({
        type: 'doc',
        content: [{
            type: 'paragraph',
            content: tiptapContent.length > 0 ? tiptapContent : [{ type: 'text', text: content }]
        }]
    }, true); // Emit update
    
    // 更新显示的提及
    nextTick(() => {
      displayMentions.value = getMentionNodes();
    });
}


// --- Warnings and other computed properties from old component ---
const showConversationLengthWarning = computed(() => agentStore.isConversationTooLong);
const formatCharCount = (count) => count.toLocaleString();
const handleCreateNewChat = () => {
  agentStore.createAndSwitchGroup();
};

// 处理继续对话
const handleContinueConversation = () => {
  agentStore.continueConversation();
};


// --- Expose API ---
defineExpose({
  focus: () => editor.value?.commands.focus(),
  setMessage: (text) => editor.value?.commands.setContent(text, true),
  getMessage: () => getTextWithMentionIds(), // 使用新的函数获取包含ID的文本
  getSelectedMentions: () => getMentionNodes(),
});
</script>

<style>
.tiptap-editor .ProseMirror {
  min-height: 84px; /* 3 lines * 28px line-height */
  max-height: 196px; /* 7 lines * 28px line-height */
  overflow-y: auto;
  outline: none;
  width: 100%;
  line-height: 1.75rem;
}

.dark .tiptap-editor .ProseMirror {
    color: #f3f4f6;
}

.ProseMirror p.is-editor-empty:first-child::before {
  content: attr(data-placeholder);
  float: left;
  color: #adb5bd;
  pointer-events: none;
  height: 0;
}

.dark .ProseMirror p.is-editor-empty:first-child::before {
    color: rgba(209, 213, 219, 0.5);
}

/* Mention Node Style */
.mention-node {
  padding: 2px 6px;
  border-radius: 6px;
  font-size: 0.9em;
  font-weight: 500;
  white-space: nowrap;
  display: inline-block;
  cursor: pointer;
  margin: 0 1px;
}

.mention-node[data-type="chapter"] {
  background-color: #e0e7ff; color: #4338ca;
}
.dark .mention-node[data-type="chapter"] {
  background-color: #3730a3; color: #c7d2fe;
}

.mention-node[data-type="character"] {
  background-color: #dcfce7; color: #15803d;
}
.dark .mention-node[data-type="character"] {
  background-color: #14532d; color: #bbf7d0;
}

.mention-node[data-type="chart"] {
    background-color: #f3e8ff; color: #7e22ce;
}
.dark .mention-node[data-type="chart"] {
    background-color: #581c87; color: #e9d5ff;
}
.mention-node[data-type="prompt"] {
    background-color: #fce7f3; color: #be185d;
}
.dark .mention-node[data-type="prompt"] {
    background-color: #831843; color: #fbcfe8;
}

.mention-node[data-type="batch"] {
  background-color: #e2e8f0; color: #334155;
}
.dark .mention-node[data-type="batch"] {
  background-color: #475569; color: #cbd5e1;
}

/* Suggestion List Styles */
.tippy-box {
  background-color: #fff;
  border: 1px solid #ddd;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.1);
  overflow: hidden;
}
.dark .tippy-box {
    background-color: #2d3748;
    border-color: #4a5568;
}

.mention-list {
  max-height: 280px;
  overflow-y: auto;
  padding: 4px;
}

.mention-category {
  padding: 6px 10px;
  font-size: 0.8rem;
  font-weight: 600;
  color: #718096;
  text-transform: uppercase;
  border-bottom: 1px solid #edf2f7;
}
.dark .mention-category {
    color: #a0aec0;
    border-bottom-color: #4a5568;
}

.menu-item {
  padding: 8px 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  cursor: pointer;
  border-radius: 4px;
  font-size: 14px;
  color: #374151; /* slate-700 */
  transition: background 0.15s;
}

.dark .menu-item {
    color: #d1d5db; /* gray-300 */
}

.menu-item:hover {
  background-color: #f3f4f6; /* slate-100 */
}

.dark .menu-item:hover {
    background-color: #4b5563; /* gray-600 */
}

.menu-item.active {
  background-color: #e0e7ff; /* indigo-100 */
  color: #4338ca; /* indigo-800 */
}

.dark .menu-item.active {
    background-color: #4338ca; /* indigo-700 */
    color: #e0e7ff; /* indigo-100 */
}

.menu-item.disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.menu-item-content {
  display: flex;
  align-items: center;
  gap: 8px;
}

.icon-text {
  display: flex;
  align-items: center;
  justify-content: center;
  color: #6b7280;
}

.dark .icon-text {
    color: #9ca3af; /* gray-400 */
}

.iconify {
    width: 18px;
    height: 18px;
}

/* 覆盖 Ant Design 菜单项样式 */
:deep(.ant-menu-item-selected) {
  @apply bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400;
}

:deep(.ant-menu-item:hover) {
  @apply bg-gray-50 dark:bg-gray-700/50;
}

:deep(.ant-menu-item) {
  @apply px-3 py-2;
}

:deep(.ant-menu-item-selected .text-gray-500) {
  @apply text-blue-600 dark:text-blue-400;
}

:deep(.ant-menu) {
  @apply border border-gray-200 dark:border-gray-700;
}

/* 增强暗色模式下拉菜单支持 */
:deep(.ant-dropdown .ant-dropdown-menu) {
  @apply bg-white dark:bg-gray-800 border dark:border-gray-700;
}

:deep(.ant-dropdown-menu-item) {
  @apply text-gray-700 dark:text-gray-300;
}

:deep(.ant-dropdown-menu-item:hover) {
  @apply bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100;
}

:deep(.ant-dropdown-menu-item-selected),
:deep(.ant-dropdown-menu-submenu-title-selected) {
  @apply bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400;
}

:deep(.ant-select-dropdown) {
  @apply bg-white dark:bg-gray-800;
}

/* 添加下拉菜单高度限制和滚动条 */
.model-dropdown {
  max-height: 300px;
  overflow-y: auto;
}


/* Copied Styles */
.conversation-length-warning {
  animation: pulse-warning 2s infinite alternate;
}
@keyframes pulse-warning {
  0% { opacity: 0.9; }
  100% { opacity: 1; box-shadow: 0 0 0 1px rgba(156, 163, 175, 0.2); }
}
:deep(.dark) .conversation-length-warning,
html.dark .conversation-length-warning {
  box-shadow: 0 0 0 1px rgba(107, 114, 128, 0.2);
}

/* adjust scroll bar for popup */
.mention-list {
  max-height: 280px;
  overflow-y: auto;
  padding-right: 4px;
}

.mention-list::-webkit-scrollbar { width: 6px; }
.mention-list::-webkit-scrollbar-thumb { background: rgba(0,0,0,.15); border-radius: 3px; }

.dark .mention-list::-webkit-scrollbar-thumb { background: rgba(255,255,255,.15); }

.mention-category {
  padding: 6px 12px;
  font-size: 12px;
  font-weight: 700;
  color: #6b7280; /* gray-500 */
  text-transform: uppercase;
  border-bottom: 1px solid #e5e7eb;
  background: #f9fafb;
}

.dark .mention-category {
  color: #9ca3af;
  background: #374151;
  border-bottom-color: #4b5563;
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

/* 暗黑模式下的标签样式 */
.dark .mention-tag {
  border: 1px solid rgba(75, 85, 99, 0.3);
}

/* 拖拽状态样式 */
.drag-over {
  border-color: #9CA3AF !important;
  background-color: rgba(156, 163, 175, 0.05);
}

/* 引用文本内容样式 - 限制为2行 */
.quoted-text-content {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: normal;
  line-height: 1.3;
  max-width: calc(100% - 10px);
  word-break: break-word;
}

/* 移除以下悬停样式
.quoted-text-content:hover {
  text-decoration: underline;
  text-decoration-style: dotted;
  text-underline-offset: 2px;
}
*/

/* 加载动画样式 */
@keyframes loading-spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

@keyframes loading-pulse {
  0%, 100% { opacity: 0.4; transform: scale(0.8); }
  50% { opacity: 0.8; transform: scale(1.1); }
}

.loading-container {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
}

.loading-ring {
  animation: loading-spin 1s linear infinite;
}

.loading-inner {
  animation: loading-pulse 1.5s ease-in-out infinite;
}
</style>
