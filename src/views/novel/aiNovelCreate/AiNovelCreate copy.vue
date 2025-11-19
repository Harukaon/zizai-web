<template>
  <div class="flex flex-col h-full bg-white dark:bg-gray-900 selection:bg-gray-200 selection:text-gray-800 dark:selection:bg-gray-700 dark:selection:text-gray-100">
    <!-- 固定头部 -->
    <header class="sticky top-0 z-20 bg-white dark:bg-gray-900 px-4 sm:px-6 py-3">
      <div class="flex items-center justify-between w-full mx-auto">
        <!-- 左侧按钮 -->
        <div class="flex items-center space-x-2">
          <button @click="goBack" title="返回上一页" class="p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-200/70 dark:hover:bg-gray-700/70 hover:text-gray-700 dark:hover:text-gray-200 t-colors t-d">
        <Icon icon="ant-design:arrow-left-outlined" class="text-xl" />
      </button>
          <button v-if="indexStore.isMobile" @click="toggleSidebar" title="切换侧边导航" class="p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-200/70 dark:hover:bg-gray-700/70 hover:text-gray-700 dark:hover:text-gray-200 t-colors t-d">
        <Icon icon="tabler:menu-2" class="text-xl" />
      </button>
    </div>
        <!-- 右侧按钮 -->
        <div>
          <button @click="goToTraditionalCreate" title="传统方式创建新作品" class="px-3 py-2 rounded-lg text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-200/70 dark:hover:bg-gray-700/70 hover:text-gray-800 dark:hover:text-gray-200 t-colors t-d">
        传统新建小说
      </button>
    </div>
      </div>
    </header>

    <!-- 主要内容区域 -->
    <main :class="[
      'flex-grow w-full mx-auto',
      isChatStarted 
        ? 'overflow-hidden flex' /* 添加flex布局 */
        : 'overflow-y-auto pt-8 pb-8 items-center'
    ]">
      <!-- 左侧聊天区域 - 聊天开始后显示 -->
      <div v-if="isChatStarted" 
           class="flex flex-col h-full relative"
           :class="{'flex-1': !showRightPanel}"
           :style="showRightPanel ? { width: leftPanelWidth + 'px' } : {}">
        <!-- 聊天消息列表 -->
        <ChatMessageList 
          :messages="chatMessages" 
          ref="chatListRef" 
          class="flex-grow overflow-y-auto w-full chat-list-area pt-4" 
          @scroll="handleScroll"
          @novel-selected="handleNovelSelected"
          @outline-selected="handleOutlineAction"
          @character-selected="handleCharacterSelected"
          @outline-content="handleOutlineContent"
          @character-content="handleCharacterContent"
        />

        <!-- 输入框区域 (在聊天开始后会固定在底部) -->
        <div class="w-full transition-all duration-300 ease-in-out shrink-0 pb-4 sticky bottom-0 bg-white dark:bg-gray-900 z-10 chat-input-area flex justify-center">
          <div class="relative w-full max-w-3xl">
            <!-- 取消生成按钮 -->
            <div v-if="isLoading" class="mb-3 flex justify-center">
              <button 
                @click="cancelGeneration" 
                class="px-4 py-2 text-sm bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 
                       border border-gray-200 dark:border-gray-700 rounded-full 
                       shadow-sm hover:shadow hover:bg-gray-50 dark:hover:bg-gray-700 
                       transition-all duration-200 ease-in-out flex items-center"
              >
                <Icon icon="tabler:x" class="mr-1.5 text-gray-500 dark:text-gray-400" />
                取消生成
              </button>
            </div>
            
            <!-- 创建准备就绪按钮 - 当三个组件都选择后显示 -->
            <div v-if="allComponentsSelected && !isLoading" class="mb-3 flex justify-center">
              <button 
                @click="showConfirmationModal = true" 
                class="px-4 py-2 bg-gradient-to-r from-green-500 to-teal-500 hover:from-green-600 hover:to-teal-600
                       text-white rounded-full shadow-sm hover:shadow
                       transition-all duration-200 ease-in-out flex items-center"
              >
                <Icon icon="tabler:book" class="mr-1.5" />
                小说创作就绪，点击查看
              </button>
            </div>
            
          <AiInputBox 
            v-model="currentUserInput" 
            @submit="handleUserSubmit"
            @openInfoModal="showInfoModal = true"
            @openOutlineModal="showOutlineModal = true"
            @openCharacterModal="showCharacterModal = true"
            @openHistoryModal="showHistoryPanel"
            :placeholder="'输入您的想法，与AI一同创作...'"
            ref="aiInputBoxRef"
            :disabled="false"
            :hasSelectedNovel="!!selectedNovelInfo.title"
            :hasSelectedOutline="hasSelectedOutline"
            :hasSelectedCharacters="hasSelectedCharacters"
          />
          </div>
        </div>
      </div>

      <!-- 分割线和右侧面板的动画包装器 -->
      <transition name="slide-fade">
        <div v-if="isChatStarted && showRightPanel" class="flex flex-1">
          <!-- 分割线 -->
          <div @mousedown="startResize"
              class="w-1.5 cursor-col-resize bg-gray-200 dark:bg-gray-700 hover:bg-blue-500 dark:hover:bg-blue-500 transition-colors duration-200 flex-shrink-0">
          </div>

          <!-- 右侧文档区域 - 聊天开始后显示 -->
          <div class="hidden md:flex flex-1 flex-col h-full bg-gray-50 dark:bg-gray-800">
            <!-- 文档编辑器标签页 -->
            <div class="flex border-b border-gray-200 dark:border-gray-700">
              <button 
                @click="activeDocTab = 'info'"
                :class="[
                  'px-4 py-3 font-medium text-sm transition-colors',
                  activeDocTab === 'info' 
                    ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400' 
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
                ]"
              >
                小说信息
              </button>
              <button 
                @click="activeDocTab = 'outline'"
                :class="[
                  'px-4 py-3 font-medium text-sm transition-colors',
                  activeDocTab === 'outline' 
                    ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400' 
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
                ]"
              >
                大纲
              </button>
              <button 
                @click="activeDocTab = 'characters'"
                :class="[
                  'px-4 py-3 font-medium text-sm transition-colors',
                  activeDocTab === 'characters' 
                    ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400' 
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
                ]"
              >
                角色
              </button>
            </div>
            
            <!-- 文档内容区域 -->
            <div class="flex-grow overflow-auto p-4">
              <!-- 小说信息 -->
              <div v-if="activeDocTab === 'info'" class="h-full">
                <div v-if="selectedNovelInfo.title" class="bg-white dark:bg-gray-700 rounded-lg p-4 shadow-sm">
                  <h2 class="text-xl font-bold text-gray-800 dark:text-gray-100 mb-2">{{ selectedNovelInfo.title }}</h2>
                  <div class="prose dark:prose-invert max-w-none">
                    <p class="whitespace-pre-wrap text-gray-600 dark:text-gray-300">{{ selectedNovelInfo.description }}</p>
                  </div>
                </div>
                <div v-else class="flex flex-col items-center justify-center h-full text-gray-400 dark:text-gray-500">
                  <Icon icon="tabler:file-unknown" class="text-5xl mb-2" />
                  <p>尚未生成小说信息</p>
                  <p class="text-sm mt-1">与AI对话，创建您的小说</p>
                </div>
              </div>
              
              <!-- 大纲 -->
              <div v-if="activeDocTab === 'outline'" class="h-full">
                <div v-if="outlineContent" class="bg-white dark:bg-gray-700 rounded-lg shadow-sm h-full flex flex-col">
                  <!-- Tiptap 编辑器 -->
                  <EditorContent :editor="editor" class="flex-grow overflow-hidden"/>
                </div>
                <div v-else class="flex flex-col items-center justify-center h-full text-gray-400 dark:text-gray-500">
                  <Icon icon="tabler:file-text" class="text-5xl mb-2" />
                  <p>尚未生成大纲</p>
                  <p class="text-sm mt-1">与AI对话，创建您的小说大纲</p>
                </div>
              </div>
              
              <!-- 角色 -->
              <div v-if="activeDocTab === 'characters'" class="h-full">
                <div v-if="selectedCharacters.length > 0" class="space-y-4">
                  <div v-for="(character, index) in selectedCharacters" :key="index" class="bg-white dark:bg-gray-700 rounded-lg p-3 shadow-sm">
                    <h3 class="text-md font-bold text-gray-800 dark:text-gray-100 mb-1.5">{{ character.name }}</h3>
                    <div v-for="(attr, attrIndex) in character.attributes" :key="attrIndex" class="mb-1">
                      <div class="flex">
                        <span class="font-medium text-gray-700 dark:text-gray-300 w-20 text-xs">{{ attr.key }}:</span>
                        <span class="text-gray-600 dark:text-gray-400 text-sm">{{ attr.value }}</span>
                      </div>
                    </div>
                  </div>
                </div>
                <div v-else class="flex flex-col items-center justify-center h-full text-gray-400 dark:text-gray-500">
                  <Icon icon="tabler:users" class="text-5xl mb-2" />
                  <p>尚未创建角色</p>
                  <p class="text-sm mt-1">与AI对话，创建您的小说角色</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </transition>

      <!-- 初始状态下的内容 - 只在聊天未开始时显示 -->
      <div v-if="!isChatStarted" class="w-full">
        <!-- 初始状态下的标题和副标题 -->
        <div class="text-center">
          <h1 class="text-3xl sm:text-[34px] font-semibold text-gray-800 dark:text-gray-100 mb-3 tracking-tight">
            字在AI · 小说启点
          </h1>
          <p class="text-base text-gray-600 dark:text-gray-400 max-w-lg mx-auto">
            快速生成小说信息及大纲
          </p>
        </div>

        <!-- 初始状态下的输入框 -->
        <div class="w-full transition-all duration-300 ease-in-out shrink-0 max-w-2xl mx-auto my-6">
          <AiInputBox 
            v-model="currentUserInput" 
            @submit="handleUserSubmit"
            :placeholder="'尝试输入您的小说类型,或者相关内容…'"
            ref="aiInputBoxRef"
            :disabled="false"
          />
        </div>

        <div class="w-full mt-10">
          <div class="mx-auto max-w-5xl px-4">
            <h3 class="text-[15px] font-medium text-gray-700 dark:text-gray-300 mb-3 px-1">
          试试这些灵感方向：
        </h3>
            
            <!-- 添加类型切换按钮组 -->
            <div class="flex justify-center mb-4">
              <div class="flex bg-gray-100 dark:bg-gray-800 rounded-lg p-1">
                <button 
                  @click="loadSuggestions('male')" 
                  :class="[
                    'px-4 py-1.5 text-sm rounded-md transition-all',
                    currentSuggestionType === 'male' 
                      ? 'bg-blue-500 text-white shadow-sm' 
                      : 'text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                  ]"
                >
                  男频灵感
                </button>
                <button 
                  @click="loadSuggestions('mix')" 
                  :class="[
                    'px-4 py-1.5 mx-1 text-sm rounded-md transition-all',
                    currentSuggestionType === 'mix' 
                      ? 'bg-purple-500 text-white shadow-sm' 
                      : 'text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                  ]"
                >
                  混合灵感
                </button>
                <button 
                  @click="loadSuggestions('female')" 
                  :class="[
                    'px-4 py-1.5 text-sm rounded-md transition-all',
                    currentSuggestionType === 'female' 
                      ? 'bg-pink-500 text-white shadow-sm' 
                      : 'text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                  ]"
                >
                  女频灵感
                </button>
              </div>
            </div>
            
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button 
              v-for="suggestion in suggestions" 
              :key="suggestion.text"
              @click="applySuggestion(suggestion.text)"
                class="flex items-center w-full p-3.5 bg-white dark:bg-gray-800 text-[#4D5562] dark:text-gray-300 text-sm
                       border border-gray-200/75 dark:border-gray-700 rounded-lg shadow-sm 
                       hover:bg-gray-50/70 dark:hover:bg-gray-700/70 hover:border-gray-300 dark:hover:border-gray-600
                       focus:outline-none focus:ring-1 focus:ring-gray-400 dark:focus:ring-gray-500 focus:border-gray-400 dark:focus:border-gray-500
                     transition-all duration-150 ease-in-out text-left group h-full"
            >
                <Icon :icon="suggestion.icon" class="mr-2.5 text-xl text-gray-400 dark:text-gray-500 group-hover:text-gray-700 dark:group-hover:text-gray-300 t-colors t-d flex-shrink-0" />
                <span class="flex-1 leading-snug line-clamp-2">{{ suggestion.text }}</span>
                <Icon icon="ant-design:arrow-right-outlined" class="ml-2 text-gray-400 dark:text-gray-500 group-hover:text-[#4D5562] dark:group-hover:text-gray-300 t-colors t-d flex-shrink-0" />
            </button>
            </div>
          </div>
        </div>

        <!-- 初始状态下的底部提示 -->
        <div class="pt-8 pb-6 text-center">
          <p class="text-xs text-gray-500 dark:text-gray-400">
            字在AI将根据您的描述自动创建小说框架和内容，您可以一键完成或进一步修改
          </p>
        </div>
      </div>
    </main>
    
    <!-- 弹窗组件 -->
    <NovelInfoModal 
      :visible="showInfoModal" 
      @close="showInfoModal = false"
      :novelInfo="selectedNovelInfo"
    />
    
    <NovelOutlineModal 
      :visible="showOutlineModal" 
      @close="showOutlineModal = false"
      v-model:outlineContent="outlineContent"
    />
    
    <NovelCharacterModal 
      :visible="showCharacterModal" 
      @close="showCharacterModal = false"
      :characters="selectedCharacters"
      v-model:characters="selectedCharacters"
    />
    
    <!-- 创建确认弹窗 -->
    <a-modal
      :open="showConfirmationModal"
      title="小说创作就绪"
      @cancel="showConfirmationModal = false"
      :footer="null"
      :maskClosable="true"
      :destroyOnClose="false"
      width="800px"
      class="novel-creation-modal"
    >
      <div class="space-y-4">
        <div class="bg-green-50 dark:bg-green-900/30 p-4 rounded-lg border border-green-200 dark:border-green-800/50">
          <p class="text-green-700 dark:text-green-300 font-medium">
            小说创作的基本要素已全部就绪，您可以继续对话完善，或创建新小说开始撰写。
          </p>
        </div>
        
        <a-tabs default-active-key="1" class="mt-4">
          <a-tab-pane key="1" tab="小说信息">
            <div class="p-4 space-y-3">
              <h3 class="text-lg font-medium text-gray-800 dark:text-gray-200">{{ selectedNovelInfo.title }}</h3>
              <p class="text-gray-600 dark:text-gray-400 whitespace-pre-wrap">{{ selectedNovelInfo.description }}</p>
            </div>
          </a-tab-pane>
          
          <a-tab-pane key="2" tab="大纲">
            <div class="p-4 max-h-96 overflow-y-auto">
              <div class="markdown-body" v-html="renderedOutline"></div>
            </div>
          </a-tab-pane>
          
          <a-tab-pane key="3" tab="角色">
            <div class="p-4 max-h-96 overflow-y-auto">
              <div v-for="(character, index) in selectedCharacters" :key="index" 
                   class="mb-3 p-2.5 border border-gray-200 dark:border-gray-700 rounded-lg">
                <h4 class="font-medium text-gray-800 dark:text-gray-200 mb-1.5 text-md">{{ character.name }}</h4>
                <div v-for="(attr, attrIndex) in character.attributes" :key="attrIndex" class="flex mb-1">
                  <span class="font-medium text-gray-600 dark:text-gray-400 w-20 text-xs">{{ attr.key }}:</span>
                  <span class="text-gray-800 dark:text-gray-200 text-sm">{{ attr.value }}</span>
                </div>
              </div>
            </div>
          </a-tab-pane>
        </a-tabs>
        
        <div class="flex justify-end gap-3 mt-6">
          <a-button @click="showConfirmationModal = false">继续对话</a-button>
          <a-button type="primary" :loading="isCreatingNovel" class="bg-indigo-600 hover:bg-indigo-700 border-indigo-600" @click="createNovel">
            创建新小说
          </a-button>
        </div>
      </div>
    </a-modal>
    
    <!-- 历史记录弹窗 -->
    <a-modal
      :open="historyVisible"
      title="历史对话记录"
      @cancel="historyVisible = false"
      :footer="null"
      :maskClosable="true"
      :destroyOnClose="false"
      width="800px"
      class="history-modal"
    >
      <div class="space-y-4">
        <a-spin :spinning="historyLoading">
          <div class="max-h-96 overflow-y-auto">
            <!-- 历史记录为空时显示提示 -->
            <div v-if="historyList.length === 0" class="text-center py-12 flex flex-col items-center justify-center">
              <Icon icon="tabler:messages-off" class="text-5xl text-gray-400 dark:text-gray-600 mb-4" />
              <p class="text-gray-500 dark:text-gray-400">暂无历史对话记录</p>
            </div>
            
            <!-- 历史记录列表 -->
            <div 
              v-for="item in historyList" 
              :key="item.groupId" 
              class="p-4 border border-gray-200 dark:border-gray-700 rounded-lg mb-3 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              @click="switchToHistory(item.groupId)"
            >
              <div class="flex justify-between items-center">
                <h4 class="text-base font-medium text-gray-800 dark:text-gray-200">{{ item.title || '无标题对话' }}</h4>
                <span class="text-sm text-gray-500 dark:text-gray-400">
                  {{ new Date(item.createdAt).toLocaleString() }}
                </span>
              </div>
            </div>
          </div>
        </a-spin>
        
        <!-- 分页 -->
        <div class="flex justify-end mt-4">
          <a-pagination
            v-model:current="historyPagination.pageNum"
            :total="historyPagination.total"
            :page-size="historyPagination.pageSize"
            @change="(page) => { historyPagination.pageNum = page; fetchHistoryList(); }"
            show-less-items
          />
        </div>
        
        <div class="flex justify-end gap-3 mt-6">
          <a-button @click="historyVisible = false">关闭</a-button>
          <a-button type="primary" @click="fetchHistoryList" class="bg-indigo-600 hover:bg-indigo-700 border-indigo-600">
            刷新
          </a-button>
      </div>
    </div>
    </a-modal>
  </div>
