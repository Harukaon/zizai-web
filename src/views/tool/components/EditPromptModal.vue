<template>
  <a-modal
    :open="visible"
    @update:open="handleClose"
    :footer="null"
    :mask-closable="false"
    class="edit-prompt-modal"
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
          <h3 class="text-2xl font-bold">编辑提示词</h3>
          <p class="text-gray-400 mt-2">{{ formState.title }}</p>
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
          <a-divider v-if="formState.dynamicPrompts.filter(p => !p._deleted).length > 0" class="!my-3 border-white/10" />
          <div v-if="formState.dynamicPrompts.filter(p => !p._deleted).length > 0" class="flex items-center gap-2 px-4 mb-2">
            <h4 class="text-xs font-semibold text-gray-400 uppercase tracking-wider">辅助模块</h4>
          </div>
          <div 
            v-for="(dynamicPrompt, index) in formState.dynamicPrompts.filter(p => !p._deleted)" 
            :key="dynamicPrompt.id || index"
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
              :disabled="formState.dynamicPrompts.length >= 20"
              class="w-full flex items-center justify-center gap-2 text-sm py-2.5 text-gray-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Icon icon="tabler:plus" /> 添加辅助提示词
            </button>
        </div>
      </div>

      <!-- Right Editor Panel -->
      <div class="w-full md:w-2/3 flex flex-col bg-white" :class="indexStore.isMobile ? 'rounded-2xl' : 'rounded-r-2xl'">
        <div class="flex-1 overflow-y-auto custom-scrollbar p-8 space-y-6">
          <!-- 提示：公开提示词编辑说明 -->
          <div v-if="props.isListed" class="p-3 bg-yellow-50 border border-yellow-200 rounded text-sm text-yellow-800 flex gap-2">
            <Icon icon="tabler:info-circle" class="w-4 h-4 mt-0.5 flex-shrink-0" />
            <span>{{ listedInfoMessage }}</span>
          </div>
          <div v-show="selectedKey === 'main'">
            <div>
              <label class="block mb-2 text-gray-700 font-medium">标题</label>
              <input v-model="formState.title" type="text" maxlength="100" class="custom-input" placeholder="提示词标题" />
            </div>
             <div>
              <label class="block mb-2 text-gray-700 font-medium">描述</label>
              <mini-tiptap-editor v-model="formState.description" :maxlength="500" />
            </div>
            <div v-if="customTags">
              <label class="block mb-2 text-gray-700 font-medium">标签</label>
              <a-select
                mode="tags"
                v-model:value="formState.tags"
                :max-tag-count="5"
                placeholder="输入后回车添加标签 (留空自动生成)"
                style="width: 100%;"
              />
              <a class="mt-1 inline-block text-xs text-blue-500 cursor-pointer" @click="disableCustomTags">恢复 AI 生成</a>
            </div>
            <div v-else class="flex items-center text-sm text-gray-500 mb-4">
              <span class="flex-1">已启用 AI 自动生成标签</span>
              <a class="text-blue-600 cursor-pointer" @click="enableCustomTags">手动编辑标签</a>
            </div>
            <div>
              <label class="block mb-2 text-gray-700 font-medium">主提示词内容</label>
              <mini-tiptap-editor v-model="formState.mainPrompt" :maxlength="4000" />
            </div>
          </div>
          <div v-for="(dynamicPrompt, index) in formState.dynamicPrompts" :key="dynamicPrompt.id || index">
            <div v-show="!dynamicPrompt._deleted && selectedKey === index" class="space-y-6">
                <div class="flex justify-between items-center">
                  <h3 class="text-lg font-semibold">{{ dynamicPrompt.title || `辅助提示词 #${index + 1}` }}</h3>
                </div>
                <div>
                  <label class="block mb-2 text-gray-700 font-medium">标题</label>
                  <input v-model="dynamicPrompt.title" type="text" class="custom-input" placeholder="辅助模块标题" />
                </div>
                <div>
                  <label class="block mb-2 text-gray-700 font-medium">内容</label>
                  <mini-tiptap-editor v-model="dynamicPrompt.content" :maxlength="1500" />
                </div>
                <div>
                  <label class="block mb-2 text-gray-700 font-medium">描述</label>
                  <mini-tiptap-editor v-model="dynamicPrompt.description" :maxlength="500" />
                </div>
            </div>
          </div>
        </div>
        
        <div class="shrink-0 flex flex-wrap items-center justify-end gap-y-4 p-6 border-t border-gray-200">
          <div class="flex items-center gap-6 mr-auto">
             <div class="flex items-center gap-2">
              <label class="text-sm text-gray-600">是否公开</label>
               <a-switch v-model:checked="formState.isPublic" />
            </div>
            <div v-if="formState.isPublic" class="flex items-center gap-2">
              <label class="text-sm text-gray-600">是否匿名</label>
              <a-switch v-model:checked="formState.isAnonymous" />
            </div>
          </div>
          <div class="flex items-center gap-4">
            <button @click="handleClose" class="px-6 py-2 rounded-full hover:bg-gray-50">取消</button>
            <button 
              @click="onSave" 
              :disabled="loading" 
              class="flex items-center justify-center px-6 py-2 text-white bg-gray-900 rounded-full hover:bg-gray-800 transition-colors duration-200 shadow-lg shadow-gray-900/20 disabled:opacity-50 disabled:cursor-not-allowed">
              <span v-if="loading" class="mr-2 inline-block animate-spin">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="12" cy="12" r="10" stroke-opacity="0.25" />
                  <path d="M12 2a10 10 0 0 1 10 10" stroke-opacity="0.75" />
                </svg>
              </span>
              保存草稿
            </button>
          </div>
        </div>
      </div>
    </div>
  </a-modal>
