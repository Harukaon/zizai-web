<template>
  <div class="h-full flex bg-white dark:bg-gray-900 relative overflow-hidden">
    <!-- 移动端横向滚动容器 -->
    <div 
      v-if="indexStore.isMobile" 
      class="w-full h-full overflow-x-auto snap-x snap-mandatory flex"
      ref="mobileContainer"
      @scroll="handleMobileScroll"
    >
      <!-- 编辑区域 - 占据一个屏幕宽度 -->
      <div class="w-screen h-full flex-shrink-0 snap-start flex flex-col relative" ref="editorScreenContainer">
        <!-- 移动端固定头部 -->
                <div class="sticky top-0 left-0 z-[10] bg-white h-[48px] dark:bg-gray-900 w-full border-b border-gray-100 dark:border-gray-800 flex-shrink-0">
          <div class="w-full px-2 py-2 flex items-center">
            <!-- 侧边栏切换按钮 -->
            <button @click="indexStore.toggleSidebar()" 
                    class="p-1 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors flex-shrink-0 mr-2">
              <Icon icon="tabler:menu-2" class="w-4 h-4 text-gray-600 dark:text-gray-400" />
            </button>
            
            <!-- 标题区域 -->
            <div class="flex-1 min-w-0">
              <input v-if="editor.currentChapter"
                    v-model="editor.currentChapter.title"
                    @change="handleTitleChange"
                    class="w-full text-lg font-medium bg-transparent border-none outline-none
                          text-gray-900 dark:text-gray-100 placeholder-gray-400
                          dark:placeholder-gray-600"
                    placeholder="请输入文章标题">
              <div v-else class="text-base text-gray-400 dark:text-gray-600">
                请选择或创建文章
              </div>
            </div>
          </div>
        </div>
        
        <!-- 内容区域，可以滚动 -->
        <div class="flex-1 overflow-y-auto h-full" ref="scrollContainerRef">
          <main class="h-full flex flex-col min-h-full">
          <div class="flex-1 h-full">
            <div class="w-full h-full min-h-full" >
              <div v-if="editor.currentChapter" class="relative w-full h-full min-h-full monaco-editor-container">
                <MonacoEditorSimple
                  v-model="editor.content"
                  :draft-content="editor.draftContent"
                  class="w-full h-full outline-none resize-none absolute inset-0 overflow-hidden break-all"
                  :style="{ padding: textareaPadding }"
                  :placeholder="editorPlaceholder"
                  language="plaintext"
                  theme="auto"
                  :scroll-beyond-last-line="true"
                  :minimap="true"
                  :mouse-wheel-zoom="true"
                  :line-height="26"
                />
              </div>
              <div v-else class="h-full flex items-center justify-center">
                <div class="text-lg text-gray-400 dark:text-gray-600">
                  请选择或创建文章以开始编辑
                </div>
              </div>
            </div>
          </div>
        </main>
        </div>
        
        <!-- 移动端底部工具栏 -->
        <div class="sticky bottom-0 left-0 z-[10] bg-white dark:bg-gray-900 w-full border-t border-gray-100 dark:border-gray-800 flex-shrink-0">
          <div class="w-full pl-2 pr-3 py-2 flex items-center gap-2">
            <!-- 左侧：格式化按钮组 + 索引按钮 -->
            <div class="flex items-center gap-1 flex-1 justify-start">
              <!-- 格式化按钮组 -->
              <div v-if="editor.currentChapter" class="flex items-center">
                <!-- 设置按钮 -->
                <button 
                  @click="showFormatSettings = true"
                  class="p-2 rounded-l-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors flex-shrink-0 border-r border-gray-200 dark:border-gray-700"
                  title="格式化设置"
                >
                  <Icon icon="tabler:settings" class="w-4 h-4 text-gray-600 dark:text-gray-400" />
                </button>
                <!-- 格式化按钮 -->
                <button 
                  @click="handleFormatText"
                  class="p-2 text-blue-600 dark:text-blue-400
                         hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-r-lg
                         disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0"
                  :disabled="!editor.currentChapter"
                  title="格式化文本"
                >
                  <Icon icon="tabler:wand" class="w-4 h-4" />
                </button>
              </div>
              
              <!-- 索引按钮 -->
              <button 
                v-if="editor.currentChapter"
                @click="handleSubmitIndex"
                class="px-2 py-1.5 text-xs font-medium text-blue-600 dark:text-blue-400
                       hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-md
                       disabled:opacity-50 disabled:cursor-not-allowed"
                :disabled="!editor.currentChapter || indexSubmitting || isOverLimit || editor.isDiffMode"
                :title="editor.isDiffMode ? '请先接受或拒绝修改' : isOverLimit ? `文章超过${editor.MAX_CONTENT_LENGTH}字，无法提交索引` : '索引这个文章可以极大提高AI理解能力和写作效率'">
                {{ indexSubmitting ? '提交中...' : '索引' }}
              </button>
            </div>
            
            <!-- 中间：AI按钮 -->
            <div class="flex items-center justify-center flex-shrink-0">
              <button 
                @click="toggleMobileView"
                class="w-9 h-9 relative flex items-center justify-center"
              >
                <!-- 主背景 - 更鲜艳的渐变 -->
                <div class="absolute inset-0 bg-gradient-to-tr from-blue-700 via-indigo-500 to-fuchsia-600 rounded-xl"></div>
                
                <!-- 全息效果层 -->
                <div class="absolute inset-0 rounded-xl overflow-hidden mix-blend-overlay">
                  <div class="w-full h-full bg-[linear-gradient(135deg,rgba(255,255,255,0.3)_0%,rgba(255,255,255,0)_50%,rgba(255,255,255,0.3)_100%)]"></div>
                </div>
                
                <!-- 网格纹理 - 更明显 -->
                <div class="absolute inset-0 rounded-xl overflow-hidden">
                  <div class="w-full h-full opacity-20 bg-[linear-gradient(90deg,transparent_9px,rgba(255,255,255,0.8)_10px,transparent_11px),linear-gradient(0deg,transparent_9px,rgba(255,255,255,0.8)_10px,transparent_11px)] bg-[size:10px_10px]"></div>
                </div>
                
                <!-- 内部光晕 -->
                <div class="absolute inset-[2px] rounded-[9px] bg-gradient-to-br from-blue-400/40 via-indigo-500/20 to-purple-600/40"></div>
                
                <!-- 边缘发光 -->
                <div class="absolute inset-0 rounded-xl border border-white/30"></div>
                
                <!-- 中心光点 -->
                <div class="absolute inset-0 flex items-center justify-center">
                  <div class="w-5 h-5 rounded-full bg-gradient-to-r from-cyan-300 to-blue-300 opacity-30 blur-sm"></div>
                </div>
                
                <!-- 文字 - 更大更醒目 -->
                <div class="relative z-10">
                  <span class="text-base font-black tracking-widest text-white" style="text-shadow: 0 0 5px rgba(255,255,255,0.5);">AI</span>
                </div>
              </button>
            </div>
            
            <!-- 右侧：保存状态和保存按钮 -->
            <div class="flex items-center gap-2 flex-1 justify-end">
              <!-- 字数统计 -->
              <div v-if="isOverLimit" class="text-xs text-red-500 dark:text-red-400">
                {{ contentLength }}/{{ editor.MAX_CONTENT_LENGTH }}
              </div>
              
              <!-- 保存状态 / 只读状态 -->
              <div class="text-xs transition-opacity duration-200"
                   :class="{
                     'opacity-0': !editor.isDiffMode && !editor.autoSaveStatus,
                     'text-blue-500 dark:text-blue-400': editor.isDiffMode,
                     'text-green-500 dark:text-green-400': !editor.isDiffMode && editor.autoSaveStatus === '已保存',
                     'text-green-500 dark:text-green-400': !editor.isDiffMode && editor.autoSaveStatus !== '已保存' && !isLocalSaveOnly,
                     'text-orange-500 dark:text-orange-400': !editor.isDiffMode && isLocalSaveOnly
                   }">
                {{ editor.isDiffMode ? '只读模式' : editor.autoSaveStatus }}
              </div>
              
              <!-- 保存按钮 -->
              <button @click="handleSave"
                      class="px-2 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-200
                            hover:bg-gray-100 dark:hover:bg-gray-800 rounded-md
                            disabled:opacity-50 disabled:cursor-not-allowed"
                      :disabled="editor.saving || editor.isDiffMode"
                      :title="editor.isDiffMode ? '请先接受或拒绝修改' : ''">
                {{ editor.saving ? '保存中...' : '保存' }}
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- AI对话区域 - 占据一个屏幕宽度 -->
      <div class="w-screen h-full flex-shrink-0 snap-start">
        <NovelSideBar 
          position-type="relative"
          class="h-full"
        />
      </div>
    </div>

    <!-- PC端布局 - 保持原样 -->
    <div v-else class="flex-1 overflow-auto h-full" ref="scrollContainerRef">
      <main class="h-full flex flex-col min-h-full">

        <!-- 角色按钮组件 -->
        <!-- <div class="z-10">
          <CharacterButton
            :characters="characters"
            :loading="loadingCharacters"
            @add="handleAddCharacter"
            @update="handleUpdateCharacter"
          />
        </div> -->
        <!-- 暂时不启用 -->
        <!-- 大纲按钮组件 -->
        <!-- <div class="z-10">
          <OutlineButton
            :content="outline.content"
            :update-time="outline.updateTime"
            :loading="loadingOutline"
            @update="handleUpdateOutline"
          />
        </div> -->


        <div v-if="!detailOutlineStore.isInOutlineWorkspace" class="absolute top-0  left-0 z-[10] bg-white dark:bg-gray-900  right-0  border-b border-gray-100 dark:border-gray-800">
          <div class="w-full">
            <!-- 主内容区域 - 1:3:2 比例布局 -->
            <div class="w-full pt-4 pr-4 pl-4 pb-[11px]">
              <div class="max-w-6xl flex items-center">
                <!-- 左栏：格式化按钮区域 (1/6) -->
                <div class="flex-1 flex items-center justify-start pl-4 gap-2 min-w-[200px]">
                <!-- 侧边栏切换按钮 -->
                <button @click="indexStore.toggleSidebar()" 
                        class="md:hidden p-1.5 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors flex-shrink-0">
                  <Icon icon="tabler:menu-2" class="w-5 h-5 text-gray-600 dark:text-gray-400" />
                </button>
                
                <!-- PC端格式化功能按钮组 -->
                <div v-if="editor.currentChapter" class="flex items-center flex-shrink-0">
                  <!-- 设置按钮 -->
                  <button 
                    @click="showFormatSettings = true"
                    class="p-2 rounded-l-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors flex-shrink-0 border-r border-gray-200 dark:border-gray-700"
                    title="格式化设置"
                  >
                    <Icon icon="tabler:settings" class="w-4 h-4 text-gray-600 dark:text-gray-400" />
                  </button>
                  <!-- 格式化按钮 -->
                  <button 
                    @click="handleFormatText"
                    class="flex items-center gap-1 px-3 py-2 text-sm font-medium text-blue-600 dark:text-blue-400
                           hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-r-lg
                           disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                    :disabled="!editor.currentChapter"
                    title="格式化文本"
                  >
                    <Icon icon="tabler:wand" class="w-4 h-4" />
                    格式化
                  </button>
                </div>
              </div>
              
              <!-- 中栏：标题区域 (3/6 = 1/2) -->
              <div class="flex-[3] text-center px-4">
                <input v-if="editor.currentChapter"
                       v-model="editor.currentChapter.title"
                       @change="handleTitleChange"
                       class="w-full text-2xl font-medium bg-transparent border-none outline-none text-center
                              text-gray-900 dark:text-gray-100 placeholder-gray-400
                              dark:placeholder-gray-600"
                       placeholder="请输入文章标题">
                <div v-else class="w-full text-lg text-gray-400 dark:text-gray-600 text-center">
                  请选择或创建文章
                </div>
              </div>
              
              <!-- 右栏：保存按钮区域 (2/6) -->
              <div class="flex-[2] flex items-center justify-end pr-8 gap-2 min-w-[240px]">
                <!-- 字数统计 -->
                <span 
                  v-if="isOverLimit"
                  class="text-xs text-red-500 dark:text-red-400 whitespace-nowrap"
                >
                  {{ contentLength }}/{{ editor.MAX_CONTENT_LENGTH }}
                </span>
                
                <!-- 保存状态 / 只读状态 -->
                <span class="text-xs transition-opacity duration-200 whitespace-nowrap"
                      :class="{
                        'opacity-0': !editor.isDiffMode && !editor.autoSaveStatus,
                        'text-blue-500 dark:text-blue-400': editor.isDiffMode,
                        'text-green-500 dark:text-green-400': !editor.isDiffMode && editor.autoSaveStatus === '已保存',
                        'text-yellow-500 dark:text-yellow-400': !editor.isDiffMode && editor.autoSaveStatus !== '已保存' && !isLocalSaveOnly,
                        'text-orange-500 dark:text-orange-400': !editor.isDiffMode && isLocalSaveOnly
                      }">
                  {{ editor.isDiffMode ? '只读模式 ' : editor.autoSaveStatus }}
                </span>
                
                <!-- 保存按钮 -->
                <button @click="handleSave"
                        class="px-2 py-1 text-xs font-medium text-gray-700 dark:text-gray-200
                               hover:bg-gray-100 dark:hover:bg-gray-800 rounded
                               disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                        :disabled="editor.saving || editor.isDiffMode"
                        :title="editor.isDiffMode ? '请先接受或拒绝修改' : ''">
                  {{ editor.saving ? '保存中...' : '保存' }}
                </button>

                <!-- 索引按钮 -->
                <a-tooltip 
                  :title="editor.isDiffMode ? '请先接受或拒绝修改' : isOverLimit ? `文章超过${editor.MAX_CONTENT_LENGTH}字，无法提交索引` : '索引这个文章可以极大提高AI理解能力和写作效率'" 
                  placement="top" 
                >
                  <button 
                    @click="handleSubmitIndex"
                    class="px-2 py-1 text-xs font-medium text-blue-600 dark:text-blue-400
                           hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded
                           disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                    :disabled="!editor.currentChapter || indexSubmitting || isOverLimit || editor.isDiffMode">
                    {{ indexSubmitting ? '提交中...' : '索引' }}
                  </button>
                </a-tooltip>
              </div>
              </div>
            </div>
          </div>
        </div>
        <div v-if="!detailOutlineStore.isInOutlineWorkspace" class="min-h-[100px]"></div>
        <div class="flex-1 h-full">
          <div class="w-full h-full min-h-full">
            <!-- 大纲工作台模式 -->
            <OutlineWorkspace v-if="detailOutlineStore.isInOutlineWorkspace" class="w-full h-full" />
            
            <!-- 编辑器模式 -->
            <div v-else class="w-full h-full min-h-full">
              <div v-if="editor.currentChapter" class="relative w-full h-full min-h-full monaco-editor-container">
                <MonacoEditorSimple
                  v-model="editor.content"
                  :draft-content="editor.draftContent"
                  class="w-full h-full outline-none resize-none absolute inset-0 overflow-hidden break-all"
                  :style="{ padding: textareaPadding }"
                  :placeholder="editorPlaceholder"
                  language="plaintext"
                  theme="auto"
                  :scroll-beyond-last-line="true"
                  :minimap="true"
                  :mouse-wheel-zoom="true"
                  :line-height="26"
                />
              </div>
              <div v-else class="h-full flex items-center justify-center">
                <div class="text-lg text-gray-400 dark:text-gray-600">
                  请选择或创建文章以开始编辑
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <!-- 字数限制警告 (PC端) - 已改用notification -->

      <!-- 向下滚动按钮 -->
      <button
        v-show="showScrollButton"
        @click="scrollToBottom"
        class="fixed bottom-6 left-1/2 -translate-x-1/2 p-2 rounded-full bg-gray-800/30 dark:bg-gray-200/30
               hover:bg-gray-800/70 dark:hover:bg-gray-200/70 transition-all duration-200
               text-white dark:text-gray-800 z-50"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
          <path fill-rule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clip-rule="evenodd" />
        </svg>
      </button>
    </div>



    <div v-if="!indexStore.isMobile" class="h-full overflow-hidden" 
    :class="{
      'w-0': sidebarPosition === 'absolute',
    }"
    :style="sidebarPosition === 'relative' ? 
      { width: `${sidebarWidth}px` } : 
      {}"
    >
      <NovelSideBar 
      :position-type="sidebarPosition" 
      @toggle-position="toggleSidebarPosition"
      @width-change="handleSidebarWidthChange"
    />
    </div>
    
    <!-- 格式化设置弹窗 -->
    <a-modal
      v-model:open="showFormatSettings"
      title="格式化设置"
      :width="500"
      @ok="saveFormatSettings"
      ok-text="保存"
      cancel-text="取消"
    >
      <div class="space-y-6">
        <!-- 段落开头格式 -->
        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            段落开头格式
          </label>
          <a-radio-group v-model:value="editor.formatSettings.indentType" class="w-full">
            <div class="space-y-2">
              <a-radio value="fullWidth">
                <span class="ml-2">全角空格</span>
              </a-radio>
              <a-radio value="halfWidth">
                <span class="ml-2">半角空格</span>
              </a-radio>
              <a-radio value="tab">
                <span class="ml-2">制表符（Tab）</span>
              </a-radio>
            </div>
          </a-radio-group>
        </div>
        
        <!-- 换行格式 -->
        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            段落间距
          </label>
          <a-radio-group v-model:value="editor.formatSettings.lineSpacing" class="w-full">
            <div class="space-y-2">
              <a-radio value="single">
                <span class="ml-2">单行间距（段落直接相连）</span>
              </a-radio>
              <a-radio value="double">
                <span class="ml-2">双行间距（段落间有空行）</span>
              </a-radio>
            </div>
          </a-radio-group>
        </div>
        
        <!-- 智能拆分长句 -->
        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            智能拆分长句
          </label>
          <a-checkbox v-model:checked="editor.formatSettings.smartSplit">
            <span class="ml-2">自动在句号、问号、叹号后换行</span>
          </a-checkbox>
          <div class="text-xs text-gray-500 dark:text-gray-400 mt-1 ml-6">
            检测到[。]」「！」「？」符号时，自动将后续内容拆分为新段落
          </div>
        </div>
      </div>
    </a-modal>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, nextTick, watch, h } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { message, Tooltip as ATooltip, notification, Modal as AModal, RadioGroup as ARadioGroup, Radio as ARadio, Checkbox as ACheckbox } from 'ant-design-vue'
