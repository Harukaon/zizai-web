<template>
  <div>
    <div class="mb-6">
      <button @click="emit('create')" class="px-5 py-2.5 bg-gradient-to-r from-gray-800 to-gray-700 text-white rounded-xl hover:from-gray-900 hover:to-gray-800 transition-all duration-300 shadow-sm hover:shadow-md hover:translate-y-[-1px] flex items-center gap-2">
        <span class="text-lg font-medium">+</span> 创建提示词
      </button>
    </div>
    <a-spin :spinning="loading" tip="正在加载...">
      <div v-if="!loading && list.length === 0" class="text-center py-20 bg-gray-50 dark:bg-gray-800 rounded-xl">
        <p class="text-gray-500 dark:text-gray-400 text-lg">暂无数据，快去创建你的第一个提示词吧！</p>
      </div>
      <div v-else class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        <div 
          v-for="prompt in list" 
          :key="prompt.promptId" 
          class="border border-gray-200 dark:border-gray-800 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all duration-300 hover:translate-y-[-2px] group"
          :class="{
            'bg-gradient-to-br from-blue-50/30 to-white dark:from-blue-900/10 dark:to-gray-900': prompt.permission === 'vip',
            'bg-gradient-to-br from-amber-50/30 to-white dark:from-amber-900/10 dark:to-gray-900': prompt.permission === 'paid',
            'bg-gradient-to-br from-green-50/30 to-white dark:from-green-900/10 dark:to-gray-900': prompt.permission === 'free',
            'bg-gradient-to-br from-white to-gray-50 dark:from-gray-800 dark:to-gray-900': !['vip','paid','free'].includes(prompt.permission)
          }"
        >
          <!-- 标题和操作按钮 -->
          <div class="flex justify-between items-start mb-4">
            <div class="flex items-center flex-1 min-w-0 mb-2 text-gray-900 dark:text-white transition-colors">
              <Icon 
                :icon="{
                  free: 'tabler:lock-open',
                  vip: 'tabler:badge',
                  paid: 'tabler:coin'
                }[prompt.permission]" 
                class="mr-2 text-xl flex-shrink-0" 
                :class="{
                  'text-green-500 dark:text-green-400': prompt.permission === 'free',
                  'text-blue-500 dark:text-blue-400': prompt.permission === 'vip',
                  'text-amber-500 dark:text-amber-400': prompt.permission === 'paid'
                }"
              />
              <h3 class="text-sm font-medium truncate">{{ prompt.title }}</h3>
            </div>
            
            <div class="flex items-center gap-2 text-gray-500">
              <!-- 编辑（仅本人） -->
              <button v-if="String(prompt.authorId) == currentUserId" 
                     @click="emit('edit', prompt)"
                     class="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg text-gray-400 hover:text-blue-500 dark:text-gray-500 dark:hover:text-blue-400 transition-colors">
                <edit-outlined key="edit" class="text-base" />
              </button>
              <!-- 预览上线版本（所有人可见） -->
              <button v-if="prompt.isListed" 
                     @click="handlePreview(prompt.promptId)"
                     class="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg text-gray-400 hover:text-indigo-500 dark:text-gray-500 dark:hover:text-indigo-400 transition-colors">
                <eye-outlined key="preview" class="text-base" />
              </button>
              
              <!-- 提交审核（仅本人草稿） -->
              <button v-if="String(prompt.authorId) == currentUserId && prompt.editStatus === 'draft'" 
                     @click="handleSubmitReview(prompt.promptId)"
                     class="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg text-gray-400 hover:text-green-500 dark:text-gray-500 dark:hover:text-green-400 transition-colors">
                <check-circle-outlined class="text-base" />
              </button>

              <!-- 二创（非本人且 free） -->
              <button v-if="String(prompt.authorId) != currentUserId && prompt.permission === 'free'" 
                     @click="handleFork(prompt.promptId)"
                     class="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg text-gray-400 hover:text-purple-500 dark:text-gray-500 dark:hover:text-purple-400 transition-colors">
                <copy-outlined class="text-base" />
              </button>

              <!-- 删除 / 删除审核（仅本人） -->
              <a-popconfirm
                v-if="String(prompt.authorId) == currentUserId"
                :title="prompt.isListed ? '该提示词已公开上架，将进入删除审核流程，确定继续？' : '确定删除这个提示词吗？'"
                ok-text="确认"
                cancel-text="取消"
                @confirm="handleDelete(prompt.promptId)"
                        @cancel="e => e.stopPropagation()"
              >
                <button 
                  class="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg text-red-400 hover:text-red-500 dark:text-red-500 dark:hover:text-red-400 transition-colors"
                >
                  <delete-outlined class="text-base" />
                </button>
              </a-popconfirm>
            </div>
          </div>
          
          <!-- 提示词描述 -->
          <p class="text-sm text-gray-600 dark:text-gray-400 line-clamp-3 mb-4 min-h-[4.5em]">
            {{ prompt.description || '暂无描述' }}
          </p>
          
          <!-- 标签 -->
          <div v-if="prompt.tags && prompt.tags.length" class="flex flex-wrap gap-2 mb-2">
            <span
              v-for="tag in prompt.tags"
              :key="tag"
              class="px-2 py-0.5 rounded-md bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 text-xs"
            >{{ tag }}</span>
          </div>
          
          <!-- 底部信息 -->
          <div class="flex items-center justify-between mt-4 pt-3 border-t border-gray-200 dark:border-gray-700">
            <div class="flex flex-wrap items-center gap-2">
              <!-- 状态标签 -->
              <div v-if="prompt.editStatus && prompt.editStatus !== 'none'" class="flex items-center text-xs"
                :class="{
                  'text-orange-500 dark:text-orange-400': prompt.editStatus === 'draft',
                  'text-purple-500 dark:text-purple-400': prompt.editStatus === 'pending_review',
                    'text-amber-500 dark:text-amber-400': prompt.editStatus === 'pending_delete',
                  'text-red-500 dark:text-red-400': prompt.editStatus === 'rejected'
                }">
                <Icon :icon="{
                  draft: 'tabler:pencil',
                  pending_review: 'tabler:clock',
                  pending_delete: 'tabler:trash-x',
                  rejected: 'tabler:x'
                }[prompt.editStatus]" class="mr-1 text-base" />
                <span>{{ {
                  draft: '草稿',
                  pending_review: '修改审核中',
                  pending_delete: '删除审核中',
                  rejected: '已驳回'
                }[prompt.editStatus] }}</span>
              </div>
              
              <!-- 审核状态标签 -->
              <div v-if="prompt.auditStatus && prompt.editStatus !== 'pending_delete'" class="flex items-center text-xs"
                   :class="{
                    'text-gray-400 dark:text-gray-500': prompt.auditStatus === 'personal',
                    'text-purple-500 dark:text-purple-400': prompt.auditStatus === 'audit_on',
                    'text-green-500 dark:text-green-400': prompt.auditStatus === 'online',
                    'text-red-500 dark:text-red-400': prompt.auditStatus === 'audit_off'
                   }">
                <Icon :icon="{
                  personal: 'tabler:lock',
                  audit_on: 'tabler:clock',
                  online: 'tabler:cloud-upload',
                  audit_off: 'tabler:cloud-off'
                }[prompt.auditStatus]" class="mr-1 text-base" />
                <span>{{ {
                  personal: '个人',
                  audit_on: '上线审核中',
                  online: '已上架',
                  audit_off: '已下线'
                }[prompt.auditStatus] }}</span>
              </div>
            </div>
            
            <div class="flex items-center text-xs text-gray-400 dark:text-gray-500">
              <Icon icon="tabler:calendar" class="mr-1.5 text-base" />
              <span>{{ new Date(prompt.updateTime).toLocaleDateString() }}</span>
            </div>
          </div>
        </div>
      </div>
    </a-spin>
    <div v-if="total > 0" class="flex justify-center mt-8">
      <a-pagination
        v-model:current="pagination.current"
        v-model:pageSize="pagination.pageSize"
        :total="total"
        show-less-items
        @change="handlePageChange"
      />
    </div>
  </div>

  <!-- 改进后的预览模态框，与编辑/创建模态框风格一致 -->
  <a-modal
    v-model:open="showPreview"
    :width="800"
    :footer="null"
    :mask-closable="true"
    class="preview-prompt-modal"
    :body-style="{ padding: 0 }"
    :style="{ top: '7vh' }"
  >
    <div class="flex h-[600px]">
      <!-- Left Info Panel -->
      <div class="w-1/3 bg-gradient-to-br from-gray-900 to-gray-800 text-white p-8 rounded-l-2xl flex flex-col">
        <div class="shrink-0 mb-8">
          <h3 class="text-2xl font-bold">提示词预览</h3>
          <p class="text-gray-400 mt-2">{{ previewData.title }}</p>
        </div>
        <div class="flex-1 overflow-y-auto custom-scrollbar -mr-4 pr-4">
          <div 
            @click="previewSelectedKey = 'main'" 
            class="flex items-center gap-3 px-4 py-2.5 rounded-md cursor-pointer transition-colors"
            :class="previewSelectedKey === 'main' ? 'bg-white/20' : 'hover:bg-white/10'"
          >
            <Icon icon="tabler:notebook" class="w-5 h-5 text-white/80" />
            <span class="font-medium text-sm">主提示词</span>
          </div>
          <a-divider v-if="previewData.dynamicPrompts && previewData.dynamicPrompts.length > 0" class="!my-3 border-white/10" />
          <div v-if="previewData.dynamicPrompts && previewData.dynamicPrompts.length > 0" class="flex items-center gap-2 px-4 mb-2">
            <h4 class="text-xs font-semibold text-gray-400 uppercase tracking-wider">辅助模块</h4>
          </div>
          <div 
            v-for="(dp, index) in previewData.dynamicPrompts" 
            :key="dp.id || index"
            @click="previewSelectedKey = index"
            class="flex items-center gap-3 px-4 py-2.5 rounded-md cursor-pointer transition-colors"
            :class="previewSelectedKey === index ? 'bg-white/20' : 'hover:bg-white/10'"
          >
            <Icon icon="tabler:puzzle-2" class="w-5 h-5 text-white/80" />
            <span class="font-medium text-sm flex-1 truncate">{{ dp.title || `辅助 #${index + 1}` }}</span>
          </div>
        </div>
        <div class="shrink-0 pt-4 mt-2">
          <!-- 权限标签 -->
          <div class="flex items-center gap-2 mt-4 text-sm text-gray-300">
            <Icon :icon="{ free: 'tabler:lock-open', vip: 'tabler:badge', paid: 'tabler:coin' }[previewData.permission || 'free']" class="mr-1" />
            {{ { free:'免费使用', vip:'仅限VIP', paid:'付费使用' }[previewData.permission || 'free'] }}
          </div>
        </div>
      </div>

      <!-- Right Preview Content Panel -->
      <div class="w-2/3 flex flex-col bg-white rounded-r-2xl">
        <div class="flex-1 overflow-y-auto custom-scrollbar p-8 space-y-6">
          <!-- Main Content -->
          <div v-show="previewSelectedKey === 'main'">
            <div class="prose dark:prose-invert max-w-none" v-html="previewData.mainPromptHtml"></div>
          </div>
          
          <!-- Dynamic Prompts Content -->
          <div v-for="(dp, index) in previewData.dynamicPrompts" :key="dp.id || index">
            <div v-show="previewSelectedKey === index" class="space-y-6">
              <h3 class="text-lg font-semibold mb-4">{{ dp.title || `辅助模块 #${index + 1}` }}</h3>
              <div class="prose dark:prose-invert max-w-none" v-html="dp.contentHtml"></div>
            </div>
          </div>
        </div>
        
        <!-- Footer -->
        <div class="shrink-0 flex items-center justify-end p-6 border-t border-gray-200">
          <button @click="showPreview = false" class="px-6 py-2 text-white bg-gray-900 rounded-full hover:bg-gray-800">
            关闭
          </button>
        </div>
      </div>
    </div>
  </a-modal>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import { getMyPrompts, deleteMyPrompt, forkPrompt, getMarketPromptDetail, submitMainPromptReview } from '@/api/prompt.js';
