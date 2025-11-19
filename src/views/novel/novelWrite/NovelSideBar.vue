<template>
<div class="flex flex-col h-full overflow-hidden">
  <!-- 仅在非移动端显示占位 -->
  <div v-if="!indexStore.isMobile" class="sticky top-0 h-[64px] shrink-0 bg-white dark:bg-gray-900"></div>
  <div class="grow relative min-h-0 overflow-hidden">
    <!-- 创建一个单独的chat实例，使用v-show保持状态 -->
    <div class="hidden">
      <chat ref="chatInstance" v-show="currentPanel === 'chat' && chatMode === 'normal'" />
      <AgentChat ref="agentInstance" v-show="currentPanel === 'chat' && chatMode === 'agent'" />
      <CharacterManager ref="characterInstance" v-show="currentPanel === 'character'" :active="currentPanel === 'character'" />
      <ChartManager ref="chartInstance" v-show="currentPanel === 'chart'" :active="currentPanel === 'chart'" />
    </div>
    

    <!-- 相对定位模式 -->
    <Transition name="fade">
      <div
        class="absolute inset-0 bg-white dark:bg-gray-800 border-l border-gray-200 dark:border-gray-700 overflow-hidden"
        :style="{ width: adaptiveWidth }"
      >
        <!-- 拖动条 -->
        <div
          class="absolute left-0 top-0 bottom-0 w-[4px] group cursor-col-resize 
                 bg-gray-200 dark:bg-gray-600
                 hover:bg-gray-400 dark:hover:bg-gray-400
                 transition-all duration-150 ease-out"
          :class="{ 'bg-gray-600 dark:bg-gray-300 shadow-[0_0_8px_rgba(0,0,0,0.15)]': isResizing }"
          @mousedown="startResize"
          @touchstart="startResize"
        >
        </div>
        
        <!-- 标题栏 -->
        <div class="h-12 flex items-center px-4 bg-gray-50 dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700">
          <!-- 创建新聊天/切换到聊天模式的按钮 -->
          <button
            @click="currentPanel === 'chat' ? createNewChat() : switchToPanel('chat')"
            class="p-0 border-0 bg-transparent rounded-full flex items-center justify-center text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors duration-200"
            :class="[indexStore.isMobile ? 'w-7 h-7 mobile-icon' : 'w-9 h-9', {'bg-gray-200 dark:bg-gray-700': currentPanel === 'chat'}]"
            :title="currentPanel === 'chat' ? '新建对话' : '切换到聊天'"
          >
            <Plus v-if="currentPanel === 'chat'" class="w-5 h-5" />
            <ChatDotRound v-else class="w-5 h-5" />
          </button>

          <!-- 聊天模式切换器 -->
          <div v-if="currentPanel === 'chat'" class="flex items-center ml-2 mr-1">
            <div class="flex bg-gray-100 dark:bg-gray-700 rounded p-0.5 relative overflow-hidden w-[125px]">
              <a-tooltip title="以用户聊天为主导的写作方式" placement="top">
                <button
                  @click="switchChatMode('normal')"
                  class="relative py-1 !text-[12px] rounded transition-all duration-400 ease-out flex items-center gap-1 z-10 overflow-hidden"
                  :class="[
                    chatMode === 'normal'
                      ? 'bg-white dark:bg-gray-600 text-gray-900 dark:text-gray-100 shadow-sm px-2'
                      : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600 px-1'
                  ]"
                  :style="{
                    flexGrow: chatMode === 'normal' ? 3 : 1,
                    flexBasis: '0',
                    transition: 'flex-grow 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94)'
                  }"
                >
                  <!-- 聊天图标 -->
                  <Icon icon="heroicons-outline:chat" class="w-3 h-3 flex-shrink-0" />
                  <!-- 文字容器 -->
                  <div
                    class="overflow-hidden transition-all duration-400 ease-out"
                    :style="{
                      width: chatMode === 'normal' ? '60px' : '0px',
                      opacity: chatMode === 'normal' ? 1 : 0
                    }"
                  >
                    <span class="whitespace-nowrap inline-block ">聊天写作</span>
                  </div>
                </button>
              </a-tooltip>
              <a-tooltip title="以AI为主导的写作方式" placement="top">
                <button
                  @click="switchChatMode('agent')"
                  class="relative py-1 !text-[12px] rounded transition-all duration-400 ease-out flex items-center gap-1 z-10 overflow-hidden"
                  :class="[
                    chatMode === 'agent'
                      ? 'bg-white dark:bg-gray-600 text-gray-900 dark:text-gray-100 shadow-sm px-2'
                      : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600 px-1'
                  ]"
                  :style="{
                    flexGrow: chatMode === 'agent' ? 3 : 1,
                    flexBasis: '0',
                    transition: 'flex-grow 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94)'
                  }"
                >
                  <!-- 智能写作图标 -->
                  <Icon icon="streamline-plump:ai-edit-robot" class="w-3 h-3 flex-shrink-0" />
                  <!-- 文字容器 -->
                  <div
                    class="overflow-hidden transition-all duration-400 ease-out"
                    :style="{
                      width: chatMode === 'agent' ? '60px' : '0px',
                      opacity: chatMode === 'agent' ? 1 : 0
                    }"
                  >
                    <span class="whitespace-nowrap inline-block ">智能写作</span>
                  </div>
                </button>
              </a-tooltip>
            </div>
          </div>

          <!-- 模型选择下拉菜单 -->
          <a-dropdown
            v-if="currentPanel === 'chat'"
            v-model:open="modelDropdownOpen"
            :trigger="['click']"
            placement="bottomLeft"
          >
            <div class="flex items-center px-2 h-7 rounded border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300 text-xs cursor-pointer hover:border-gray-300 dark:hover:border-gray-500 transition-colors duration-200"
                 :class="{'!border-gray-600/30 !text-gray-100': positionType === 'absolute'}"
            >
              <Cpu class="w-3.5 h-3.5 mr-1" />
              <span class="truncate" :class="[indexStore.isMobile ? 'max-w-[70px]' : 'max-w-[120px]']">
                {{ getCurrentModelDescription }}
              </span>
            </div>
            <template #overlay>
              <a-menu class="min-w-[220px] max-w-[260px] dark:bg-gray-800 dark:border-gray-700 model-dropdown overflow-hidden">
                <!-- 自定义API配置入口 -->
                <a-menu-item @click="openApiConfigModal" class="!py-2">
                  <div class="flex items-center text-xs text-blue-600 dark:text-blue-400">
                    <Icon icon="mdi:api" class="w-4 h-4 mr-2" />
                    <span class="font-medium">自定义 API 配置</span>
                  </div>
                </a-menu-item>
                <a-menu-divider />
                
                <!-- 免费模型 -->
                <template v-if="groupedModels.free.length > 0">
                  <a-menu-item-group>
                    <template #title>
                      <div class="text-xs font-medium text-green-600 dark:text-green-400 flex items-center gap-1">
                        <Icon icon="mdi:ticket-percent-outline" class="w-3 h-3" />
                        免费模型
                      </div>
                    </template>
                    <a-menu-item
                      v-for="model in groupedModels.free"
                      :key="model.modelKey"
                      :class="{'ant-menu-item-selected': chatStore.selectedModelKey === model.modelKey}"
                      @click="selectModel(model)"
                    >
                        <div class="text-xs flex items-start justify-between">
                          <div class="flex-1 min-w-0">
                            <div class="font-medium text-gray-600 dark:text-gray-300 truncate max-w-[280px]">{{ getDisplayModelName(model.modelKey) }}</div>
                            <div class="text-gray-500 dark:text-gray-400 overflow-hidden" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;" v-html="model.description"></div>
                          </div>
                          <button
                            v-if="model.description"
                            @click.stop="showModelDetail(model)"
                            class="ml-2 px-2 py-1 text-xs text-blue-500 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded transition-colors duration-200 flex-shrink-0"
                          >
                            查看详细
                          </button>
                        </div>
                      </a-menu-item>
                  </a-menu-item-group>
                </template>

                <!-- 会员专享 -->
                <template v-if="groupedModels.member.length > 0">
                  <a-menu-item-group>
                    <template #title>
                      <div class="text-xs font-medium text-amber-600 dark:text-amber-400 flex items-center gap-1">
                        <Icon icon="lsicon:vip-filled" class="w-3 h-3" />
                        会员专享
                      </div>
                    </template>
                    <a-menu-item
                      v-for="model in groupedModels.member"
                      :key="model.modelKey"
                      :class="{'ant-menu-item-selected': chatStore.selectedModelKey === model.modelKey}"
                      @click="selectModel(model)"
                    >
                        <div class="text-xs flex items-start justify-between">
                          <div class="flex-1 min-w-0">
                            <div class="font-medium text-gray-600 dark:text-gray-300 truncate max-w-[280px]">{{ getDisplayModelName(model.modelKey) }}</div>
                            <div class="text-gray-500 dark:text-gray-400 overflow-hidden" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;" v-html="model.description"></div>
                          </div>
                          <button
                            v-if="model.description"
                            @click.stop="showModelDetail(model)"
                            class="ml-2 px-2 py-1 text-xs text-blue-500 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded transition-colors duration-200 flex-shrink-0"
                          >
                            查看详细
                          </button>
                        </div>
                      </a-menu-item>
                  </a-menu-item-group>
                </template>

                <!-- 高阶模型 -->
                <template v-if="groupedModels.premium.length > 0">
                  <a-menu-item-group>
                    <template #title>
                      <div class="text-xs font-medium text-blue-600 dark:text-blue-400 flex items-center gap-1">
                        <Icon icon="fa6-brands:superpowers" class="w-3 h-3" />
                        高阶模型
                      </div>
                    </template>
                    <a-menu-item
                      v-for="model in groupedModels.premium"
                      :key="model.modelKey"
                      :class="{'ant-menu-item-selected': chatStore.selectedModelKey === model.modelKey}"
                      @click="selectModel(model)"
                    >
                      <div class="text-xs flex items-start justify-between">
                        <div class="flex-1 min-w-0">
                          <div class="font-medium text-gray-600 dark:text-gray-300 truncate max-w-[280px]">{{ getDisplayModelName(model.modelKey) }}</div>
                          <div class="text-gray-500 dark:text-gray-400 overflow-hidden" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;" v-html="model.description"></div>
                        </div>
                        <button
                          v-if="model.description"
                          @click.stop="showModelDetail(model)"
                          class="ml-2 px-2 py-1 text-xs text-blue-500 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded transition-colors duration-200 flex-shrink-0"
                        >
                          模型详细
                        </button>
                      </div>
                    </a-menu-item>
                  </a-menu-item-group>
                </template>

                <!-- 无模型提示 -->
                <a-menu-item v-if="!chatStore.availableModels || chatStore.availableModels.length === 0">
                  <div class="text-xs text-gray-400 dark:text-gray-500">暂无可用模型</div>
                </a-menu-item>
              </a-menu>
            </template>
          </a-dropdown>

          <!-- 一键续写按钮 - 只在不是紧凑模式且是聊天面板时显示 -->
          <a-tooltip title="根据参数快速成文" placement="top">
            <button
              v-if="currentPanel === 'chat' && !showCompactMenu"
              @click="openOneClickWriteDialog"
              class="ml-2 flex items-center px-2 h-7 rounded border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300 text-xs cursor-pointer hover:border-gray-300 dark:hover:border-gray-500 transition-colors duration-200"
              :class="{'!border-gray-600/30 !text-gray-100': positionType === 'absolute'}"
            >
              <Icon icon="tabler:writing" class="w-3.5 h-3.5 mr-1" />
              <span class="truncate">续写</span>
            </button>
          </a-tooltip>

          <div class="flex-1"></div>
          
          <!-- 完整按钮 -->
          <template v-if="!showCompactMenu">
            <button
              @click="switchToPanel('character')"
              class="w-9 h-9 p-0 border-0 bg-transparent rounded-full flex items-center justify-center text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors duration-200"
              :class="{'bg-gray-200 dark:bg-gray-700': currentPanel === 'character'}"
              title="角色管理"
            >
              <User class="w-5 h-5" />
            </button>
            <button
              @click="switchToPanel('chart')"
              class="w-9 h-9 p-0 border-0 bg-transparent rounded-full flex items-center justify-center text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors duration-200"
              :class="{'bg-gray-200 dark:bg-gray-700': currentPanel === 'chart'}"
              title="图表管理"
            >
              <PieChartOutlined style="font-size: 20px" />
            </button>
            <div>
              <ElPopover placement="bottom" :width="240" trigger="click">
                <template #reference>
                  <button
                    @click="openChat(false)"
                    class="w-9 h-9 p-0 border-0 bg-transparent rounded-full flex items-center justify-center text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors duration-200"
                  >
                    <Clock class="w-5 h-5" />
                  </button>
                </template>
                <div class="h-[200px] overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300  scrollbar-track-transparent hover:scrollbar-thumb-gray-400 ">
                  <div v-if="currentHistoryList.length === 0" class="text-center py-2 text-gray-400 text-xs">暂无历史记录</div>
                  <template v-else>
                    <div v-for="(group, timeLabel) in groupedHistory" :key="timeLabel" class="mb-2">
                      <div class="text-[10px] text-gray-400 px-1.5 mb-1">{{ timeLabel }}</div>
                      <div 
                        v-for="item in group" 
                        :key="item.groupId"
                        @click="switchChat(item.groupId)"
                        class="py-1 px-1.5 cursor-pointer rounded mb-0.5 transition-colors duration-200"
                        :class="[
                          currentGroupId === item.groupId ? 'bg-gray-100 ' : 'hover:bg-gray-50',
                          currentGroupId === item.groupId ? 'text-gray-700 ' : 'text-gray-500'
                        ]"
                      >
                        <div class="flex items-center justify-between">
                          <div class="flex items-center min-w-0 flex-1">
                            <div v-if="currentGroupId === item.groupId" class="w-0.5 h-3 bg-gray-400 rounded-full mr-1.5 shrink-0"></div>
                            <span class="text-xs truncate">{{ item.title || '未命名对话' }}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </template>
                </div>
              </ElPopover>
            </div>
          </template>

          <!-- 紧凑型下拉菜单 -->
          <div v-if="showCompactMenu">
            <a-dropdown :trigger="['click']" placement="bottomRight">
              <button class="w-9 h-9 p-0 border-0 bg-transparent rounded-full flex items-center justify-center text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors duration-200">
                <MoreOutlined style="font-size: 20px" />
              </button>
              <template #overlay>
                <a-menu class="dark:bg-gray-800 dark:border-gray-700">
                  <!-- 续写按钮 - 只在聊天面板时显示 -->
                  <a-menu-item v-if="currentPanel === 'chat'" key="oneclick-write" @click="openOneClickWriteDialog">
                    <div class="flex items-center">
                      <Icon icon="tabler:writing" class="w-4 h-4 mr-2" />
                      续写
                    </div>
                  </a-menu-item>
                  <a-menu-item key="character" @click="switchToPanel('character')">角色</a-menu-item>
                  <a-menu-item key="chart" @click="switchToPanel('chart')">图表</a-menu-item>
                  <a-menu-item key="history">
                    <ElPopover placement="left" :width="240" trigger="click">
                      <template #reference>
                        <div @click.stop="openChat(false)">历史记录</div>
                      </template>
                      <div class="h-[200px] overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300  scrollbar-track-transparent hover:scrollbar-thumb-gray-400 ">
                        <div v-if="currentHistoryList.length === 0" class="text-center py-2 text-gray-400 text-xs">暂无历史记录</div>
                        <template v-else>
                          <div v-for="(group, timeLabel) in groupedHistory" :key="timeLabel" class="mb-2">
                            <div class="text-[10px] text-gray-400 px-1.5 mb-1">{{ timeLabel }}</div>
                            <div 
                              v-for="item in group" 
                              :key="item.groupId"
                              @click="switchChat(item.groupId)"
                              class="py-1 px-1.5 cursor-pointer rounded mb-0.5 transition-colors duration-200"
                              :class="[
                                currentGroupId === item.groupId ? 'bg-gray-100 ' : 'hover:bg-gray-50',
                                currentGroupId === item.groupId ? 'text-gray-700 ' : 'text-gray-500'
                              ]"
                            >
                              <div class="flex items-center justify-between">
                                <div class="flex items-center min-w-0 flex-1">
                                  <div v-if="currentGroupId === item.groupId" class="w-0.5 h-3 bg-gray-400 rounded-full mr-1.5 shrink-0"></div>
                                  <span class="text-xs truncate">{{ item.title || '未命名对话' }}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </template>
                      </div>
                    </ElPopover>
                  </a-menu-item>
                </a-menu>
              </template>
            </a-dropdown>
          </div>

        </div>

        <!-- 内容区域 -->
        <div class="p-4 pr-0 overflow-auto h-[calc(100%-48px)]" ref="relativeContainer">
        </div>
      </div>
    </Transition>
  </div>

  <!-- 模型详细信息弹窗 -->
  <a-modal
    v-model:open="modelDetailVisible"
    :title="selectedModelDetail?.modelKey || '模型详细信息'"
    width="600px"
    :footer="null"
    :destroyOnClose="true"
  >
    <div class="max-h-96 overflow-y-auto">
      <div
        v-if="selectedModelDetail?.description"
        class="prose prose-sm max-w-none dark:prose-invert"
        v-html="selectedModelDetail.description"
      ></div>
      <div v-else class="text-gray-500 dark:text-gray-400 text-center py-8">
        暂无详细描述
      </div>
    </div>
  </a-modal>

  <!-- 一键续写弹窗 -->
  <OneClickWriteDialog
    v-model:visible="oneClickWriteVisible"
    :novel-id="editorStore.novelId"
  />
  
  <!-- 自定义API配置弹窗 -->
  <a-modal
    v-model:open="apiConfigModalVisible"
    title="自定义 API 配置"
    width="700px"
    :footer="null"
    :destroyOnClose="true"
  >
    <ApiConfigSettings />
  </a-modal>
