<template>
  <a-modal
    :open="visible"
    @update:open="emit('update:visible', $event)"
    :footer="null"
    :mask-closable="false"
    class="create-prompt-modal"
    :width="indexStore.isMobile ? '95%' : '1000px'"
    :body-style="{ padding: 0 }"
    :style="{ top: '7vh' }"
    :closable="true"
    :centered="false"
  >
    <div class="flex" :class="indexStore.isMobile ? 'h-[85vh]' : 'h-[600px]'">
      <!-- Left Info Panel (Desktop Only) -->
      <div v-if="!indexStore.isMobile" class="w-1/3 bg-gradient-to-br from-gray-900 to-gray-800 text-white p-8 rounded-l-2xl flex flex-col">
        <div class="shrink-0 mb-8">
          <h3 class="text-2xl font-bold">创建新提示词</h3>
          <p class="text-gray-400 mt-2">将您的创作思路模块化，方便复用和分享。</p>
        </div>
        <div class="flex-1 overflow-y-auto custom-scrollbar -mr-4 pr-4">
          <div 
            @click="selectedKey = 'main'" 
            class="flex items-center gap-3 px-4 py-2.5 rounded-md cursor-pointer transition-colors"
            :class="selectedKey === 'main' ? 'bg-white/20' : 'hover:bg-white/10'"
          >
            <Icon icon="tabler:notebook" class="w-5 h-5 text-white/80" />
            <span class="font-medium text-sm">主提示词</span>
          </div>
          <a-divider v-if="formState.dynamic_prompts.length > 0" class="!my-3 border-white/10" />
          <div v-if="formState.dynamic_prompts.length > 0" class="flex items-center gap-2 px-4 mb-2">
            <h4 class="text-xs font-semibold text-gray-400 uppercase tracking-wider">辅助模块</h4>
            <a-tooltip placement="right">
              <template #title>在输入框中通过 "@模块标题" 的方式<br/>来动态引用一个辅助模块的内容。</template>
              <Icon icon="tabler:info-circle" class="w-4 h-4 text-gray-400 cursor-help" />
            </a-tooltip>
          </div>
          <div 
            v-for="(dynamicPrompt, index) in formState.dynamic_prompts" 
            :key="index"
            @click="selectedKey = index"
            class="flex items-center gap-3 px-4 py-2.5 rounded-md cursor-pointer transition-colors group"
            :class="selectedKey === index ? 'bg-white/20' : 'hover:bg-white/10'"
          >
            <Icon icon="tabler:puzzle-2" class="w-5 h-5 text-white/80" />
            <span class="font-medium text-sm flex-1 truncate">{{ dynamicPrompt.title || `辅助 #${index + 1}` }}</span>
            <button @click.stop="removeDynamicPrompt(index)" class="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-white transition-all"><Icon icon="tabler:x" /></button>
          </div>
        </div>
        <div class="shrink-0 pt-4 mt-2">
            <button 
              @click="addDynamicPrompt" 
              :disabled="formState.dynamic_prompts.length >= 20"
              class="w-full flex items-center justify-center gap-2 text-sm py-2.5 text-gray-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Icon icon="tabler:plus" /> 添加辅助提示词
            </button>
        </div>
      </div>

      <!-- Right Editor Panel -->
      <div class="w-full md:w-2/3 flex flex-col bg-white" :class="indexStore.isMobile ? 'rounded-2xl' : 'rounded-r-2xl'">
        <!-- Header for Mobile -->
        <div v-if="indexStore.isMobile" class="shrink-0 flex items-center p-4 border-b border-gray-100">
           <h3 class="text-xl font-bold">创建提示词</h3>
        </div>
        
        <!-- Form Area -->
        <div class="flex-1 overflow-y-auto custom-scrollbar p-8 space-y-6">
          <!-- Main Prompt Form (Always in DOM for mobile) -->
          <div v-show="indexStore.isMobile || selectedKey === 'main'">
            <div v-if="indexStore.isMobile" class="text-lg font-semibold mb-4">主提示词</div>
            <div>
              <label class="block mb-2 text-gray-700 font-medium">标题 <span class="text-red-500">*</span></label>
              <input v-model="formState.title" type="text" maxlength="100" class="custom-input" placeholder="例如：赛博朋克世界观构建器" />
            </div>
             <div>
              <label class="block mb-2 text-gray-700 font-medium">描述</label>
              <mini-tiptap-editor 
                v-model="formState.description" 
                :maxlength="500"
                placeholder="对这个提示词的简短说明"
              />
            </div>
            <div v-if="customTags">
              <label class="block mb-2 text-gray-700 font-medium">标签 <span class="text-gray-400 text-xs">(最多5个，可留空自动生成)</span></label>
              <a-select
                mode="tags"
                v-model:value="formState.tags"
                :max-tag-count="5"
                placeholder="输入后回车添加标签"
                style="width: 100%;"
              />
              <a class="mt-1 inline-block text-xs text-blue-500 cursor-pointer" @click="disableCustomTags">恢复 AI 生成</a>
            </div>
            <div v-else class="flex items-center text-sm text-gray-500 mb-4">
              <span class="flex-1">已启用 AI 自动生成标签</span>
              <a class="text-blue-600 cursor-pointer" @click="enableCustomTags">手动编辑标签</a>
            </div>
            <div>
              <label class="block mb-2 text-gray-700 font-medium">主提示词内容 <span class="text-red-500">*</span></label>
              <mini-tiptap-editor
                v-model="formState.main_prompt"
                :maxlength="4000"
                placeholder="你是一位顶级的赛博朋克小说家..."
              />
              <div v-if="formState.main_prompt.length > 3000" class="text-right text-xs text-yellow-600 mt-1">
                  内容较长, 建议拆分为辅助模块以便复用
              </div>
            </div>
          </div>

          <a-divider v-if="indexStore.isMobile && formState.dynamic_prompts.length > 0" class="!my-6" />

          <!-- Explanation for mobile -->
          <div v-if="indexStore.isMobile && formState.dynamic_prompts.length > 0" class="p-3 bg-gray-50 rounded-lg mb-6 flex gap-3 border border-gray-200">
            <Icon icon="tabler:info-circle" class="w-5 h-5 text-gray-500 flex-shrink-0 mt-0.5" />
            <p class="text-sm text-gray-600">
              <strong>使用方法:</strong> 在输入框中通过输入 <strong>`@模块标题`</strong> 即可动态引用其内容。
            </p>
          </div>

          <!-- Dynamic Prompts Forms (Always in DOM for mobile) -->
          <div v-for="(dynamicPrompt, index) in formState.dynamic_prompts" :key="index">
            <div v-show="indexStore.isMobile || selectedKey === index" class="space-y-6">
                <div class="flex justify-between items-center">
                  <h3 class="text-lg font-semibold">{{ dynamicPrompt.title || `辅助提示词 #${index + 1}` }}</h3>
                  <button v-if="indexStore.isMobile" class="text-red-500 hover:text-red-700 text-sm" @click="removeDynamicPrompt(index)">删除</button>
                </div>
                <div>
                  <label class="block mb-2 text-gray-700 font-medium">标题</label>
                  <input v-model="dynamicPrompt.title" type="text" class="custom-input" placeholder="例如：场景描写" />
                </div>
                <div>
                  <label class="block mb-2 text-gray-700 font-medium">内容</label>
                  <mini-tiptap-editor
                    v-model="dynamicPrompt.content"
                    :maxlength="1500"
                    placeholder="请基于上述世界观..."
                  />
                </div>
                <div>
                  <label class="block mb-2 text-gray-700 font-medium">描述</label>
                  <mini-tiptap-editor 
                    v-model="dynamicPrompt.description" 
                    :maxlength="500"
                    placeholder="对这个辅助提示词的说明"
                  />
                </div>
                 <a-divider v-if="indexStore.isMobile && index < formState.dynamic_prompts.length - 1" class="!my-6" />
            </div>
          </div>
          <button 
            v-if="indexStore.isMobile" 
            @click="addDynamicPrompt" 
            :disabled="formState.dynamic_prompts.length >= 20"
            class="w-full flex items-center justify-center gap-2 text-sm py-2.5 text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-md transition-colors !mt-6 disabled:opacity-50 disabled:cursor-not-allowed"
          >
              <Icon icon="tabler:plus" /> 添加辅助提示词
          </button>
        </div>
        
        <!-- Footer -->
        <div class="shrink-0 flex flex-wrap items-center justify-end gap-y-4 p-6 border-t border-gray-200">
          <!-- Switches -->
          <div class="flex items-center gap-6 mr-auto">
            <!-- Public Switch -->
            <div class="flex items-center gap-2">
              <label class="text-sm text-gray-600">是否公开</label>
              <button
                type="button"
                @click="formState.is_public = !formState.is_public"
                :class="formState.is_public ? 'bg-gray-800' : 'bg-gray-200'"
                class="relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2"
              >
                <span
                  :class="formState.is_public ? 'translate-x-6' : 'translate-x-1'"
                  class="inline-block h-4 w-4 transform rounded-full bg-white transition-transform"
                />
              </button>
            </div>
            <!-- Anonymous Switch (conditional) -->
            <div v-if="formState.is_public" class="flex items-center gap-2">
              <label class="text-sm text-gray-600">是否匿名</label>
              <button
                type="button"
                @click="formState.is_anonymous = !formState.is_anonymous"
                :class="formState.is_anonymous ? 'bg-gray-800' : 'bg-gray-200'"
                class="relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2"
              >
                <span
                  :class="formState.is_anonymous ? 'translate-x-6' : 'translate-x-1'"
                  class="inline-block h-4 w-4 transform rounded-full bg-white transition-transform"
                />
              </button>
            </div>
            <!-- VIP Only Switch (only when public) -->
            <div v-if="formState.is_public" class="flex items-center gap-2">
              <label class="text-sm text-gray-600">仅 VIP 可用</label>
              <a-switch v-model:checked="formState.vip_only" />
            </div>
          </div>

          <!-- Action Buttons -->
          <div class="flex items-center gap-4">
            <button @click="emit('update:visible', false)" class="px-6 py-2 text-gray-600 hover:text-gray-900 rounded-full hover:bg-gray-50 transition-colors duration-200">取消</button>
            <button 
              @click="onFinish" 
              :disabled="loading" 
              class="flex items-center justify-center px-6 py-2 text-white bg-gray-900 rounded-full hover:bg-gray-800 transition-colors duration-200 shadow-lg shadow-gray-900/20 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span v-if="loading" class="mr-2 inline-block animate-spin">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="12" cy="12" r="10" stroke-opacity="0.25"></circle>
                  <path d="M12 2a10 10 0 0 1 10 10" stroke-opacity="0.75"></path>
                </svg>
              </span>
              提交创建
            </button>
          </div>
        </div>
      </div>
    </div>
  </a-modal>