</template>

<script setup>
import { ref, nextTick, watch, onMounted, computed, onBeforeUnmount } from 'vue';
import { Icon } from '@iconify/vue';
import { useRouter } from 'vue-router';
import { useIndexStore } from '@/stores/index';
import { useNovelStore } from '@/stores/novelStore';
import { aiAPI } from '@/api/ai.js';
import { novelAPI } from '@/api/novel.js';
import { outlineAPI } from '@/api/outline.js';
import { characterAPI } from '@/api/character.js';
import { message } from 'ant-design-vue';
import AiInputBox from './components/AiInputBox.vue';
import ChatMessageList from './components/ChatMessageList.vue';
import NovelInfoModal from './components/NovelInfoModal.vue';
import NovelOutlineModal from './components/NovelOutlineModal.vue';
import NovelCharacterModal from './components/NovelCharacterModal.vue';
import MarkdownIt from 'markdown-it';
import { maleSuggestions, femaleSuggestions, getRandomSuggestions } from '@/components/novelSuggestions';
import { useEditor, EditorContent } from '@tiptap/vue-3';
import StarterKit from '@tiptap/starter-kit';
import { Markdown } from 'tiptap-markdown';
import Placeholder from '@tiptap/extension-placeholder';

const router = useRouter();
const indexStore = useIndexStore();
const novelStore = useNovelStore();
// 调试节流变量：避免打印过多日志
let lastLeftLogTime = 0; // 左侧聊天流式日志
let lastRightLogTime = 0; // 右侧大纲更新日志