import { debounce } from 'lodash-es'
import { Icon } from "@iconify/vue"
import CharacterButton from './CharacterButton.vue'
import { characterAPI } from '@/api/character.js'
import OutlineButton from './OutlineButton.vue'
import { outlineAPI } from '@/api/outline.js'
import { useEditorStore } from '@/stores/editorStore.js'
import { useDetailOutlineStore } from '@/stores/detailOutlineStore.js'
import { useIndexStore } from '@/stores/index.js'
import NovelSideBar from './NovelSideBar.vue'
import { chapterAPI } from '@/api/chapter.js'
// 新增：导入ChatText组件
import ChatText from '@/components/AI/chat/text.vue'
import { useChatStore } from '@/stores/chatStroe.js'
import MonacoEditorSimple from '@/components/Editor/MonacoEditorSimple.vue'
import OutlineWorkspace from '@/views/novel/outlineWorkspace/index.vue'

// 定义常量
const SIDEBAR_WIDTH = 520
// 定义最大字数限制 - 使用editorStore中的常量
// const MAX_CONTENT_LENGTH = 15000

const indexStore = useIndexStore()
const route = useRoute()
const router = useRouter()
const editor = useEditorStore()
const detailOutlineStore = useDetailOutlineStore()
// textareaRef 不再需要，Tiptap 自己管理 DOM
// const textareaRef = ref(null) 
const scrollContainerRef = ref(null)
const showScrollButton = ref(false)
const indexSubmitting = ref(false) // 添加索引提交状态
// 字数状态
const contentLength = computed(() => editor.content.length)
// 是否超过字数限制
const isOverLimit = computed(() => contentLength.value > editor.MAX_CONTENT_LENGTH)
// 本地保存状态 - 使用editorStore中的状态
const isLocalSaveOnly = computed(() => editor.isLocalSaveOnly)