import { message } from 'ant-design-vue';
import { EditOutlined, CopyOutlined, DeleteOutlined, EyeOutlined, CheckCircleOutlined } from '@ant-design/icons-vue';
import { markdownToHtml } from '@/utils/markdown.js';
import { useAuthStore } from '@/stores/authStore';
import { Icon } from '@iconify/vue';

const emit = defineEmits(['create', 'edit']);

const list = ref([]);
const total = ref(0);
const loading = ref(false);

// Preview modal state
const showPreview = ref(false);
const previewData = ref({});
const previewSelectedKey = ref('main');

const pagination = ref({
  current: 1,
  pageSize: 10,
});

// 当前登录用户ID
const authStore = useAuthStore();
const info = authStore.userInfo;
const id = info ? (info.id ?? info.userId) : null;
const currentUserId = computed(() => {
  return id ? String(id) : '';
});

const fetchData = async (page = 1, pageSize = 10) => {
  loading.value = true;
  try {
    const params = { pageNum: page, pageSize: pageSize };
    const res = await getMyPrompts(params);
    if (res.code === 200 && res.data) {
      // 只显示本人提示词的全部信息，非本人只显示基础信息且隐藏编辑状态
      list.value = res.data.records.map(p => {
        if (String(p.authorId) !== currentUserId.value) {
          // 非本人，隐藏编辑相关状态
          return {
            ...p,
            editStatus: undefined,
            auditStatus: undefined,
            isListed: undefined
          };
        }
        return p;
      });
      total.value = res.data.total;
      pagination.value.current = res.data.current;
      console.log('DEBUG currentUserId:', currentUserId.value, 'userInfo:', authStore.userInfo);
      console.table(list.value.map(p => ({promptId:p.promptId, perm: p.permission, authorId:p.authorId, isAuthor: String(p.authorId)==currentUserId.value })));
    } else {
      message.error(res.msg || '获取列表失败');
    }
  } catch (error) {
    console.error("Failed to fetch my prompts:", error);
    message.error('获取列表失败，请检查网络');
  } finally {
    loading.value = false;
  }
};

