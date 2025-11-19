<template>
  <div>
    <!-- 搜索和筛选区域 -->
    <div class="mb-8 space-y-4">
      <!-- 搜索框 -->
      <div class="relative">
        <input
          v-model="keyword"
          type="text"
          placeholder="搜索提示词..."
          class="w-full px-4 py-3 pl-10 bg-gray-50 dark:bg-gray-800 rounded-xl outline-none transition duration-200 focus:ring-2 focus:ring-gray-900/20 dark:focus:ring-gray-100/20"
          @keyup.enter="handleSearch"
        />
        <Icon 
          icon="tabler:search" 
          class="absolute left-3.5 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500" 
        />
        <button 
          v-if="keyword" 
          @click="clearSearch" 
          class="absolute right-3.5 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300"
        >
          <Icon icon="tabler:x" />
        </button>
      </div>
      
      <!-- 筛选和排序 -->
      <div class="flex flex-wrap items-center justify-between gap-y-3">
        <!-- 权限筛选 -->
        <!--
        <div class="flex flex-wrap items-center gap-2">
          <button 
            v-for="option in permissionOptions" 
            :key="option.value"
            @click="setPermissionFilter(option.value)"
            :class="[
              'px-3 py-1.5 rounded-lg text-xs transition-colors',
              permission === option.value 
                ? 'bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900' 
                : 'text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700'
            ]"
          >
            {{ option.label }}
          </button>
        </div>
        -->
        
        <!-- 排序选项 -->
        <!--
        <div class="flex items-center gap-2">
          <span class="text-xs text-gray-500 dark:text-gray-400">排序：</span>
          <a-dropdown :trigger="['click']">
            <button class="flex items-center gap-1 px-3 py-1.5 bg-gray-100 dark:bg-gray-800 rounded-lg text-xs hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors">
              {{ getSortByLabel() }}
              <Icon icon="tabler:chevron-down" class="ml-1" />
            </button>
            <template #overlay>
              <a-menu @click="handleSortByChange">
                <a-menu-item v-for="option in sortByOptions" :key="option.value">
                  <div class="flex items-center gap-2">
                    <Icon :icon="option.icon" />
                    <span>{{ option.label }}</span>
                  </div>
                </a-menu-item>
              </a-menu>
            </template>
          </a-dropdown>
        </div>
        -->
        
        <!-- 标签筛选 -->
        <div class="flex items-center gap-2">
          <span class="text-xs text-gray-500 dark:text-gray-400">标签：</span>
          <a-select
            v-model:value="selectedTag"
            allow-clear
            :options="tagOptions"
            placeholder="全部"
            style="min-width: 120px;"
            size="small"
            @change="handleTagChange"
          />
        </div>
      </div>
    </div>
    
    <a-spin :spinning="loading" tip="正在加载...">
      <div v-if="!loading && list.length === 0" class="text-center py-20 bg-gray-50 dark:bg-gray-800 rounded-xl">
        <p class="text-gray-500 dark:text-gray-400 text-lg">市场空空如也，等候创作者入驻。</p>
      </div>
      <div v-else class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        <div 
          v-for="prompt in list" 
          :key="prompt.promptId" 
          class="border border-gray-200 dark:border-gray-800 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all duration-300 hover:translate-y-[-2px] group"
          :class="{
            'bg-gradient-to-br from-blue-50/30 to-white dark:from-blue-900/10 dark:to-gray-900': prompt.permission == 'vip',
            'bg-gradient-to-br from-amber-50/30 to-white dark:from-amber-900/10 dark:to-gray-900': prompt.permission == 'paid',
            'bg-gradient-to-br from-green-50/30 to-white dark:from-green-900/10 dark:to-gray-900': prompt.permission == 'free',
            'bg-gradient-to-br from-white to-gray-50 dark:from-gray-800 dark:to-gray-900': !['vip','paid','free'].includes(prompt.permission)
          }"
        >
          <!-- 标题和作者信息 -->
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
            
            <div class="flex items-center">
              <div class="flex items-center px-2.5 py-1 bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 rounded-full text-xs">
                <Icon icon="tabler:user" class="mr-1 text-xs" />
                {{ prompt.authorNickname }}
              </div>
            </div>
          </div>
          
          <!-- 提示词描述 -->
          <p 
            class="text-sm text-gray-600 dark:text-gray-400 line-clamp-3 mb-4 min-h-[4.5em] cursor-pointer hover:text-gray-800 dark:hover:text-gray-200 transition-colors"
            @click="showDescription(prompt)"
          >
                {{ prompt.description || '暂无描述' }}
              </p>
          
          <!-- 标签 -->
          <div v-if="prompt.tags && prompt.tags.length" class="flex flex-wrap gap-2 mb-3">
            <span v-for="tag in prompt.tags" :key="tag" class="px-2 py-0.5 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 text-xs rounded-md">{{ tag }}</span>
          </div>
          
          <!-- 底部信息 -->
          <div class="flex items-center justify-between mt-4 pt-3 border-t border-gray-200 dark:border-gray-700">
            <div class="flex items-center gap-4">
              <!-- 评分 -->
              <!--
              <div class="flex items-center text-amber-500 dark:text-amber-400">
                <Icon icon="tabler:star" class="mr-1 text-base" />
                <span class="text-xs">{{ prompt.score }}</span>
              </div>
              -->
              
              <!-- 使用次数 -->
              <!--
              <div class="flex items-center text-gray-500 dark:text-gray-400">
                <Icon icon="tabler:users" class="mr-1 text-base" />
                <span class="text-xs">{{ prompt.usageCount }}</span>
              </div>
              -->

              <!-- 权限/价格 -->
              <div class="flex items-center"
                :class="{
                  'text-green-500 dark:text-green-400': prompt.permission === 'free',
                  'text-blue-500 dark:text-blue-400': prompt.permission === 'vip',
                  'text-amber-500 dark:text-amber-400': prompt.permission === 'paid'
                }">
                <Icon :icon="{
                  free: 'tabler:lock-open',
                  vip: 'tabler:badge',
                  paid: 'tabler:coin'
                }[prompt.permission]" class="mr-1 text-base" />
                <span class="text-xs">
              {{ prompt.permission === 'paid' ? `${prompt.price} 额度` : (prompt.permission === 'vip' ? 'VIP' : '免费') }}
                </span>
              </div>
            </div>

            <!-- 获取按钮 -->
            <div>
              <button 
                v-if="!prompt.isAcquired" 
                @click="handleAcquire(prompt)"
                class="px-3 py-1.5 bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 rounded-lg text-xs hover:bg-gray-800 dark:hover:bg-white transition-colors"
              >
              获取
              </button>
              <div v-else class="flex items-center text-xs text-gray-400 dark:text-gray-500">
                <Icon icon="tabler:check" class="mr-1 text-green-500" />
                已获取
              </div>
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

    <!-- 描述详情弹窗 -->
    <a-modal
      v-model:open="descriptionModalVisible"
      :title="selectedPrompt?.title || '提示词详情'"
      :footer="null"
      width="600px"
      @cancel="closeDescriptionModal"
    >
      <div class="py-4">
        <div class="mb-4">
          <h4 class="text-gray-700 dark:text-gray-300 font-medium mb-2">描述</h4>
          <div class="text-gray-600 dark:text-gray-400 leading-relaxed whitespace-pre-wrap">
            {{ selectedPrompt?.description || '暂无描述' }}
          </div>
        </div>
        
        <div v-if="selectedPrompt?.tags && selectedPrompt.tags.length" class="mb-4">
          <h4 class="text-gray-700 dark:text-gray-300 font-medium mb-2">标签</h4>
          <div class="flex flex-wrap gap-2">
            <span 
              v-for="tag in selectedPrompt.tags" 
              :key="tag" 
              class="px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 text-xs rounded-md"
            >
              {{ tag }}
            </span>
          </div>
        </div>

        <div class="mb-4">
          <h4 class="text-gray-700 dark:text-gray-300 font-medium mb-2">权限</h4>
          <div class="flex items-center"
            :class="{
              'text-green-500 dark:text-green-400': selectedPrompt?.permission === 'free',
              'text-blue-500 dark:text-blue-400': selectedPrompt?.permission === 'vip',
              'text-amber-500 dark:text-amber-400': selectedPrompt?.permission === 'paid'
            }">
            <Icon :icon="{
              free: 'tabler:lock-open',
              vip: 'tabler:badge',
              paid: 'tabler:coin'
            }[selectedPrompt?.permission]" class="mr-2 text-lg" />
            <span>
              {{ selectedPrompt?.permission === 'paid' 
                ? `${selectedPrompt.price} 额度` 
                : (selectedPrompt?.permission === 'vip' ? 'VIP' : '免费') 
              }}
            </span>
          </div>
        </div>

        <div>
          <h4 class="text-gray-700 dark:text-gray-300 font-medium mb-2">作者</h4>
          <div class="flex items-center">
            <Icon icon="tabler:user" class="mr-2 text-purple-500" />
            <span class="text-gray-600 dark:text-gray-400">{{ selectedPrompt?.authorNickname }}</span>
          </div>
        </div>
      </div>
    </a-modal>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import { getMarketPrompts, acquirePrompt } from '@/api/prompt.js';