// 以下关于textarea高度调整的函数全部不再需要
// const adjustTextareaHeight = ...
// const debouncedAdjustHeight = ...
// watch(()=> editor.content, debouncedAdjustHeight)

// 创建自动保存函数
const autoSave = editor.createAutoSave(2000)

// 角色列表数据和加载状态
const characters = ref([])
const loadingCharacters = ref(false)

// 大纲相关状态
const outline = ref({ content: '', updateTime: 0 })
const loadingOutline = ref(false)
const rightPadding = ref(`${SIDEBAR_WIDTH}px`);
const sidebarWidth = ref(SIDEBAR_WIDTH)

// 滑动提示相关
const showSwipeHint = ref(false)

// 关闭滑动提示并记住选择
const dismissSwipeHint = () => {
  showSwipeHint.value = false
  localStorage.setItem('novel_swipe_hint_dismissed', 'true')
}

// 显示字数限制通知
const showLengthLimitNotification = () => {
  notification.warning({
    message: '文章长度超过限制',
    description: `文章已超过 ${editor.MAX_CONTENT_LENGTH} 字，并且 Agent AI 将无法阅读和修改此章节。当前仅在本地保存，不会同步到云端。`,
    duration: 10,
    placement: 'bottomRight',
    icon: () => h(Icon, { icon: 'tabler:alert-triangle', class: 'text-amber-500' }),
    onClose: () => {
      localStorage.setItem('novel_length_warning_dismissed', 'true')
    },
    key: 'length-limit-notification'
  })
}