const isChatStarted = ref(false);
const currentUserInput = ref('');
const chatMessages = ref([]);
const aiInputBoxRef = ref(null);
const chatListRef = ref(null); // Ref for ChatMessageList component
const isLoading = ref(false);
const isGenerating = ref(false); // 新增：跟踪后端是否仍在生成内容
const abortController = ref(null);
const userScrolledAway = ref(false); // New ref to track user scroll state
const scrollThreshold = 30; // 修改从100px到30px，更敏感的滚动检测

// 控制右侧面板显示
const showRightPanel = ref(false);

// 面板拖拽
const leftPanelWidth = ref(window.innerWidth * 0.4); // 初始宽度
const isResizing = ref(false);
const initialMouseX = ref(0);
const initialPanelWidth = ref(0);

const startResize = (event) => {
  isResizing.value = true;
  initialMouseX.value = event.clientX;
  initialPanelWidth.value = leftPanelWidth.value;
  document.addEventListener('mousemove', handleResize);
  document.addEventListener('mouseup', stopResize);
};

const handleResize = (event) => {
  if (isResizing.value) {
    // 计算鼠标移动的距离
    const deltaX = event.clientX - initialMouseX.value;
    const newWidth = initialPanelWidth.value + deltaX;
    
    // 边界检查，避免面板过小或过大
    const minWidth = 300;
    const maxWidth = window.innerWidth - 300;
    
    if (newWidth > minWidth && newWidth < maxWidth) {
      leftPanelWidth.value = newWidth;
    }
  }
};

const stopResize = () => {
  isResizing.value = false;
  document.removeEventListener('mousemove', handleResize);
  document.removeEventListener('mouseup', stopResize);
};


// 打字机效果相关变量
const isTyping = ref(false);
let typingSpeed = 50;
const currentMessage = ref('');

// 暂时使用临时ID，实际使用时可能需要从后端获取或创建
const tempNovelId = ref(null);
const tempGroupId = ref(null);