import { message } from 'ant-design-vue';
import { Icon } from '@iconify/vue';
import { useAuthStore } from '@/stores/authStore';

const list = ref([]);
const total = ref(0);
const loading = ref(false);
const keyword = ref('');
const sortBy = ref('newest'); // 默认按最新排序
const permission = ref(''); // 空字符串表示全部
const selectedTag = ref('');
const tagOptions = ref([]);

// 描述弹窗相关状态
const descriptionModalVisible = ref(false);
const selectedPrompt = ref(null);

const pagination = ref({
  current: 1,
  pageSize: 10,
});

// 权限筛选选项
const permissionOptions = [
  { label: '全部', value: '' },
  { label: '免费', value: 'free' },
  { label: 'VIP', value: 'vip' },
  { label: '付费', value: 'paid' }
];

// 排序选项
const sortByOptions = [
  { label: '最新', value: 'newest', icon: 'tabler:clock' },
  { label: '最热', value: 'hottest', icon: 'tabler:flame' },
  { label: '评分最高', value: 'score', icon: 'tabler:star' }
];

const getSortByLabel = () => {
  const option = sortByOptions.find(opt => opt.value === sortBy.value);
  return option ? option.label : '最新';
};

const authStore = useAuthStore();

const fetchData = async (page = 1, pageSize = 10) => {
  loading.value = true;
  try {
    const params = { 
      current: page, 
      size: pageSize,
      keyword: keyword.value || undefined,
      sortBy: sortBy.value,
      permission: permission.value || undefined,
      tag: selectedTag.value || undefined,
    };
    const res = await getMarketPrompts(params);
    if (res.code === 200 && res.data) {
      list.value = res.data.records;
      // DEBUG: 输出 permission 与 class 计算情况
      console.table(list.value.map(p => ({ id: p.promptId, perm: p.permission, tags: p.tags })));
      total.value = res.data.total;
      pagination.value.current = res.data.current;
      // 生成标签选项
      const s = new Set();
      res.data.records.forEach(p => {
        if (p.tags && p.tags.length) {
          p.tags.forEach(t => s.add(t));
        }
      });
      tagOptions.value = Array.from(s).map(t => ({ label: t, value: t }));
      if (!s.has(selectedTag.value)) selectedTag.value = '';
    } else {
      message.error(res.msg || '获取列表失败');
    }
  } catch (error) {
    console.error('Failed to fetch market prompts:', error);
    message.error('获取列表失败，请检查网络');
  } finally {
    loading.value = false;
  }
};