// 检查是否需要显示滑动提示
const checkSwipeHintStatus = () => {
  if (indexStore.isMobile) {
    const dismissed = localStorage.getItem('novel_swipe_hint_dismissed')
    if (!dismissed) {
      // 延迟显示提示，给页面加载一些时间
      setTimeout(() => {
        showSwipeHint.value = true
      }, 100)
    }
  }
}

// 新增：处理ChatText组件发出的替换内容事件
const handleReplaceContent = (content) => {
  // 直接调用editorStore中的方法
  editor.replaceContent(content)
  message.success('内容已替换到编辑器，记得保存')
}

// 新增：处理ChatText组件发出的追加内容事件
const handleAppendContent = (content) => {
  // 直接调用editorStore中的方法
  editor.appendContent(content)
  message.success('内容已追加到编辑器，记得保存')
  
  // 可选：滚动到底部以查看追加的内容
  nextTick(() => {
    if (scrollContainerRef.value) {
      scrollToBottom()
    }
  })
}

// 提交章节索引
const handleSubmitIndex = async () => {
  if (!editor.currentChapter || !editor.novelId) {
    message.warning('请先选择文章')
    return
  }

  // 检查字数是否超过限制
  if (isOverLimit.value) {
    message.warning(`文章超过${editor.MAX_CONTENT_LENGTH}字，无法提交索引。请减少文章字数。`)
    showLengthLimitNotification()
    return
  }

  try {
    // 先保存当前内容，确保索引的是最新内容
    await handleSave()
    
    indexSubmitting.value = true
    await chapterAPI.submitIndex({
      novelId: editor.novelId,
      chapterId: editor.currentChapterId
    })
    
    message.success('索引提交成功，正在后台处理中')
    
    // 触发章节列表索引状态刷新
    setTimeout(() => {
      // 通过store触发章节索引状态刷新
      editor.refreshChapterIndexStatus()
    }, 500)
    
  } catch (error) {
    console.error('提交索引失败:', error)
  } finally {
    indexSubmitting.value = false
  }
}