</template>

<script setup>
import { ref, reactive, watch, onMounted, computed } from 'vue';
import { Icon } from '@iconify/vue';
import { message } from 'ant-design-vue';
import { createMyPrompt } from '@/api/prompt.js';
import { useIndexStore } from '@/stores/index';
import MiniTiptapEditor from './MiniTiptapEditor.vue';
// 不再进行 Markdown 转换，直接保存纯文本

const indexStore = useIndexStore();
const props = defineProps({ visible: Boolean });
const emit = defineEmits(['update:visible', 'success']);

const DRAFT_KEY = 'prompt-creator-draft';

const loading = ref(false);
const selectedKey = ref('main');
const customTags = ref(false);

const getInitialFormState = () => ({
  title: '',
  description: '',
  main_prompt: '',
  is_public: false,
  is_anonymous: false,
  vip_only: false,
  dynamic_prompts: [],
  tags: [],
});

const formState = reactive(getInitialFormState());

const addDynamicPrompt = () => {
  if (formState.dynamic_prompts.length >= 20) {
    message.warning('最多只能添加20个辅助提示词');
    return;
  }
  const newIndex = formState.dynamic_prompts.length;
  formState.dynamic_prompts.push({ title: '', content: '', description: '' });
  if (!indexStore.isMobile) {
    selectedKey.value = newIndex;
  }
};