</div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch, nextTick, computed } from 'vue'
import chat from '../../../components/AI/chat/chat.vue'
import CharacterManager from './CharacterManager.vue'
import ChartManager from './ChartManager.vue'
import AgentChat from '@/components/Agent/chat.vue'
import OneClickWriteDialog from '@/components/OneClickWrite/OneClickWriteDialog.vue'
import ApiConfigSettings from '@/components/settings/ApiConfigSettings.vue'
import { useChatStore } from '@/stores/chatStroe'
import { useAgentStore } from '@/stores/agentStore'
import { useIndexStore } from '@/stores/index'
import { useEditorStore } from '@/stores/editorStore'
import { useAuthStore } from '@/stores/authStore'
import { Clock, Plus, User, Document, ChatDotRound, Cpu } from '@element-plus/icons-vue'
import { PieChartOutlined, MoreOutlined } from '@ant-design/icons-vue'
import { Tooltip as ATooltip, message } from 'ant-design-vue'
import { Icon } from "@iconify/vue"
import { getMyPromptBriefs } from '@/api/prompt'
// 按需导入Element Plus的Popover组件和样式，以保持向后兼容性
import { ElPopover } from 'element-plus'
import 'element-plus/es/components/popover/style/css'

// 在script setup中不需要显式注册组件，直接导入的组件可以在模板中使用