// 计算 textarea 的 padding
const textareaPadding = computed(() => {
  return indexStore.isMobile ? '0px' : '0px 0px 0px 20px'
})

// 动态计算 placeholder
const editorPlaceholder = computed(() => {
  if (indexStore.isMobile) {
    return '在这里开始你的故事...'
  }
  return '在这里开始你的故事，Ctrl + 滚轮缩放字体'
})

// handlePaste 不再需要
// const handlePaste = ...

// 获取角色列表
const fetchCharacters = async () => {
  try {
    loadingCharacters.value = true
    const res = await characterAPI.getList(route.params.novelId)
    characters.value = res.data
  } catch (error) {
    message.error('获取角色列表失败')
  } finally {
    loadingCharacters.value = false
  }
}

// 获取大纲内容
const fetchOutline = async () => {
  try {
    loadingOutline.value = true
    const res = await outlineAPI.getDetail(route.params.novelId)
    outline.value = res.data
  } catch (error) {
    message.error('获取大纲失败')
  } finally {
    loadingOutline.value = false
  }
}
// 创建新章节
const handleCreateChapter = async () => {
  try {
    const res = await chapterAPI.create({
      novelId: route.params.novelId,
      title: '未命名作品'
    })
    await editor.fetchChapters(route.params.novelId)
    
    // 在章节创建后，章节列表已经通过store中的fetchChapters方法更新
    // 选择新创建的章节（第一个章节）
    if (editor.chapters.length > 0) {
      await selectChapter(editor.chapters[0])
    }
  } catch (error) {
    message.error('创建文章失败')
    console.error('创建文章失败:', error)
  }
}