const currentSuggestionType = ref('mix'); // 'male', 'female', 'mix'
const suggestions = ref([]);

const loadSuggestions = (type = 'mix') => {
  currentSuggestionType.value = type;
  
  if (type === 'male') {
    // 显示男频建议，随机选择10个
    const shuffled = [...maleSuggestions].sort(() => 0.5 - Math.random());
    suggestions.value = shuffled.slice(0, 12); // 显示12个建议
  } else if (type === 'female') {
    // 显示女频建议，随机选择10个
    const shuffled = [...femaleSuggestions].sort(() => 0.5 - Math.random());
    suggestions.value = shuffled.slice(0, 12); // 显示12个建议
  } else {
    // 混合显示，从两类各取一些
    const maleShuffled = [...maleSuggestions].sort(() => 0.5 - Math.random());
    const femaleShuffled = [...femaleSuggestions].sort(() => 0.5 - Math.random());
    
    // 各取6个，共12个
    suggestions.value = [
      ...maleShuffled.slice(0, 6),
      ...femaleShuffled.slice(0, 6)
    ].sort(() => 0.5 - Math.random()); // 再次打乱顺序
  }
};

const goBack = () => router.go(-1);
const toggleSidebar = () => indexStore.toggleSidebar();
const goToTraditionalCreate = () => router.push('/novel/save');

const scrollToBottom = (force = false) => {
  nextTick(() => {
    const chatListEl = chatListRef.value?.$el;
    if (chatListEl) {
      if (force || !userScrolledAway.value) {
      chatListEl.scrollTop = chatListEl.scrollHeight;
      }
    }
  });
};

const handleScroll = () => {
  const el = chatListRef.value?.$el;
  if (!el) return;

  // Check if scrolled near the bottom
  const isNearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < scrollThreshold;
  userScrolledAway.value = !isNearBottom;
};

const focusInput = () => {
  nextTick(() => {
    aiInputBoxRef.value?.focusInput(); // Assuming AiInputBox exposes focusInput
  });
};

const applySuggestion = (text) => {
  currentUserInput.value = text;
  focusInput(); 
};

watch(isChatStarted, (newValue) => {
  if (newValue) {
    scrollToBottom(); // 确保切换到聊天视图时，如果已有消息(虽然不太可能)，也滚动到底部
    focusInput(); // 当聊天开始时，聚焦输入框
  }
});

// 弹窗控制状态
const showInfoModal = ref(false);
const showOutlineModal = ref(false);
const showCharacterModal = ref(false);
const showConfirmationModal = ref(false);

// 小说选择状态
const selectedNovelInfo = ref({
  title: '',
  description: ''
});

// 小说大纲状态
const outlineContent = ref('');
// 是否已选择大纲
const hasSelectedOutline = ref(false);

// 小说角色状态
const selectedCharacters = ref([]);
// 是否已选择角色
const hasSelectedCharacters = ref(false);

// 当前活动的文档标签页
const activeDocTab = ref('info');

// 为大纲设置Tiptap编辑器
const editor = useEditor({
  extensions: [
    StarterKit.configure({
      heading: {
        levels: [1, 2, 3, 4],
      },
    }),
    Markdown,
    Placeholder.configure({
      placeholder: '在这里开始编写或等待AI生成大纲...',
    }),
  ],
  editorProps: {
    attributes: {
      // 为编辑器添加样式，使其在容器内可滚动并有内边距
      class: 'prose dark:prose-invert max-w-none focus:outline-none p-4 h-full overflow-y-auto',
    },
  },
  onUpdate: ({ editor }) => {
    // 当用户在编辑器中输入时，更新outlineContent的值
    const markdown = editor.storage.markdown.getMarkdown();
    if (outlineContent.value !== markdown) {
      outlineContent.value = markdown;
    }
  },
});

// 监听outlineContent的变化（例如，由AI生成时），并更新编辑器内容
watch(outlineContent, (value) => {
  if (editor.value && value) {
    // 避免当更新来自编辑器自身时再次设置内容，防止无限循环
    const isSame = editor.value.storage.markdown.getMarkdown() === value;
    if (isSame) {
      return;
    }

    editor.value.commands.setContent(value, false);

    // AI生成内容后，自动滚动到底部
    nextTick(() => {
      const editorView = editor.value.view.dom;
      editorView.scrollTop = editorView.scrollHeight;
    });
  }
});

// 编辑器初始化后，加载一次内容
watch(editor, (value) => {
  if (value && outlineContent.value && editor.value.isEmpty) {
    editor.value.commands.setContent(outlineContent.value, false);
  }
});

onBeforeUnmount(() => {
  if (editor.value) {
    editor.value.destroy();
  }
});

// 创建markdown渲染器，用于渲染大纲内容 (保留用于最终确认弹窗)
const md = new MarkdownIt({
  html: true,
  linkify: true,
  typographer: true,
  breaks: true
});

// 渲染大纲内容
const renderedOutline = computed(() => {
  if (!outlineContent.value) return '';
  return md.render(outlineContent.value);
});

// 判断是否所有组件都已选择
const allComponentsSelected = computed(() => {
  return !!selectedNovelInfo.value.title && hasSelectedOutline.value && hasSelectedCharacters.value;
});

// 监听三个选择状态，当都选择了时，显示确认弹窗
watch([
  () => !!selectedNovelInfo.value.title, 
  () => hasSelectedOutline.value, 
  () => hasSelectedCharacters.value
], ([hasNovel, hasOutline, hasCharacters]) => {
  // 当三者都为true时，显示确认弹窗
  if (hasNovel && hasOutline && hasCharacters) {
    // 延迟一下再显示弹窗，避免选择按钮的消息还没消失
    setTimeout(() => {
      showConfirmationModal.value = true;
    }, 500);
  }
});