const store = useChatStore()
const chatStore = useChatStore()
const agentStore = useAgentStore()
const indexStore = useIndexStore()
const editorStore = useEditorStore()
const authStore = useAuthStore()
// 提示词下拉所需状态
const availablePrompts = ref([])
const selectedPromptId = computed({
  get: () => chatStore.selectedPromptId,
  set: (val) => chatStore.setSelectedPromptId(val)
})

const getCurrentPromptTitle = computed(() => {
  if (!selectedPromptId.value) {
    return '默认提示'
  }
  const p = availablePrompts.value.find(item => item.promptId === selectedPromptId.value)
  return p ? p.title : '默认提示'
})

const selectPrompt = (id) => {
  selectedPromptId.value = id
}

const fetchPrompts = async () => {
  try {
    const res = await getMyPromptBriefs()
    availablePrompts.value = res.data || []
  } catch (e) {
    console.error('加载可用提示词失败', e)
  }
}

onMounted(() => {
  fetchPrompts()
})

// 定义组件尺寸常量
const SIDEBAR_WIDTH = 600    // 桌面端侧边栏的默认宽度，单位为像素 (原420)
const SIDEBAR_HEIGHT = 550   // 浮动模式下侧边栏的高度，单位为像素
const MIN_WIDTH = 250        // 侧边栏可调整的最小宽度，拖动调整时不能小于此值
const MAX_WIDTH = 800        // 侧边栏可调整的最大宽度，拖动调整时不能大于此值
const WINDOW_PADDING = 10    // 窗口边缘的内边距，确保组件不会贴边显示，增加视觉舒适度
const COMPACT_MODE_WIDTH_THRESHOLD = 420 // 当宽度小于此值时，切换到紧凑模式