// 保存内容
const handleSave = async () => {
  if (!editor.currentChapterId) return;
  if (editor.isDiffMode) {
    message.warning('请先接受或拒绝修改')
    return
  }

  // 检查字数是否超过限制
  if (isOverLimit.value) {
    // 如果超过限制，显示通知并只保存到本地
    showLengthLimitNotification();
    
    // 保存到本地存储
    if (editor.saveToLocalStorage()) {
      // 已经通过notification显示了提示，这里不再重复提示
    } else {
      message.error('本地保存失败，请手动复制文章内容以防丢失。');
    }
    
    return;
  }
  
  // 字数在限制内，正常保存到服务器
  try {
    const result = await editor.saveChapter();
    if (!result) {
      message.error('保存失败');
    }
  } catch (error) {
    message.error('保存异常');
    console.error('保存异常:', error);
  }
}

// 内容变化时触发自动保存 - 逻辑简化
const debouncedAutoSave = debounce(() => {
  editor.autoSaveStatus = '输入中...'

  // 检查字数是否超过限制
  if (isOverLimit.value) {
    const dismissed = localStorage.getItem('novel_length_warning_dismissed')
    if (!dismissed) {
      showLengthLimitNotification()
    }
  }

  autoSave()
}, 100)

// 侦听内容变化以触发自动保存
watch(() => editor.content, debouncedAutoSave)