// 处理页码变化
const handlePageChange = (page, pageSize) => {
  pagination.value.current = page;
  fetchData(page, pageSize);
};

// 处理搜索
const handleSearch = () => {
  pagination.value.current = 1;  // 重置为第一页
  fetchData(1, pagination.value.pageSize);
};

// 清空搜索
const clearSearch = () => {
  keyword.value = '';
  handleSearch();
};

// 设置权限筛选
const setPermissionFilter = (value) => {
  permission.value = value;
  pagination.value.current = 1;  // 重置为第一页
  fetchData(1, pagination.value.pageSize);
};

// 处理排序方式变化
const handleSortByChange = (e) => {
  sortBy.value = e.key;
  pagination.value.current = 1;  // 重置为第一页
  fetchData(1, pagination.value.pageSize);
};

const handleTagChange = () => {
  pagination.value.current = 1;
  fetchData(1, pagination.value.pageSize);
};

const handleAcquire = async (prompt) => {
  if (!authStore.isLoggedIn) {
    authStore.showLogin = true;
    return message.info('请先登录再获取提示词');
  }
  try {
    const res = await acquirePrompt(prompt.promptId);
    if (res.code === 200) {
      message.success('已加入我的提示词库');
      prompt.isAcquired = true;
    } else {
      message.error(res.msg || '获取失败');
    }
  } catch (e) {
    // message.error('获取失败，请稍后重试');
  }
};

// 显示描述详情弹窗
const showDescription = (prompt) => {
  selectedPrompt.value = prompt;
  descriptionModalVisible.value = true;
};

// 关闭描述详情弹窗
const closeDescriptionModal = () => {
  descriptionModalVisible.value = false;
  selectedPrompt.value = null;
};

onMounted(() => {
  fetchData();
});
</script> 

<style scoped>
.line-clamp-1 {
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;  
  overflow: hidden;
}

.line-clamp-3 {
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style> 