// 暴露常量给模板
defineExpose({
  SIDEBAR_WIDTH,
  SIDEBAR_HEIGHT,
  MIN_WIDTH,
  MAX_WIDTH
})

const props = defineProps({
  positionType: {
    type: String,
    default: 'absolute',
    validator: (value) => ['absolute', 'relative'].includes(value)
  },
  modelValue: {
    type: Boolean,
    default: true
  }
})

const emit = defineEmits(['toggle-position', 'update:modelValue', 'width-change'])

// 根据聊天模式获取当前的历史记录列表
const currentHistoryList = computed(() => {
  return chatMode.value === 'agent' ? agentStore.historyList : store.groupList
})

// 根据聊天模式判断是否正在加载历史记录
const isLoadingCurrentHistory = computed(() => {
  return chatMode.value === 'agent' ? agentStore.isLoadingHistory : store.isLoading
})

// 根据聊天模式获取当前选中的对话组ID
const currentGroupId = computed(() => {
  return chatMode.value === 'agent' ? agentStore.conversationId : store.groupId
})

const openChat = () => {
  if (chatMode.value === 'agent') {
    // Agent 模式下获取 Tools 历史记录
    agentStore.fetchHistoryList();
  } else {
    // 普通模式下获取 Chat 历史记录
    store.refreshGroupList();
  }
}

const switchChat = (id) => {
  if (chatMode.value === 'agent') {
    // Agent 模式下切换对话
    agentStore.switchConversation(id)
  } else {
    // 普通模式下切换对话
  store.switchGroup(id)
  }
}

const createNewChat = async () => {
  if (chatMode.value === 'agent') {
    // Agent 模式下创建新对话
    await agentStore.createNewConversation()
  } else {
    // 普通模式下创建新对话
  await store.createAndSwitchGroup()
  }
}

// 创建引用获取chat实例和容器
const chatInstance = ref(null)
const agentInstance = ref(null)
const characterInstance = ref(null)
const chartInstance = ref(null)
const absoluteContainer = ref(null)
const relativeContainer = ref(null)

// 初始位置设置在视口中心
const position = ref({ 
  x: (document.documentElement.clientWidth - SIDEBAR_WIDTH) / 2,
  y: (document.documentElement.clientHeight - SIDEBAR_HEIGHT) / 2
})