// 标题变化时更新
const handleTitleChange = async () => {
  if (!editor.currentChapter) return

  try {
    await editor.updateChapterTitle()
  } catch (error) {
    message.error('更新标题失败')
  }
}


// 添加 Ctrl+S 快捷键保存
const handleKeyboardSave = async (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 's') {
    e.preventDefault() // 阻止浏览器默认的保存行为
    if (editor.isDiffMode) {
      message.warning('审阅模式下无法保存编辑，请先审阅')
      return
    }
    await handleSave() // 使用 await 确保保存完成
  }
}

// 检查滚动位置
const checkScroll = () => {
  if (!scrollContainerRef.value) return

  const { scrollTop, scrollHeight, clientHeight } = scrollContainerRef.value
  // 如果距离底部超过100px就显示按钮
  showScrollButton.value = scrollHeight - scrollTop - clientHeight > 100
}

// 滚动到底部
const scrollToBottom = () => {
  if (!scrollContainerRef.value) return

  scrollContainerRef.value.scrollTo({
    top: scrollContainerRef.value.scrollHeight,
    behavior: 'smooth'
  })
}

// 添加侧边栏定位状态
const sidebarPosition = ref('relative') // 'absolute' | 'relative'

// 切换侧边栏定位
const toggleSidebarPosition = () => {
  sidebarPosition.value = sidebarPosition.value === 'absolute' ? 'relative' : 'absolute'
}

// 监听侧边栏状态变化,调整主编辑区域样式
watch(sidebarPosition, (newPosition) => {
  if (newPosition === 'relative') {
    rightPadding.value = '0px'
  } else {
    rightPadding.value = `${SIDEBAR_WIDTH}px`
  }
})

const handleSidebarWidthChange = (width) => {
  sidebarWidth.value = width
}

// --- 移动端视图切换逻辑 ---
const currentMobileView = ref('editor') // 'editor' | 'ai'

const toggleMobileView = () => {
  const targetView = 'ai';
  scrollToView(targetView);
}

const scrollToView = (view) => {
  if (mobileContainer.value) {
    const scrollLeft = view === 'ai' ? mobileContainer.value.scrollWidth / 2 : 0;
    mobileContainer.value.scrollTo({
      left: scrollLeft,
      behavior: 'smooth'
    });
  }
}

const handleMobileScroll = debounce(() => {
  if (!mobileContainer.value) return;
  const scrollLeft = mobileContainer.value.scrollLeft;
  const containerWidth = mobileContainer.value.clientWidth;
  if (scrollLeft < containerWidth / 2) {
    currentMobileView.value = 'editor';
    
  } else {
    currentMobileView.value = 'ai';
    
  }
}, 100)

// --- 移动端视图切换逻辑结束 ---


