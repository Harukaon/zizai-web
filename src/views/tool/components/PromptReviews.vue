<template>
  <div class="space-y-4">
    <div v-if="loading" class="text-center py-10">
      <p class="text-gray-500 dark:text-gray-400">正在加载审核记录...</p>
    </div>
    <div v-else-if="!reviews || reviews.length === 0" class="text-center py-10 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg">
      <p class="text-gray-500 dark:text-gray-400">暂无审核记录</p>
    </div>
    <div v-else>
      <div class="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
        <ul class="divide-y divide-gray-200 dark:divide-gray-700">
          <li v-for="review in reviews" :key="review.reviewId" class="p-4 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
            <div class="flex items-start justify-between">
              <div class="flex-1">
                <p class="text-sm font-semibold text-gray-800 dark:text-gray-200">
                  <span class="mr-2 truncate block max-w-[10rem]" :title="review.promptTitle">{{ review.promptTitle }}</span>
                  <span :class="getStatusClass(review.auditResult)">
                    {{ formatResult(review.auditResult) }}
                  </span>
                   <span class="ml-2 text-xs font-normal text-gray-400 dark:text-gray-500">
                    ({{ review.isAi ? 'AI审核' : '人工审核' }})
                  </span>
                </p>
             
              </div>
              <div class="text-right ml-4">
                <p class="text-xs text-gray-500 dark:text-gray-400">{{ formatTime(review.createTime) }}</p>
                <!-- 暂时隐藏快照按钮，因为列表接口不返回快照 -->
                <!-- <button 
                  @click="showSnapshot(review.contentSnapshot)" 
                  class="text-xs text-blue-600 hover:underline dark:text-blue-400 mt-1"
                >
                  查看快照
                </button> -->
              </div>
            </div>
          </li>
        </ul>
      </div>
    </div>
    <!-- Snapshot Modal (can be re-enabled later if needed) -->
  </div>
</template>

<script setup>
import { ref, onMounted, reactive } from 'vue';
import { getMyReviews } from '@/api/prompt'; 
import { format } from 'date-fns';

const reviews = ref([]);
const loading = ref(true);
const pagination = reactive({
  page: 1,
  size: 20,
  total: 0,
});

const fetchReviews = async () => {
  loading.value = true;
  try {
    const response = await getMyReviews({ page: pagination.page, size: 7 });
    if (response.code === 200 && response.data) {
      reviews.value = response.data.records;
      pagination.total = response.data.total;
    }
  } catch (error) {
    console.error("获取审核记录失败:", error);
    reviews.value = []; // 出错时清空
  } finally {
    loading.value = false;
  }
};

const formatResult = (result) => {
  const map = {
    'pending': '待处理',
    'approved': '审核通过',
    'rejected': '已驳回'
  };
  return map[result] || result;
};

const getStatusClass = (result) => {
  const base = 'text-xs font-medium px-2 py-0.5 rounded-full';
  if (result === 'approved') return `${base} bg-green-50 text-green-700 dark:bg-green-800 dark:text-green-300`;
  if (result === 'rejected') return `${base} bg-red-50 text-red-700 dark:bg-red-800 dark:text-red-300`;
  return `${base} bg-yellow-50 text-yellow-700 dark:bg-yellow-800 dark:text-yellow-300`;
};

const formatTime = (time) => {
  if (!time) return '';
  return format(new Date(time), 'yyyy-MM-dd HH:mm');
};

onMounted(fetchReviews);
</script> 