const isDragging = ref(false)
const initialMousePos = ref({ x: 0, y: 0 })
const initialPosition = ref({ x: 0, y: 0 })

// 侧边栏宽度
const width = ref(SIDEBAR_WIDTH)
const isResizing = ref(false)
const initialMouseX = ref(0)
const initialWidth = ref(SIDEBAR_WIDTH)

// 计算是否显示紧凑菜单
const showCompactMenu = computed(() => {
  if (indexStore.isMobile) {
    return true;
  }
  if (props.positionType === 'relative' && width.value < COMPACT_MODE_WIDTH_THRESHOLD) {
    return true;
  }
  // 浮动窗口模式下总是显示完整菜单，除非是移动端
  if (props.positionType === 'absolute') {
      return indexStore.isMobile;
  }
  return false;
});


// 获取事件的坐标
const getEventCoordinates = (event) => {
  if (event.touches && event.touches[0]) {
    return {
      x: event.touches[0].clientX,
      y: event.touches[0].clientY
    }
  }
  return {
    x: event.clientX,
    y: event.clientY
  }
}

const updatePosition = (x, y) => {
  // 获取视口尺寸
  const viewportWidth = document.documentElement.clientWidth
  const viewportHeight = document.documentElement.clientHeight
  
  // 计算边界，保留10px边距
  const maxX = viewportWidth - SIDEBAR_WIDTH - WINDOW_PADDING
  const maxY = viewportHeight - SIDEBAR_HEIGHT - WINDOW_PADDING
  
  // 确保位置在视口内，同时保持最小10px边距
  position.value = {
    x: Math.max(WINDOW_PADDING, Math.min(x, maxX)),
    y: Math.max(WINDOW_PADDING, Math.min(y, maxY))
  }
}

const startDrag = (event) => {
  if (props.positionType !== 'absolute') return
  
  isDragging.value = true
  const coords = getEventCoordinates(event)
  
  // 记录初始位置
  initialMousePos.value = {
    x: coords.x,
    y: coords.y
  }
  
  // 记录初始组件位置
  initialPosition.value = {
    x: position.value.x,
    y: position.value.y
  }
  
  event.preventDefault()
}

const onMove = (event) => {
  if (!isDragging.value) return
  
  const coords = getEventCoordinates(event)
  
  // 计算移动距离
  const deltaX = coords.x - initialMousePos.value.x
  const deltaY = coords.y - initialMousePos.value.y
  
  // 更新位置
  updatePosition(
    initialPosition.value.x + deltaX,
    initialPosition.value.y + deltaY
  )
}

const stopDrag = () => {
  isDragging.value = false
}

// 监听窗口大小变化
const onWindowResize = () => {
  if (props.positionType === 'absolute') {
    const viewportWidth = document.documentElement.clientWidth
    const viewportHeight = document.documentElement.clientHeight
    
    // 确保在视口内
    updatePosition(position.value.x, position.value.y)
    
    // 如果窗口变小，确保组件仍然可见
    if (position.value.x + SIDEBAR_WIDTH > viewportWidth) {
      position.value.x = Math.max(WINDOW_PADDING, viewportWidth - SIDEBAR_WIDTH - WINDOW_PADDING)
    }
    if (position.value.y + SIDEBAR_HEIGHT > viewportHeight) {
      position.value.y = Math.max(WINDOW_PADDING, viewportHeight - SIDEBAR_HEIGHT - WINDOW_PADDING)
    }
  } else if (props.positionType === 'relative') {
    // 如果是PC端，确保宽度在合理范围内
    if (!indexStore.isMobile) {
      // 检查当前宽度是否超出合理范围
      if (width.value < MIN_WIDTH || width.value > MAX_WIDTH) {
        // 重置为默认宽度
        width.value = SIDEBAR_WIDTH
        emit('width-change', SIDEBAR_WIDTH)
      }
    }
  }
}

// 开始调整宽度
const startResize = (event) => {
  if (props.positionType !== 'relative') return
  
  isResizing.value = true
  const coords = getEventCoordinates(event)
  initialMouseX.value = coords.x
  initialWidth.value = width.value
  
  event.preventDefault()
}

// 调整宽度
const onResize = (event) => {
  if (!isResizing.value) return
  
  const coords = getEventCoordinates(event)
  const deltaX = initialMouseX.value - coords.x
  
  // 计算新宽度，限制在合理范围内
  const newWidth = Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, initialWidth.value + deltaX))
  width.value = newWidth
  
  // 通知父组件宽度变化
  emit('width-change', newWidth)
}

// 停止调整宽度
const stopResize = () => {
  isResizing.value = false
}

// 滚动到底部方法
const scrollToBottom = () => {
  nextTick(() => {
    // 根据当前聊天模式调用对应的 store 的滚动方法
    if (chatMode.value === 'agent') {
      agentStore.forceScrollToBottom()
    } else {
      store.forceScrollToBottom()
    }
  })
}

// 监听positionType变化，自动移动面板
watch(() => props.positionType, async (newType) => {
  await nextTick()
  movePanel()
  // 添加滚动到底部的逻辑
  scrollToBottom()
}, { immediate: false })

// 移动面板到当前激活的容器
const movePanel = () => {
  let panelEl
  
  if (currentPanel.value === 'chat') {
    // 聊天面板根据模式选择对应组件
    panelEl = chatMode.value === 'normal' 
      ? chatInstance.value?.$el 
      : agentInstance.value?.$el
  } else if (currentPanel.value === 'character') {
    panelEl = characterInstance.value?.$el
  } else if (currentPanel.value === 'chart') {
    panelEl = chartInstance.value?.$el
  }
      
  if (!panelEl) return
  
  if (props.positionType === 'absolute' && absoluteContainer.value) {
    absoluteContainer.value.appendChild(panelEl)
  } else if (props.positionType === 'relative' && relativeContainer.value) {
    relativeContainer.value.appendChild(panelEl)
  }
}