const removeDynamicPrompt = (index) => {
    formState.dynamic_prompts.splice(index, 1);
    if(selectedKey.value === index) {
        selectedKey.value = 'main';
    } else if (typeof selectedKey.value === 'number' && selectedKey.value > index) {
        selectedKey.value = selectedKey.value - 1;
    }
};

const onFinish = async () => {
  if (loading.value) return; // 防止重复点击
  loading.value = true;
  const hide = message.loading('正在提交，请稍候...', 0);
  try {
    // Basic validation
    if (!formState.title || !formState.main_prompt) {
        message.warning('主提示词的标题和内容不能为空');
        loading.value = false;
        return;
    }

    // Helper to check if Tiptap HTML content is effectively empty
    const isTiptapContentEmpty = (htmlString) => {
      if (!htmlString || htmlString === '<p></p>') return true;
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = htmlString;
      return tempDiv.textContent.trim() === '';
    };

    // Filter out dynamic prompts with empty title or content, as per API requirements
    const filteredDynamicPrompts = formState.dynamic_prompts.filter(p => {
        return p.title.trim() !== '' && !isTiptapContentEmpty(p.content);
    });

    // Convert rich text content to Markdown before submitting
    const payload = {
      title: formState.title,
      description: formState.description,
      mainPrompt: formState.main_prompt,
      isPublic: formState.is_public,
      isAnonymous: formState.is_anonymous,
      vipOnly: formState.vip_only,
      dynamicPrompts: filteredDynamicPrompts.map(p => ({
        title: p.title,
        content: p.content,
        description: p.description,
      })),
      tags: customTags.value ? formState.tags : [],
    };

    const res = await createMyPrompt(payload);
    if (res.code === 200) {
      message.success('创建成功！');
      localStorage.removeItem(DRAFT_KEY);
      Object.assign(formState, getInitialFormState()); // Reset form
      customTags.value = false;
      formState.tags = [];
      emit('success');
      emit('update:visible', false);
    } else {
      message.error(res.msg || '创建失败');
    }
  } catch (error) {
    console.error("Create prompt error:", error);
    message.error('创建失败，请稍后再试');
  } finally {
    hide();
    loading.value = false;
  }
};