const handleUserSubmit = async (inputText) => {
  // 同时检查isLoading和isGenerating状态
  if (!inputText || !inputText.trim() || isLoading.value || isGenerating.value) return;

  // 添加用户消息到聊天记录
  chatMessages.value.push({ 
    id: Date.now(), 
    text: inputText, 
    sender: 'user' 
  });
  userScrolledAway.value = false; // Reset scroll state before forcing scroll
  scrollToBottom(true); // Force scroll for user's own message

  if (!isChatStarted.value) {
    isChatStarted.value = true;
  }
  
  currentUserInput.value = '';
  focusInput(); // 每次提交后也重新聚焦
  isLoading.value = true;
  isGenerating.value = true; // 设置生成状态为true

  // 创建一个loading消息
  const loadingMessageId = Date.now() + 1;
    chatMessages.value.push({ 
    id: loadingMessageId, 
    text: "AI构思灵感中,大约30秒,马上就好啦...", 
    sender: 'ai',
    isLoading: false, // No loading dots, just static text
    isStreaming: true  // 标记为流式输出
    });
    scrollToBottom(); // Attempt to scroll for loading message (will respect userScrolledAway)

  try {
    // 创建一个新的AbortController用于取消请求
    abortController.value = new AbortController();

    // 如果还没有groupId，首先创建一个对话组
    if (!tempGroupId.value) {
      try {
        const groupResponse = await aiAPI.createGroup({});
        
        if (groupResponse.data && groupResponse.data.groupId) {
          tempGroupId.value = groupResponse.data.groupId;
          console.log("创建对话组成功，groupId:", tempGroupId.value);
        }
      } catch (error) {
        console.error("创建对话组失败:", error);
        // 即使创建失败也继续尝试调用write接口
      }
    }

    // 准备请求数据
    const requestData = {
      groupId: tempGroupId.value || 0, // 使用已创建的groupId或0
      novelId: tempNovelId.value || 0,
      currentChapterId: 0, // 创建新小说时还没有章节
      referenceIndices: {
        chapterIndices: [],
        roleIndices: []
      },
      content: inputText, // 用户输入作为主内容
      wordCount: 500, // 期望生成的字数，可以根据需要调整
      modelKey: import.meta.env.VITE_AI_MODEL_KEY || 'default-model' // 从环境变量获取模型标识
      // inspiration: '', // 可选，暂不传
    };

    let aiResponse = "";
    // 调用AI写作接口，传入进度回调函数
    const response = await aiAPI.write(requestData, 
      (content, errorInfo) => { // Renamed error to errorInfo to avoid conflict
        // 更新当前AI回复内容
        if (errorInfo) {
          // 处理错误情况
          console.error("AI生成错误:", errorInfo);
          
          // 如果是取消操作，不替换消息内容
          if (errorInfo.error === 'canceled') {
            console.log('请求已取消，保留当前内容');
            // 只停止loading状态，不替换内容
            const messageIndex = chatMessages.value.findIndex(msg => msg.id === loadingMessageId);
            if (messageIndex !== -1) {
              chatMessages.value[messageIndex] = {
                ...chatMessages.value[messageIndex],
                isLoading: false,
                isStreaming: false // 取消流式状态
                // 不修改文本内容，保留已生成内容
              };
            }
            isGenerating.value = false; // 取消后设置生成状态为false
            return; // 退出回调函数，不做进一步处理
          }
          
          // 其他错误才更新为错误消息
          const errorIndex = chatMessages.value.findIndex(msg => msg.id === loadingMessageId);
          if (errorIndex !== -1) {
            chatMessages.value[errorIndex] = {
              id: loadingMessageId,
              text: `抱歉，AI生成遇到问题请重试,如果多次出现请联系管理员`,
              sender: 'ai',
              isError: true,
              isStreaming: false // 错误消息不是流式的
            };
            isLoading.value = false;
            isTyping.value = false;
            isGenerating.value = false; // 错误时设置生成状态为false
            scrollToBottom();
          }
        } else {
          // 更新流式输出内容
          aiResponse = content;
          currentMessage.value = content;
          
          // 调试：左侧收到流式片段（最多每秒一次）
          const nowDbg = Date.now();
          if (nowDbg - lastLeftLogTime > 1000) {
            console.log('[LeftPanel Streaming]', content.slice(-80));
            lastLeftLogTime = nowDbg;
          }
          // 确保当前消息标记为流式输出
          const messageIndex = chatMessages.value.findIndex(msg => msg.id === loadingMessageId);
          if (messageIndex !== -1 && !chatMessages.value[messageIndex].isStreaming) {
            chatMessages.value[messageIndex].isStreaming = true;
          }
        }
      },
      abortController.value
    );

    // 如果返回了groupId，更新它
    if (response && response.data && response.data.groupId) { // Check response.data for groupId
      tempGroupId.value = response.data.groupId;
    }
    // 如果返回了novelId，更新它
    if(response && response.data && response.data.novelId){
        tempNovelId.value = response.data.novelId;
    }
    
    // 响应完成后，设置流式输出标记为false
    const messageIndex = chatMessages.value.findIndex(msg => msg.id === loadingMessageId);
    if (messageIndex !== -1) {
      chatMessages.value[messageIndex].isStreaming = false;
    }
    
    // 响应完成后，设置生成状态为false
    isGenerating.value = false;
    
  } catch (error) {
    console.error("AI请求错误:", error);
    
    // 检查是否是用户主动取消的请求
    if (error.name === 'AbortError' || error.message?.includes('abort')) {
      // 用户主动取消，不显示错误消息
      console.log('请求已取消，不显示错误消息');
      
      // 查找当前正在加载的AI消息
      const errorIndex = chatMessages.value.findIndex(msg => msg.isLoading);
      if (errorIndex !== -1) {
        // 修改消息状态，保留已生成内容，不显示错误
        chatMessages.value[errorIndex] = {
          ...chatMessages.value[errorIndex],
          isLoading: false,
          isStreaming: false, // 取消后不再是流式输出
          text: chatMessages.value[errorIndex].text === "AI思考中..." ?
                "生成已取消" :
                chatMessages.value[errorIndex].text // 保留已经生成的内容
        };
      }
    } else {
      // 真正的错误，更新消息为错误消息
      const errorIndex = chatMessages.value.findIndex(msg => msg.id === loadingMessageId);
      if (errorIndex !== -1) {
        chatMessages.value[errorIndex] = {
          id: loadingMessageId,
          text: `抱歉，AI生成遇到问题请重试,如果多次出现请联系管理员`,
          sender: 'ai',
          isError: true,
          isStreaming: false // 错误消息不是流式的
        };
        scrollToBottom(); // Attempt to scroll if error occurs
        isLoading.value = false;
        isTyping.value = false;
      }
      
      if (error.name !== 'AbortError') { // Don't show error message if request was aborted
          message.error('AI请求失败，请稍后再试');
          isLoading.value = false;
          isTyping.value = false;
      }
    }
    
    // 无论什么错误，都设置生成状态为false
    isGenerating.value = false;
    
  } finally {
    // isLoading将在typeMessage结束后设置为false
    abortController.value = null;
  }
};

// 修改取消生成的方法
const cancelGeneration = () => {
  if (abortController.value) {
    abortController.value.abort();
    
    // 修复：查找当前正在加载的AI消息
    const loadingMessageIndex = chatMessages.value.findIndex(msg => msg.isLoading);
    if (loadingMessageIndex !== -1) {
      // 修改消息状态，保留已生成内容，不显示错误
      chatMessages.value[loadingMessageIndex] = {
        ...chatMessages.value[loadingMessageIndex],
        isLoading: false,
        isStreaming: false, // 取消后不再是流式输出
        text: chatMessages.value[loadingMessageIndex].text === "AI思考中..." ? 
              "生成已取消" : 
              chatMessages.value[loadingMessageIndex].text // 保留已经生成的内容
      };
    }
    isLoading.value = false;
    isTyping.value = false;
    isGenerating.value = false; // 取消时同时重置生成状态
    message.info('已取消AI生成');
  }
};