// 格式化时间显示
const formatTime = (timestamp) => {
  if (!timestamp) return null
  
  const now = new Date()
  const date = new Date(timestamp)
  const diff = now - date
  
  // 计算时间差（毫秒）
  const minutes = Math.floor(diff / 1000 / 60)
  const hours = Math.floor(diff / 1000 / 60 / 60)
  const days = Math.floor(diff / 1000 / 60 / 60 / 24)
  
  // 判断时间范围并返回对应的显示文本
  if (minutes < 5) return '刚刚'
  if (hours < 3) return '3小时内'
  
  // 获取目标日期的零点时间戳
  const targetDay = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const yesterday = today - 24 * 60 * 60 * 1000
  
  if (targetDay === today) return '今天'
  if (targetDay === yesterday) return '昨天'
  if (days <= 3) return '3天内'
  if (days <= 7) return '7天内'
  return null // 超过7天返回null
}

// 按时间分组的历史记录
const groupedHistory = computed(() => {
  const groups = {};
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const yesterday = today - 24 * 60 * 60 * 1000;

  // 首先对整个列表按创建时间排序
  const sortedList = [...currentHistoryList.value].sort((a, b) => {
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  });

  sortedList.forEach(item => {
    const date = new Date(item.createdAt);
    const timestamp = date.getTime();
    const minutes = Math.floor((now - timestamp) / (1000 * 60));
    const hours = Math.floor(minutes / 60);

    let timeLabel;
    if (minutes < 5) {
      timeLabel = '刚刚';
    } else if (hours < 3) {
      timeLabel = '3小时内';
    } else if (timestamp >= today) {
      timeLabel = '今天';
    } else if (timestamp >= yesterday) {
      timeLabel = '昨天';
    } else if (hours <= 72) {
      timeLabel = '3天内';
    } else if (hours <= 168) {
      timeLabel = '7天内';
    } else {
      timeLabel = '更早';
    }

    if (!groups[timeLabel]) {
      groups[timeLabel] = [];
    }
    groups[timeLabel].push(item);
  });

  // 确保时间组按优先级排序
  const orderMap = {
    '刚刚': 1,
    '3小时内': 2,
    '今天': 3,
    '昨天': 4,
    '3天内': 5,
    '7天内': 6,
    '更早': 7
  };

  return Object.fromEntries(
    Object.entries(groups).sort((a, b) => orderMap[a[0]] - orderMap[b[0]])
  );
});

const openCharacterManager = () => {
  // 实现角色管理功能
}


const openChartManager = () => {
  // 实现图表管理功能
  switchToPanel('chart')
}

// 当前显示的面板：chat, character, chart
const currentPanel = ref('chat')

// 聊天模式：normal(普通聊天) / agent(Agent聊天)
const chatMode = ref('agent')

// 切换聊天模式
const switchChatMode = (mode) => {
  if (chatMode.value === mode) return
  
  chatMode.value = mode
  
  // 切换聊天模式后，更新容器内容
  nextTick(() => {
    movePanel()
    
    // 确保滚动到底部
    scrollToBottom()
  })
}

// 切换面板
const switchToPanel = (panel) => {
  // 如果传入的是 'agent'，转换为聊天面板并切换到 agent 模式
  if (panel === 'agent') {
    currentPanel.value = 'chat'
    // 如果已经是agent模式，无需重复切换
    if (chatMode.value !== 'agent') {
    chatMode.value = 'agent'
    }
  } else {
    if (currentPanel.value === panel) return
    currentPanel.value = panel
  }
  
  // 切换面板后，更新容器内容
  nextTick(() => {
    movePanel()
    
    // 如果切换到聊天面板，确保滚动到底部
    if (currentPanel.value === 'chat') {
      scrollToBottom()
    }
  })
}

// 监听设备类型变化，重置侧边栏宽度
watch(() => indexStore.isMobile, (isMobile, prevIsMobile) => {
  // 只在从移动端切换到PC端时重置宽度
  if (prevIsMobile === true && isMobile === false) {
    // 重置为默认宽度
    width.value = SIDEBAR_WIDTH
    // 通知父组件宽度已更新
    emit('width-change', SIDEBAR_WIDTH)
  }
}, { immediate: false })

// 另外，让我们确保adaptiveWidth在PC端使用标准宽度
const adaptiveWidth = computed(() => {
  // 如果是移动设备，返回屏幕宽度
  if (indexStore.isMobile) {
    return '100%'  // 移动端下占满整个宽度
  }
  // PC端确保使用标准宽度
  return `${width.value}px`
})

// 获取当前选中模型的描述
const getCurrentModelDescription = computed(() => {
  const model = chatStore.availableModels.find(m => m.modelKey === chatStore.selectedModelKey)
  if (model) {
    return getDisplayModelName(model.modelKey)
  }
  if (chatStore.availableModels.length > 0) {
    return getDisplayModelName(chatStore.availableModels[0].modelKey)
  }
  return '暂无模型'
})

// 辅助函数：检查模型是否为Agent模型
const isAgentModel = (modelKey) => {
  return modelKey.startsWith('[Agent]')
}

// 辅助函数：获取显示用的模型名称（去掉Agent前缀）
const getDisplayModelName = (modelKey) => {
  if (isAgentModel(modelKey)) {
    return modelKey.replace('[Agent]', '')
  }
  return modelKey
}

// 模型分组计算属性
const groupedModels = computed(() => {
  const models = chatStore.availableModels || []
  
  // 根据聊天模式过滤模型
  const filteredModels = models.filter(model => {
    const isAgent = isAgentModel(model.modelKey)
    if (chatMode.value === 'agent') {
      // Agent模式只显示[Agent]前缀的模型
      return isAgent
    } else {
      // 普通聊天模式不显示[Agent]前缀的模型
      return !isAgent
    }
  })

  const freeModels = filteredModels.filter(model =>
    model.fastChannelOnly === false && (model.baseQuotaCost || 0) === 0
  )

  const memberModels = filteredModels.filter(model =>
    model.fastChannelOnly === false && (model.baseQuotaCost || 0) > 0
  )

  const premiumModels = filteredModels.filter(model =>
    model.fastChannelOnly === true
  )

  return {
    free: freeModels,
    member: memberModels,
    premium: premiumModels
  }
})