const enableCustomTags = () => { customTags.value = true; };
const disableCustomTags = () => { customTags.value = false; formState.tags = []; };

// Watch for changes and save to local storage
watch(formState, (newDraft) => {
  localStorage.setItem(DRAFT_KEY, JSON.stringify(newDraft));
}, { deep: true });

// Load from local storage when the modal becomes visible
watch(() => props.visible, (isVisible) => {
  if (isVisible) {
    const savedDraft = localStorage.getItem(DRAFT_KEY);
    if (savedDraft) {
      try {
        const draftData = JSON.parse(savedDraft);
        Object.assign(formState, draftData);
        customTags.value = draftData.tags && draftData.tags.length > 0;
        message.success('已恢复您上次未提交的草稿');
      } catch (e) {
        console.error("Failed to parse saved draft:", e);
        localStorage.removeItem(DRAFT_KEY);
      }
    }
  }
});

watch(() => formState.is_public, (val) => {
  if (!val) {
    formState.vip_only = false;
  }
});
</script>

<style scoped>
.custom-scrollbar {
  scrollbar-width: thin;
  scrollbar-color: rgba(156, 163, 175, 0.5) transparent;
}
.custom-scrollbar::-webkit-scrollbar {
  width: 6px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background-color: rgba(156, 163, 175, 0.4);
  border-radius: 3px;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background-color: rgba(156, 163, 175, 0.6);
} 
.custom-input {
  @apply w-full px-4 py-3 bg-gray-50 rounded-lg outline-none transition duration-200 focus:ring-2 focus:ring-gray-900/20;
}
</style>

<style>
/* 强制Ant Design模态框背景透明 */
.create-prompt-modal .ant-modal-content,
.create-prompt-modal .ant-modal-body {
  padding: 0 !important;
  background-color: transparent !important;
}
</style> 