// 修改打字机效果函数
const typeMessage = async () => {
  const shouldScroll = !userScrolledAway.value;
  isTyping.value = true;

  // 获取最后一条消息
  const lastMessage = chatMessages.value[chatMessages.value.length - 1];
  
  // 如果没有最后一条消息或消息已被中断，不执行打字机效果
  if (!lastMessage || lastMessage.text === "生成已取消") {
    isTyping.value = false;
    isLoading.value = false;
    return;
  }
  
  
  // 清空占位符并从头开始打字
  if(lastMessage.text.includes('AI思考中')){
    lastMessage.text = '';
  }
  let idx = lastMessage.text.length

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
   
    
    if (!isTyping.value || lastMessage.text === "生成已取消") {
      worker.terminate();
      break;
    }
    
    const remainingChars = currentMessage.value.length - idx;
    if(!isLoading.value ){
      typingSpeed = 2;
    }else 
    if(remainingChars < 10) typingSpeed = 50;
    else if(remainingChars < 50) typingSpeed = 35;
    else if(remainingChars < 100) typingSpeed = 25;
    else if (remainingChars < 200) typingSpeed = 20;
    else if (remainingChars < 400) typingSpeed = 9;
    else if (remainingChars < 50000) typingSpeed = 2;
    else {
      lastMessage.text = currentMessage.value;
      idx = currentMessage.value.length;
      worker.terminate();
      break;
    }
    
    lastMessage.text = currentMessage.value.slice(0, idx + 1);
    idx++;
    
    await new Promise((resolve) => {
      worker.onmessage = function() { resolve(); };
      worker.postMessage(typingSpeed);
    });
    
    if (shouldScroll) {
    scrollToBottom();
    }
  }
  
  worker.terminate();
  isTyping.value = false;
  
  // 清除流式输出标记
  if (lastMessage && lastMessage.isStreaming) {
    lastMessage.isStreaming = false;
  }
  
  // 只有当后端生成也完成时，才完全解除loading状态
  if (!isGenerating.value) {
    isLoading.value = false;
  }
};

// 监听 currentMessage 的变化
watch(currentMessage, (newValue) => {
  if (newValue && !isTyping.value) {
    typeMessage();
  }
});

// 组件卸载时确保取消任何正在进行的请求并重置状态
onMounted(() => {
  // 初始加载混合建议
  loadSuggestions('mix');
});

onBeforeUnmount(() => {
    if (abortController.value) {
      abortController.value.abort();
    }
    isTyping.value = false;
    isLoading.value = false;
    isGenerating.value = false; // 确保清理生成状态
    
    if(editor.value) {
      editor.value.destroy();
    }
});

// 处理小说信息选择
const handleNovelSelected = (novel) => {
  console.log('Selected novel info:', novel);
  
  // 更新小说信息
  selectedNovelInfo.value = {
    title: novel.title || '',
    description: novel.description || ''
  };
  
  // 显示右侧面板
  showRightPanel.value = true;
  
  // 自动切换到小说信息标签页
  activeDocTab.value = 'info';
};

// 处理大纲操作
const handleOutlineAction = (outline) => {
  console.log("接收到大纲操作:", outline);
  
  if (outline && outline.action === 'view-full-outline') {
    // 查看完整大纲操作
    // 寻找含有novel_outline代码块的消息
    const outlineMessages = chatMessages.value.filter(msg => 
      msg.sender === 'ai' && (
        msg.text.includes('```novel_outline') || 
        msg.text.includes('``` novel_outline')
      )
    );
    
    if (outlineMessages.length === 0) {
      console.log("未找到包含大纲的消息");
      message.info('未找到小说大纲，请先让AI生成大纲');
      return;
    }
    
    // 调试消息
    console.log("找到大纲消息数量:", outlineMessages.length);
    
    // 提取最新的一条大纲消息
    const latestMessage = outlineMessages[outlineMessages.length - 1];
    console.log("最新大纲消息ID:", latestMessage.id);
    
    // 从消息中提取novel_outline代码块的内容
    const outlineRegex = /```\s*novel_outline\s*([\s\S]*?)\s*```/;
    console.log("使用正则表达式:", outlineRegex);
    
    const outlineMatch = latestMessage.text.match(outlineRegex);
    console.log("正则匹配结果:", outlineMatch ? "成功" : "失败");
    
    // 如果标准匹配成功
    if (outlineMatch && outlineMatch[1]) {
      const outlineText = outlineMatch[1].trim();
      
      // 验证格式：确认每个部分是否都是以"#"开头，且各部分之间用"---"分隔
      const sections = outlineText.split('---');
      const isValidFormat = sections.every(section => {
        const trimmedSection = section.trim();
        // 空段落不检查
        if (!trimmedSection) return true;
        
        // 检查第一行是否以"#"开头
        const firstLine = trimmedSection.split('\n')[0].trim();
        return firstLine.startsWith('#');
      });
      
      if (isValidFormat || sections.length <= 1) {
        outlineContent.value = outlineText;
        showOutlineModal.value = true;
        
        // 自动切换到大纲标签页
        activeDocTab.value = 'outline';
        
        return;
      } else {
        // 返回一个友好提示
        console.warn("大纲格式不符合要求");
        message.warning('大纲格式不完全符合要求，但仍会尝试显示');
        outlineContent.value = outlineText;
        showOutlineModal.value = true;
      }
      return;
    }
    
    // 如果标准匹配失败，尝试更灵活的匹配
    if (!outlineMatch) {
      console.log("尝试更灵活的匹配...");
      // 尝试不同的匹配模式
      const flexibleRegex = /```(?:novel_outline|outline)\s*([\s\S]*?)\s*```/i;
      const flexibleMatch = latestMessage.text.match(flexibleRegex);
      console.log("灵活匹配结果:", flexibleMatch ? "成功" : "失败");
      
      if (flexibleMatch && flexibleMatch[1]) {
        const outlineText = flexibleMatch[1].trim();
        outlineContent.value = outlineText;
        showOutlineModal.value = true;
        
        // 自动切换到大纲标签页
        activeDocTab.value = 'outline';
        
        return;
      }
      
      // 最后尝试匹配任何代码块
      console.log("尝试匹配任何代码块...");
      const anyCodeBlockRegex = /```([\s\S]*?)```/;
      const anyBlockMatch = latestMessage.text.match(anyCodeBlockRegex);
      console.log("代码块匹配结果:", anyBlockMatch ? "成功" : "失败");
      
      if (anyBlockMatch && anyBlockMatch[1]) {
        // 检查代码块是否像大纲
        const blockContent = anyBlockMatch[1].trim();
        if (blockContent.includes('---') || 
            blockContent.toLowerCase().includes('章节') || 
            blockContent.toLowerCase().includes('世界观')) {
          outlineContent.value = blockContent;
          showOutlineModal.value = true;
          
          // 自动切换到大纲标签页
          activeDocTab.value = 'outline';
          
          return;
        }
      }
      
      console.log("所有匹配尝试都失败");
      message.info('请稍后再试');
      return;
    }
  } else if (outline && outline.action === 'use-outline') {
    // 使用此大纲操作
    
    // 查找大纲内容（与上面类似）
    const outlineMessages = chatMessages.value.filter(msg => 
      msg.sender === 'ai' && (
        msg.text.includes('```novel_outline') || 
        msg.text.includes('``` novel_outline')
      )
    );
    
    if (outlineMessages.length === 0) {
      console.log("未找到包含大纲的消息");
      message.info('未找到小说大纲，请先让AI生成大纲');
      return;
    }
    
    // 调试消息
    console.log("[use-outline] 找到大纲消息数量:", outlineMessages.length);
    
    // 提取最新的一条大纲消息
    const latestMessage = outlineMessages[outlineMessages.length - 1];
    console.log("[use-outline] 最新大纲消息ID:", latestMessage.id);
    console.log("[use-outline] 消息文本片段:", latestMessage.text.substring(0, 200) + "...");
    
    // 从消息中提取novel_outline代码块的内容
    const useOutlineRegex = /```\s*novel_outline\s*([\s\S]*?)\s*```/;
    console.log("[use-outline] 使用正则表达式:", useOutlineRegex);
    
    const outlineMatch = latestMessage.text.match(useOutlineRegex);
    console.log("[use-outline] 正则匹配结果:", outlineMatch ? "成功" : "失败");
    
    // 如果标准匹配成功
    if (outlineMatch && outlineMatch[1]) {
      // 设置大纲已选择状态
      hasSelectedOutline.value = true;
      outlineContent.value = outlineMatch[1].trim();
      
      // 在输入框中添加提示文本
      currentUserInput.value = "我已经选择大纲，请开始构建角色";
      
      // 聚焦输入框
      nextTick(() => {
        aiInputBoxRef.value?.focusInput();
      });
      
      // 显示确认消息
      message.success('已选择使用此大纲');
      
      // 自动切换到大纲标签页
      activeDocTab.value = 'outline';
      
      return;
    }
    
    // 如果标准匹配失败，尝试更灵活的匹配
    if (!outlineMatch) {
      console.log("[use-outline] 尝试更灵活的匹配...");
      // 尝试不同的匹配模式
      const flexibleRegex = /```(?:novel_outline|outline)\s*([\s\S]*?)\s*```/i;
      const flexibleMatch = latestMessage.text.match(flexibleRegex);
      console.log("[use-outline] 灵活匹配结果:", flexibleMatch ? "成功" : "失败");
      
      if (flexibleMatch && flexibleMatch[1]) {
        // 设置大纲已选择状态
        hasSelectedOutline.value = true;
        outlineContent.value = flexibleMatch[1].trim();
        
        // 在输入框中添加提示文本
        currentUserInput.value = "我已经选择大纲，请开始构建角色";
        
        // 聚焦输入框
        nextTick(() => {
          aiInputBoxRef.value?.focusInput();
        });
        
        // 显示确认消息
        message.success('已选择使用此大纲');
        
        // 自动切换到大纲标签页
        activeDocTab.value = 'outline';
        
        return;
      }
      
      // 最后尝试匹配任何代码块
      console.log("[use-outline] 尝试匹配任何代码块...");
      const anyCodeBlockRegex = /```([\s\S]*?)```/;
      const anyBlockMatch = latestMessage.text.match(anyCodeBlockRegex);
      console.log("[use-outline] 代码块匹配结果:", anyBlockMatch ? "成功" : "失败");
      
      if (anyBlockMatch && anyBlockMatch[1]) {
        // 检查代码块是否像大纲
        const blockContent = anyBlockMatch[1].trim();
        if (blockContent.includes('---') || 
            blockContent.toLowerCase().includes('章节') || 
            blockContent.toLowerCase().includes('世界观')) {
          hasSelectedOutline.value = true;
          outlineContent.value = blockContent;
          
          // 在输入框中添加提示文本
          currentUserInput.value = "我已经选择大纲，请开始构建角色";
          
          // 聚焦输入框
          nextTick(() => {
            aiInputBoxRef.value?.focusInput();
          });
          
          // 显示确认消息
          message.success('已选择使用此大纲');
          
          // 自动切换到大纲标签页
          activeDocTab.value = 'outline';
          
          return;
        }
      }
      
      console.log("[use-outline] 所有匹配尝试都失败");
      message.info('请稍后再试');
      return;
    }
  }
};