// 模型下拉开关（需在 selectModel 前声明，避免 TDZ）
const modelDropdownOpen = ref(false)

// 选择模型时，只设置模型key，不设置通道策略（通道策略由监听器自动处理）
const selectModel = (model) => {
  // 检查模型是否适合当前聊天模式
  const isAgent = isAgentModel(model.modelKey)
  if (chatMode.value === 'agent' && !isAgent) {
    return // Agent模式下只能选择[Agent]前缀的模型
  }
  if (chatMode.value === 'normal' && isAgent) {
    return // 普通聊天模式下不能选择[Agent]前缀的模型
  }
  
  chatStore.setSelectedModelKey(model.modelKey)
  
  // 关闭模型下拉
  modelDropdownOpen.value = false
}

// 自动设置通道策略的函数
const updateChannelStrategy = () => {
  const selectedModel = chatStore.availableModels.find(m => m.modelKey === chatStore.selectedModelKey)
  if (!selectedModel) return

  const cost = selectedModel.baseQuotaCost || 0
  const userInfo = authStore?.userInfo || {}
  const isVip = userInfo.subscriptionPlan !== 'free' // 判断是否为VIP用户
  const hasQuota = typeof userInfo.llmQuota === 'number' ? userInfo.llmQuota > 0 : false

  if (selectedModel.fastChannelOnly === true) {
    // 付费模型：始终快速通道（无论是否会员）
    chatStore.setUseFastChannel(true)
  } else if (cost === 0) {
    // 免费模型：始终快速通道
    chatStore.setUseFastChannel(true)
  } else {
    // VIP模型（会员专享模型）
    if (isVip) {
      // VIP用户选择VIP模型：普通通道（免费使用）
      chatStore.setUseFastChannel(false)
    } else {
      // 非会员用户选择VIP模型：如果有试用额度则快速通道，否则普通通道
      chatStore.setUseFastChannel(hasQuota)
    }
  }
}

// 监听模型列表变化，自动选中合适的模型
watch(() => chatStore.availableModels, (newModels) => {
  if (newModels.length > 0) {
    const currentModel = newModels.find(m => m.modelKey === chatStore.selectedModelKey)
    const needAutoSelect = !chatStore.selectedModelKey || 
                           chatStore.selectedModelKey === 'auto' || 
                           !currentModel ||
                           (chatMode.value === 'agent' && !isAgentModel(currentModel.modelKey)) ||
                           (chatMode.value === 'normal' && isAgentModel(currentModel.modelKey))
                           
    if (needAutoSelect) {
      if (chatMode.value === 'agent') {
        // Agent模式：选择第一个[Agent]前缀的模型
        const agentModels = newModels.filter(model => isAgentModel(model.modelKey))
        if (agentModels.length > 0) {
          console.log('模型列表变化，Agent模式自动选择模型:', agentModels[0].modelKey)
          selectModel(agentModels[0])
        } else {
          console.warn('Agent模式下没有可用的Agent模型')
          chatStore.setSelectedModelKey(null)
        }
      } else {
        // 普通模式：选择第一个非[Agent]前缀的模型
        const normalModels = newModels.filter(model => !isAgentModel(model.modelKey))
        if (normalModels.length > 0) {
          console.log('模型列表变化，普通模式自动选择模型:', normalModels[0].modelKey)
          selectModel(normalModels[0])
        } else {
          console.warn('普通模式下没有可用的普通模型')
          chatStore.setSelectedModelKey(null)
        }
      }
    }
  }
}, { immediate: true })

// 监听选中模型变化，自动更新通道策略
watch(() => chatStore.selectedModelKey, () => {
  updateChannelStrategy()
}, { immediate: true })

// 监听用户信息变化（VIP状态、额度等），自动更新通道策略
watch(() => [authStore.userInfo?.subscriptionPlan, authStore.userInfo?.llmQuota], () => {
  updateChannelStrategy()
}, { immediate: true, deep: true })

// 监听可用模型列表变化，自动更新通道策略
watch(() => chatStore.availableModels, () => {
  updateChannelStrategy()
}, { immediate: true })

// 监听聊天模式变化，自动选择合适的模型
watch(() => chatMode.value, (newMode) => {
  nextTick(() => {
    // 获取当前选中的模型
    const currentModel = chatStore.availableModels.find(m => m.modelKey === chatStore.selectedModelKey)
    const currentModelIsAgent = currentModel ? isAgentModel(currentModel.modelKey) : false
    
    if (newMode === 'agent') {
      // 切换到Agent模式：如果当前模型不是[Agent]前缀的模型，自动选择第一个[Agent]模型
      if (!currentModelIsAgent) {
        const agentModels = chatStore.availableModels.filter(model => isAgentModel(model.modelKey))
        if (agentModels.length > 0) {
          console.log('切换到Agent模式，自动选择Agent模型:', agentModels[0].modelKey)
          selectModel(agentModels[0])
        } else {
          console.warn('Agent模式下没有可用的Agent模型')
          // 清空选择，避免选中不兼容的模型
          chatStore.setSelectedModelKey(null)
        }
      }
    } else {
      // 切换到普通聊天模式：如果当前模型是[Agent]前缀的模型，自动选择第一个非[Agent]模型
      if (currentModelIsAgent) {
        const normalModels = chatStore.availableModels.filter(model => !isAgentModel(model.modelKey))
        if (normalModels.length > 0) {
          console.log('切换到普通聊天模式，自动选择普通模型:', normalModels[0].modelKey)
          selectModel(normalModels[0])
        } else {
          console.warn('普通聊天模式下没有可用的普通模型')
          // 清空选择，避免选中不兼容的模型
          chatStore.setSelectedModelKey(null)
        }
      }
    }
  })
}, { immediate: true })