// 初始化时检查是否有章节
onMounted(async () => {
  try {
    const currentNovelId = route.params.novelId
    
    // 初始化格式化设置
    editor.initFormatSettings()
    
    // 初始化聊天记录
    const chatStore = useChatStore()
    await chatStore.init()
    
    // 先加载小说信息、章节列表和角色列表
    await Promise.all([
      editor.fetchNovel(currentNovelId),
      editor.fetchChapters(currentNovelId),
      editor.fetchCharacters(currentNovelId)
    ])
    // 加载完成后再获取索引状态
    await editor.fetchAllChaptersIndexStatus()
    
    // --- 从localStorage读取并尝试恢复选中的章节 ---
    const lastSelectedChapterId = localStorage.getItem(`selectedChapter_${currentNovelId}`);
    let selectedChapter = null;
    
    if (lastSelectedChapterId && editor.chapters.length > 0) {
      selectedChapter = editor.chapters.find(c => c.chapterId === lastSelectedChapterId);
    }
    
    // 如果找到了持久化的章节，则选中它
    if (selectedChapter) {
      await editor.selectChapter(selectedChapter)
      
      // 如果恢复的是本地内容且超过字数限制，显示通知
      if (editor.isLocalSaveOnly && editor.content.length > editor.MAX_CONTENT_LENGTH) {
        showLengthLimitNotification()
      }
    } else if (editor.chapters.length > 0) {
      // 如果没有持久化记录或找不到章节，默认选择第一个章节
      await editor.selectChapter(editor.chapters[0])
    } else {
      // 如果没有章节，自动创建一个新章节
      await handleCreateChapter()
    }
    // ----------------------------------------------
    
    document.addEventListener('keydown', handleKeyboardSave)
    // 添加滚动监听
    scrollContainerRef.value?.addEventListener('scroll', checkScroll)
    
    // 检查是否需要显示滑动提示
    checkSwipeHintStatus()
  } catch (error) {
    console.error('初始化失败:', error)
    message.error('加载失败')
    router.back()
  }
})

// 离开页面前保存和清理
onBeforeUnmount(async () => {
  if (editor.content && editor.currentChapterId) {
    // 检查字数是否超过限制
    if (editor.content.length > editor.MAX_CONTENT_LENGTH) {
      // 如果超过限制，只保存到本地
      editor.saveToLocalStorage();
    } else {
      // 字数在限制内，正常保存到服务器
      await handleSave();
    }
  }
  document.removeEventListener('keydown', handleKeyboardSave)
  editor.clearEditor()

  // 移除滚动监听
  scrollContainerRef.value?.removeEventListener('scroll', checkScroll)
})

// 添加角色
const handleAddCharacter = async (character) => {
  try {
    const { tempId, ...characterData } = character
    await characterAPI.create({
      novelId: route.params.novelId,
      ...characterData
    })
    fetchCharacters()
  } catch (error) {
    message.error('添加角色失败')
  }
}

// 更新角色
const handleUpdateCharacter = async (character) => {
  try {
    const { tempId, ...characterData } = character
    await characterAPI.update({
      novelId: route.params.novelId,
      ...characterData
    })
    fetchCharacters()
  } catch (error) {
    message.error('更新角色失败')
  }
}

// 更新大纲内容
const handleUpdateOutline = async (content) => {
  try {
    await outlineAPI.save({
      novelId: route.params.novelId,
      content
    })
    // 更新成功后重新获取大纲信息（为了获取最新的更新时间）
    fetchOutline()
  } catch (error) {
    message.error('保存大纲失败')
  }
}

// handleKeydown 不再需要
// const handleKeydown = ...

// 移动视图容器引用
const mobileContainer = ref(null)

// 格式化设置相关
const showFormatSettings = ref(false)

// 保存格式化设置
const saveFormatSettings = () => {
  editor.saveFormatSettings(editor.formatSettings)
  message.success('格式化设置已保存')
  showFormatSettings.value = false
}

// 处理格式化文本 - 直接触发store中的格式化
const handleFormatText = () => {
  if (!editor.currentChapter || !editor.content) {
    message.warning('没有内容可以格式化')
    return
  }
  
  // 触发格式化，Monaco编辑器会监听并执行
  editor.triggerFormatText()
}

// 选择章节
const selectChapter = async (chapter) => {
  // 现在完全委托给editorStore处理
  await editor.selectChapter(chapter);
};

</script>

<style scoped>
@keyframes swipe-left {
  0% {
    transform: translateX(10px);
    opacity: 0.5;
  }
  70% {
    transform: translateX(-5px);
    opacity: 1;
  }
  100% {
    transform: translateX(-10px);
    opacity: 0.5;
  }
}

.animate-swipe-left {
  animation: swipe-left 1.5s infinite;
}

.animate-pulse {
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.8;
  }
}

/* 确保编辑器容器高度100% */
.monaco-editor-container {
  height: 100% !important;
  min-height: 100% !important;
}

.monaco-editor-container > * {
  height: 100% !important;
  min-height: 100% !important;
}

/* 修复flex容器高度问题 */
.flex-1 {
  min-height: 0;
}

/* main.h-full {
  height: 100vh !important;
  min-height: 100vh !important;
} */

/* 修复overflow-auto容器的高度 */
.overflow-auto {
  height: 100% !important;
}
</style>