// 新增角色处理函数
const handleCharacterSelected = (characterData) => {
 
  // 检查是否是查看全部角色操作
  if (characterData.action === 'view-all-characters') {
    console.log("查看全部角色操作");
    // 更新角色数据并打开模态框
    if (characterData.allCharacters && Array.isArray(characterData.allCharacters)) {
      console.log("收到角色数据, 数量:", characterData.allCharacters.length);
      selectedCharacters.value = [...characterData.allCharacters];
      showCharacterModal.value = true;
      
      // 自动切换到角色标签页
      activeDocTab.value = 'characters';
    } else {
      console.error("无效的角色数据:", characterData.allCharacters);
      message.error("无效的角色数据");
    }
    return;
  }
  
  // 检查是否是选择单个角色
  if (characterData.character) {
    console.log("选择单个角色:", characterData.character.name);
    // 检查是否已经选择了该角色
    const existingIndex = selectedCharacters.value.findIndex(
      char => char.name === characterData.character.name
    );
    
    if (existingIndex !== -1) {
      // 如果已存在，则更新角色信息
      selectedCharacters.value[existingIndex] = characterData.character;
    } else {
      // 如果不存在，则添加到已选角色列表
      selectedCharacters.value.push(characterData.character);
    }
    
    // 显示确认消息
    message.success(`已选择角色: ${characterData.character.name}`);
  } 
  // 检查是否是选择所有角色
  else if (characterData.allCharacters && Array.isArray(characterData.allCharacters)) {
 
    if (characterData.allCharacters.length === 0) {
      console.warn("收到的角色列表为空");
      message.info("角色列表为空");
      return;
    }
    
    // 先保存原来的长度
    const originalLength = selectedCharacters.value.length;
    
    // 使用Map存储角色，以名称为键，避免重复
    const charactersMap = new Map();
    
    // 先添加已有角色
    selectedCharacters.value.forEach(char => {
      if (char && char.name) {
        charactersMap.set(char.name, char);
      }
    });
    
    console.log("已有角色Map大小:", charactersMap.size);
    
    // 添加新角色，会自动覆盖同名角色
    let validCharCount = 0;
    characterData.allCharacters.forEach(char => {
      if (char && char.name) {
        charactersMap.set(char.name, char);
        validCharCount++;
      }
    });
    
    console.log("有效新角色数量:", validCharCount);
    console.log("合并后Map大小:", charactersMap.size);
    
    // 转换回数组
    selectedCharacters.value = Array.from(charactersMap.values());
    
    // 计算新增的角色数量
    const newCharactersCount = selectedCharacters.value.length - originalLength;
    
    console.log("合并后角色数组长度:", selectedCharacters.value.length);
    console.log("新增角色数量:", newCharactersCount);
    
    // 显示确认消息
    if (newCharactersCount > 0) {
      message.success(`已选择 ${newCharactersCount} 个新角色`);
    } else if (validCharCount > 0) {
      message.success(`已选择全部 ${validCharCount} 个角色`);
    } else {
      message.info('没有新增角色');
    }
  } else {
    console.error("无效的角色选择数据:", characterData);
    message.error("无效的角色数据");
  }
  
  // 设置角色已选择状态
  hasSelectedCharacters.value = selectedCharacters.value.length > 0;
};

// 处理大纲内容更新
const handleOutlineContent = (content) => {
  // 调试：右侧收到大纲片段（最多每秒一次）
  const nowDbg = Date.now();
  if (nowDbg - lastRightLogTime > 1000) {
    console.log('接收到大纲内容片段:', content.substring(0, 50) + '...');
    lastRightLogTime = nowDbg;
  }
  if (content) {
    outlineContent.value = content;
    // 显示右侧面板
    showRightPanel.value = true;
    // 自动切换到大纲标签页
    activeDocTab.value = 'outline';
  }
};

// 处理角色内容更新
const handleCharacterContent = (characters) => {
  console.log('接收到角色内容, 数量:', characters?.length);
  if (Array.isArray(characters) && characters.length > 0) {
    selectedCharacters.value = characters;
    // 显示右侧面板
    showRightPanel.value = true;
    // 自动切换到角色标签页
    activeDocTab.value = 'characters';
  }
};

// 创建小说相关
const isCreatingNovel = ref(false);