const handlePageChange = (page, pageSize) => {
  fetchData(page, pageSize);
};

const handleDelete = async (promptId) => {
  try {
    const res = await deleteMyPrompt(promptId);
    if (res.code === 200) {
      message.success('删除成功');
      fetchData(pagination.value.current, pagination.value.pageSize);
    } else {
      message.error(res.msg || '删除失败');
    }
  } catch (error) {
    message.error('删除失败，请稍后重试');
  }
};

const handleFork = async (promptId) => {
  try {
    const res = await forkPrompt(promptId);
    if (res.code === 200) {
      message.success('二创成功，已生成新的提示词草稿');
      fetchData(1, pagination.value.pageSize);
    } else {
      message.error(res.msg || '二创失败');
    }
  } catch (error) {
    message.error('二创失败，请稍后重试');
  }
};

const handlePreview = async (promptId) => {
  try {
    const res = await getMarketPromptDetail({ promptId });
    if (res.code === 200 && res.data) {
      const data = res.data;
      // convert md to html for display
      data.mainPromptHtml = markdownToHtml(data.mainPrompt);
      if (data.dynamicPrompts) {
        data.dynamicPrompts.forEach(p => {
          p.contentHtml = markdownToHtml(p.content);
        });
      }
      previewData.value = data;
      previewSelectedKey.value = 'main'; // 重置为主提示词
      showPreview.value = true;
    } else {
      message.error(res.msg || '获取详情失败');
    }
  } catch (e) {
    message.error('获取详情失败');
  }
};

const handleSubmitReview = async (promptId) => {
  const hide = message.loading('AI 审核中，请稍候...', 0);
  try {
    const mainRes = await submitMainPromptReview({ promptId });
    if (mainRes.code !== 200) {
      throw new Error(mainRes.msg || '提交审核失败');
    }
    
    message.success('提交审核成功');
    fetchData(pagination.value.current, pagination.value.pageSize);
  } catch (error) {
    message.error(error.message || '提交审核失败');
  } finally {
    hide();
  }
};

onMounted(() => {
  fetchData();
});

defineExpose({
  refresh: fetchData,
});
</script> 

<style scoped>
.line-clamp-3 {
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;  
  overflow: hidden;
}

.line-clamp-1 {
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;  
  overflow: hidden;
}

/* 增加暗色模式和滚动条美化 */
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

<style>
/* 强制Ant Design模态框背景透明 */
.preview-prompt-modal .ant-modal-content,
.preview-prompt-modal .ant-modal-body {
  padding: 0 !important;
  background-color: transparent !important;
}
</style> 