// 模型详细信息弹窗
const modelDetailVisible = ref(false)
const selectedModelDetail = ref(null)

const showModelDetail = (model) => {
  // 先关闭下拉，再打开弹窗
  modelDropdownOpen.value = false
  selectedModelDetail.value = model
  modelDetailVisible.value = true
}

// 一键续写弹窗
const oneClickWriteVisible = ref(false)

const openOneClickWriteDialog = () => {
  if (!editorStore.novelId) {
    console.error('当前没有选中的小说')
    return
  }
  oneClickWriteVisible.value = true
}

// 自定义API配置弹窗
const apiConfigModalVisible = ref(false)

const openApiConfigModal = () => {
  apiConfigModalVisible.value = true
}


onMounted(() => {
  // 鼠标事件
  window.addEventListener('mousemove', onMove, { passive: true })
  window.addEventListener('mouseup', stopDrag)
  // 触摸事件
  window.addEventListener('touchmove', onMove, { passive: false })
  window.addEventListener('touchend', stopDrag)
  window.addEventListener('touchcancel', stopDrag)
  // 窗口大小变化
  window.addEventListener('resize', onWindowResize)
  
  // 添加调整宽度相关的事件监听
  window.addEventListener('mousemove', onResize, { passive: true })
  window.addEventListener('mouseup', stopResize)
  window.addEventListener('touchmove', onResize, { passive: false })
  window.addEventListener('touchend', stopResize)
  
  // 初始化宽度 - 根据当前设备类型
  if (!indexStore.isMobile) {
    width.value = SIDEBAR_WIDTH
    emit('width-change', SIDEBAR_WIDTH)
  }
  
  // 初始化时移动面板到正确的容器
  nextTick(() => {
    movePanel()
  })

  // 模型选择逻辑由watch监听器处理，这里不需要重复逻辑

  // 初始加载时，获取对话历史（无论当前是什么模式）
  openChat()
})

onUnmounted(() => {
  // 移除鼠标事件
  window.removeEventListener('mousemove', onMove)
  window.removeEventListener('mouseup', stopDrag)
  // 移除触摸事件
  window.removeEventListener('touchmove', onMove)
  window.removeEventListener('touchend', stopDrag)
  window.removeEventListener('touchcancel', stopDrag)
  // 移除窗口大小变化监听
  window.removeEventListener('resize', onWindowResize)
  
  // 移除调整宽度相关的事件监听
  window.removeEventListener('mousemove', onResize)
  window.removeEventListener('mouseup', stopResize)
  window.removeEventListener('touchmove', onResize)
  window.removeEventListener('touchend', stopResize)
})
</script>

<style scoped>
/* 防止文本在拖动时被选中 */
.cursor-move {
  user-select: none;
  touch-action: none;
}

/* 添加拖动时的效果 */
.fixed {
  will-change: transform;
}

.fade-enter-active,
.fade-leave-active {
  transition: all 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
  transform: scale(0.95);
}

/* 防止文本在调整大小时被选中 */
.cursor-col-resize {
  user-select: none;
  touch-action: none;
}

/* 覆盖Element Plus默认的按钮间距 */
:deep(.el-button + .el-button) {
  margin-left: 0 !important;
}

/* 移动端图标样式 */
.mobile-icon {
  /* 增大按钮尺寸 */
  min-width: 36px !important;
  min-height: 36px !important;
  width: 36px !important;
  height: 36px !important;
  /* 增加点击区域 */
  padding: 8px !important;
}

/* 统一PC和移动端的图标样式 */
.sidebar-icon {
  min-width: 36px !important;
  min-height: 36px !important;
  width: 36px !important;
  height: 36px !important;
  transition: all 0.2s;
}

/* 深色模式下选中状态 */
.active-icon {
  background-color: rgba(255, 255, 255, 0.15) !important;
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.05);
}

/* 浅色模式下选中状态 */
.active-icon-light {
  background-color: rgba(0, 0, 0, 0.08) !important;
  box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.02);
}

/* 移动端模式下按钮文字也增大 */
button {
  font-size: v-bind("indexStore.isMobile ? '0.95rem' : '0.875rem'");
  /* padding: v-bind("indexStore.isMobile ? '0.5rem 0.75rem' : '0.375rem 0.75rem'"); */
}

/* 覆盖 Ant Design 菜单项样式 */
:deep(.ant-menu-item-selected) {
  @apply bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400;
}

:deep(.ant-menu-item:hover) {
  @apply bg-gray-50 dark:bg-gray-700/50;
}

:deep(.ant-menu-item-disabled) {
  @apply opacity-50 cursor-not-allowed;
}

:deep(.ant-menu-item-disabled:hover) {
  @apply bg-transparent cursor-not-allowed;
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

/* 暗色模式弹出层样式 */
:global(.dark .ant-dropdown) {
  @apply bg-gray-800 text-gray-300;
}

:global(.dark .ant-dropdown-menu) {
  @apply bg-gray-800 text-gray-300 border-gray-700;
}

:global(.dark .ant-dropdown-menu-item) {
  @apply text-gray-300;
}

:global(.dark .ant-dropdown-menu-item:hover) {
  @apply bg-gray-700 text-gray-100;
}

/* 添加下拉菜单高度限制和滚动条 */
:deep(.model-dropdown) {
  max-height: 300px;
  overflow-y: auto;
}

/* 文字切换动画 - 简单的滑动展开 */
.slide-expand-enter-active,
.slide-expand-leave-active {
  transition: all 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94);
}

.slide-expand-enter-from {
  opacity: 0;
  transform: translateX(-10px);
}

.slide-expand-leave-to {
  opacity: 0;
  transform: translateX(10px);
}

.slide-expand-enter-to,
.slide-expand-leave-from {
  opacity: 1;
  transform: translateX(0);
}
</style>