</template>

<script setup>
import { ref, reactive, watch, computed } from 'vue';
import { Icon } from '@iconify/vue';
import { message } from 'ant-design-vue';
import { getMarketPromptDetail, getMyPromptDetail, editPrompt } from '@/api/prompt.js';
import { useIndexStore } from '@/stores/index';
import MiniTiptapEditor from './MiniTiptapEditor.vue';
// 移除 Markdown 转换，直接保存纯文本
import _ from 'lodash';
import { useAuthStore } from '@/stores/authStore';

const indexStore = useIndexStore();
const props = defineProps({
  visible: Boolean,
  promptId: Number,
  isListed: Boolean,
  authorId: [Number, String],
});
const emit = defineEmits(['update:visible', 'success']);

const loading = ref(false);
const selectedKey = ref('main');
const originalData = ref(null);
const customTags = ref(false);

const authStore = useAuthStore();
const currentUserId = authStore.userInfo ? String(authStore.userInfo.id ?? authStore.userInfo.userId) : '';

const getInitialFormState = () => ({
  promptId: null,
  title: '',
  description: '',
  mainPrompt: '',
  isPublic: false,
  isAnonymous: false,
  dynamicPrompts: [],
  editStatus: 'none',
  tags: [],
  vip_only: false, // 是否仅 VIP 可见（创建后不可再修改，但需随草稿保存）
});

const formState = reactive(getInitialFormState());

// 公开上架提示词的编辑说明
const listedInfoMessage = computed(() => {
  if (!props.isListed) return '';
  
  // 如果主提示词或任一动态提示词为草稿状态
  const hasDraft = formState.editStatus === 'draft' || formState.dynamicPrompts.some(p => p.editStatus === 'draft');
  
  if (hasDraft) {
    return '您正在编辑草稿版本。所有修改将保存为草稿，请在列表中点击"提交审核"按钮将草稿提交审核，审核通过后才会替换线上内容。';
  }
  return '该提示词已公开上架。所有修改将创建草稿，请在列表中点击"提交审核"按钮将草稿提交审核，审核通过后才会替换线上内容。';
});

const fetchData = async (id) => {
  if (!id) return;
  loading.value = true;
  try {
    let res;
    // 作者本人始终使用 getMyPromptDetail 以获取草稿/审核字段
    const isAuthor = props.authorId && String(props.authorId) === currentUserId;
    if (isAuthor) {
      res = await getMyPromptDetail({ promptId: id });
    } else if (props.isListed) {
      res = await getMarketPromptDetail({ promptId: id });
    } else {
      res = await getMyPromptDetail({ promptId: id });
    }
    if (res.code === 200 && res.data) {
      const data = res.data;
      originalData.value = _.cloneDeep(data); // 保存原始数据
      
      // 如果后端返回了草稿 JSON，则优先使用草稿内容覆盖
      let dynamicList = data.dynamicPrompts || [];
      if (data.draftData) {
        try {
          const draft = JSON.parse(data.draftData);
          // 基础字段覆盖
          if (draft.title) data.title = draft.title;
          if (draft.description) data.description = draft.description;
          if (draft.mainPrompt) data.mainPrompt = draft.mainPrompt;
          if (draft.hasOwnProperty('isAnonymous')) data.isAnonymous = draft.isAnonymous;
          if (Array.isArray(draft.dynamicPrompts)) {
            dynamicList = draft.dynamicPrompts;
          }
          // 确保标签数组正确处理
          if (draft.tags && Array.isArray(draft.tags)) {
            data.tags = draft.tags;
          }
          // 若草稿中包含 vipOnly 字段，则覆盖
          if (draft.hasOwnProperty('vipOnly')) {
            data.vip_only = Boolean(draft.vipOnly);
          }
        } catch (e) {
          console.warn('草稿 JSON 解析失败', e);
        }
      }

      // 确保tags字段始终是数组
      if (!data.tags) {
        data.tags = [];
      }

      // 从 permission 字段推断 VIP 权限（后端可能返回）
      if (data.permission) {
        data.vip_only = data.permission === 'vip';
      }

      // 若后端未返回但前面未设置，保证字段存在
      if (typeof data.vip_only === 'undefined') {
        data.vip_only = false;
      }

      // 不再进行 Markdown->HTML 转换，直接使用原文本

      dynamicList.forEach(p => {
        // 保持原文本
      });
      data.dynamicPrompts = dynamicList;

      Object.assign(formState, data);
      customTags.value = data.tags && data.tags.length > 0;
    } else {
      message.error(res.msg || '获取详情失败');
    }
  } catch (error) {
    message.error('获取详情失败');
  } finally {
    loading.value = false;
  }
};