// 创建新小说
const createNovel = async () => {
  if (isCreatingNovel.value) return;
  
  isCreatingNovel.value = true;
  try {
    // 1. 先获取小说类型列表（如果需要）
    if (novelStore.novelTypes.length === 0) {
      await novelStore.fetchNovelTypes();
    }
    
    
    // 获取第一个小说类型的ID（直接使用type字段）
    let typeId ; // 默认类型ID
    if (novelStore.novelTypes.length > 0) {
      // 获取第一个类型对象
      const firstType = novelStore.novelTypes[0];
      
      // 使用type字段作为类型ID
      if (firstType.type !== undefined) {
        typeId = firstType.type;
      } else {
        console.log('第一个类型对象没有type属性，使用默认值:', typeId);
        console.log('类型对象所有属性:', Object.keys(firstType));
      }
    } else {
      console.log('小说类型列表为空，使用默认类型ID:', typeId);
    }
    
    // 准备请求参数
    const title = selectedNovelInfo.value.title.replace(/^《|》$/g, ''); // 去掉可能存在的书名号
    const description = selectedNovelInfo.value.description;
    
    
    // 创建请求参数
    const createParams = {
      title,
      description,
      type: typeId
    };
    
    
    // 2. 创建小说基本信息
    const createResponse = await novelAPI.create(createParams);
    
    if (!createResponse.data || !createResponse.data.novelId) {
      throw new Error('创建小说失败，未返回小说ID');
    }
    
    const novelId = createResponse.data.novelId;
    
    // 3. 保存小说大纲
    await outlineAPI.save({
      novelId: novelId,
      content: outlineContent.value
    });
    
    // 4. 创建小说角色
    for (let i = 0; i < selectedCharacters.value.length; i++) {
      const character = selectedCharacters.value[i];
      // 将角色属性转换为API所需的description格式
      const description = JSON.stringify(character.attributes);
      
      await characterAPI.create({
        novelId: novelId,
        name: character.name,
        description: description
      });
    }
    
    // 5. 跳转到小说详情页
    message.success('小说创建完成，正在跳转...');
    
    // 延迟一下再跳转，让用户看到成功消息
    setTimeout(() => {
      router.push(`/novel/write/${novelId}`);
    }, 300);
    
  } catch (error) {
    console.error('创建小说过程中出错:', error);
    if (error.response) {
      console.error('错误响应数据:', error.response.data);
      message.error('创建小说失败: ' + (error.response.data?.msg || error.message || '未知错误'));
    } else {
      message.error('创建小说失败: ' + (error.message || '未知错误'));
    }
  } finally {
    isCreatingNovel.value = false;
  }
};

// 在 script setup 部分引入必要的变量
const historyVisible = ref(false);
const historyList = ref([]);
const historyLoading = ref(false);
const historyPagination = ref({
  pageNum: 1,
  pageSize: 10,
  total: 0
});

// 添加获取历史记录的方法
const fetchHistoryList = async () => {
  historyLoading.value = true;
  try {
    // 调用API获取历史记录，不传递novelId参数以获取首页历史记录
    const res = await aiAPI.getHistoryList({
      pageNum: historyPagination.value.pageNum,
      pageSize: historyPagination.value.pageSize
    });
    
    if (res.code === 200 && res.data) {
      historyList.value = res.data.records || [];
      historyPagination.value.total = res.data.total || 0;
    } else {
      message.error(res.msg || '获取历史记录失败');
    }
  } catch (error) {
    console.error('获取历史记录失败:', error);
    message.error('获取历史记录失败，请稍后重试');
  } finally {
    historyLoading.value = false;
  }
};

// 打开历史记录面板
const showHistoryPanel = () => {
  historyVisible.value = true;
  fetchHistoryList();
};

// 切换到指定历史记录
const switchToHistory = async (groupId) => {
  try {
    // 这里可以添加切换到历史记录的逻辑
    // 例如获取该组的详细聊天记录
    message.loading('正在加载历史对话...');
    
    const res = await aiAPI.getHistoryDetail({
      groupId: groupId,
      pageNum: 1,
      pageSize: 50
    });
    
    if (res.code === 200 && res.data && res.data.records) {
      // 清空当前聊天记录
      chatMessages.value = [];
      
      // 将历史记录转换为当前格式并添加
      res.data.records.forEach(record => {
        // 添加用户消息
        chatMessages.value.push({
          id: record.messageId + '-user',
          text: record.userContent,
          sender: 'user'
        });
        
        // 添加AI回复
        chatMessages.value.push({
          id: record.messageId + '-ai',
          text: record.assistantContent,
          sender: 'ai'
        });
      });
      
      // 设置聊天已开始
      isChatStarted.value = true;
      
      // 隐藏历史记录面板
      historyVisible.value = false;
      
      // 滚动到底部
      scrollToBottom(true);
      
      message.success('已加载历史对话');
    } else {
      message.error(res.msg || '加载历史对话失败');
    }
  } catch (error) {
    console.error('加载历史对话失败:', error);
    message.error('加载历史对话失败，请稍后重试');
  }
};
</script>

<style scoped>
@import '@/components/AI/chat/markdown.css';

/* 简化，使用 t-colors 和 t-d 作为 transition-colors 和 transition-duration 的简写 */
.t-colors {
  transition-property: background-color, border-color, color, fill, stroke, opacity, box-shadow, transform, filter, backdrop-filter;
}

.t-d {
  transition-duration: 150ms;
  transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
}

.chat-list-area {
  /* 确保在 flex 布局中，聊天列表可以占据可用空间并滚动 */
  min-height: 0; /* 防止 flex item 无限增长 */
}

.chat-input-area {
  /* 输入框在聊天开始后固定在底部，确保背景色和层级正确 */
}

/* 确认弹窗中的 markdown 样式 */
:deep(.markdown-body) {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
  font-size: 16px;
  line-height: 1.6;
  color: #333333;
}

:deep(.dark .markdown-body) {
  color: #e0e0e0;
}

:deep(.markdown-body h1, .markdown-body h2, .markdown-body h3, .markdown-body h4) {
  margin-top: 24px;
  margin-bottom: 16px;
  font-weight: 600;
  line-height: 1.25;
}

:deep(.markdown-body h1) {
  font-size: 2em;
}

:deep(.markdown-body h2) {
  font-size: 1.5em;
}

:deep(.markdown-body h3) {
  font-size: 1.25em;
}

:deep(.markdown-body h4) {
  font-size: 1em;
}

:deep(.markdown-body p, .markdown-body ul, .markdown-body ol) {
  margin-bottom: 16px;
}

:deep(.markdown-body ul, .markdown-body ol) {
  padding-left: 2em;
}

:deep(.markdown-body ul) {
  list-style-type: disc;
}

:deep(.markdown-body ul ul) {
  list-style-type: circle;
}

:deep(.markdown-body ul ul ul) {
  list-style-type: square;
}

:deep(.markdown-body li) {
  margin-top: 0.25em;
}

/* 右侧面板动画效果 */
.slide-fade-enter-active {
  transition: all 0.3s ease-out;
}

.slide-fade-leave-active {
  transition: all 0.2s ease-in;
}

.slide-fade-enter-from {
  transform: translateX(20px);
  opacity: 0;
}

.slide-fade-leave-to {
  transform: translateX(20px);
  opacity: 0;
}
</style>
  