// Helper: 判断富文本内容是否为空（与 CreatePromptModal 保持一致）
const isTiptapContentEmpty = (htmlString) => {
  if (!htmlString || htmlString === '<p></p>') return true;
  const tempDiv = document.createElement('div');
  tempDiv.innerHTML = htmlString;
  return tempDiv.textContent.trim() === '';
};

const addDynamicPrompt = async () => {
  if (formState.dynamicPrompts.length >= 20) {
      message.warning('最多只能添加20个辅助提示词');
      return;
  }
  const newPrompt = {
      id: undefined, // 标识为新建未保存
      title: '',
      content: '',
      description: '',
      editStatus: 'draft',
  };
  formState.dynamicPrompts.push(newPrompt);
  selectedKey.value = formState.dynamicPrompts.length - 1;
};

const removeDynamicPrompt = (index) => {
  const dp = formState.dynamicPrompts[index];
  if (!dp) return;
  if (!dp.id) {
    // 新建未保存直接彻底删除
        formState.dynamicPrompts.splice(index, 1);
        } else {
    // 标记删除但保留条目用于后端同步
    dp._deleted = true;
        }
  // 若当前选中被隐藏，则切换到主提示词
  if (selectedKey.value === index) {
    selectedKey.value = 'main';
    }
};

const onSave = async () => {
    if (loading.value) return;
    loading.value = true;
    try {
    // Assemble dynamicPrompts payload
    const dynamicPayload = formState.dynamicPrompts.map(dp => ({
      id: dp.id || null,
      title: dp.title,
      content: dp.content,
      description: dp.description,
      deleted: dp._deleted || false,
    }));

    const draft = {
      title: formState.title,
      description: formState.description,
      mainPrompt: formState.mainPrompt,
      isPublic: formState.isPublic,
      isAnonymous: formState.isAnonymous,
      dynamicPrompts: dynamicPayload,
      tags: customTags.value ? formState.tags : [],
      vipOnly: formState.vip_only, // 保持 vip 状态
    };

    const payload = {
      promptId: formState.promptId,
      draftData: JSON.stringify(draft),
    };

    const res = await editPrompt(payload);
    if (res.code !== 200) throw new Error(res.msg || '保存失败');

        message.success('保存成功！');
        handleClose();
        emit('success');
    } catch (error) {
        message.error(error.message || '保存失败');
    } finally {
        loading.value = false;
    }
};

const handleClose = () => {
    Object.assign(formState, getInitialFormState());
    originalData.value = null;
    emit('update:visible', false);
}

watch(() => props.promptId, (newId) => {
  if (props.visible && newId) {
    fetchData(newId);
  }
}, { immediate: true });

// 再监听 visible，本次打开时重新拉取
watch(() => props.visible, (isOpen) => {
  if (isOpen && props.promptId) {
    fetchData(props.promptId);
  }
});

const enableCustomTags = () => { customTags.value = true; };
const disableCustomTags = () => { customTags.value = false; formState.tags = []; };

watch(() => formState.isPublic, (val) => {
  if (!val) {
    formState.vip_only = false;
    customTags.value = customTags.value; // no-op keep export maybe remove
  }
});

</script>

<style>
.edit-prompt-modal .ant-modal-content,
.edit-prompt-modal .ant-modal-body {
  padding: 0 !important;
  background-color: transparent !important;
}

/* 与 CreatePromptModal.vue 保持一致的输入框与滚动条样式 */
.custom-input {
  @apply w-full px-4 py-3 bg-gray-50 rounded-lg outline-none transition duration-200 focus:ring-2 focus:ring-gray-900/20;
}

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
</style>