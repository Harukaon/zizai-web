<template>
  <a-modal
    :open="visible"
    title="一键成文"
    :mask-closable="false"
    :footer="null"
    :width="600"
    @cancel="handleClose"
    class="one-click-writing-modal"
  >
    <div class="modal-content">
      <!-- 内容区域 -->
      <div class="space-y-6">
        <!-- 介绍说明弹窗 -->
        <div v-if="step === 0" class="text-center py-4">
          <div class="bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 rounded-lg p-5 mb-6">
            <h3 class="font-medium text-blue-600 dark:text-blue-400 mb-3 text-lg">关于一键成文</h3>
            <p class="text-gray-600 dark:text-gray-300 mb-4">
              一键成文是字在AI提供的快速创作功能，可以快速生成完整的小说内容。
              请注意，使用此功能将<span class="font-medium">无法把控细节与节奏</span>，适合特殊要求的用户使用。
            </p>
            <p class="text-gray-600 dark:text-gray-300">
              我们仍然<span class="font-medium text-blue-600 dark:text-blue-400">推荐使用我们的AI辅助创作工具</span>，
              它可以让您保持对创作的完全控制，同时享受AI带来的便利。
            </p>
          </div>
          
          <a-button 
            type="primary"
            size="large"
            @click="confirmIntro"
          >
            我已了解并继续使用
          </a-button>
        </div>
        
        <!-- 小说选择部分 -->
        <div v-if="step === 1">
          <h3 class="font-medium text-gray-900 dark:text-gray-100 mb-3">请选择要一键生成内容的作品：</h3>
          
          <div v-if="loading" class="flex justify-center items-center py-8">
            <a-spin />
          </div>
          
          <div v-else-if="novels.length === 0" class="py-6 text-center">
            <p class="text-gray-500 dark:text-gray-400">您还没有创建任何作品</p>
            <a-button 
              class="mt-3"
              @click="createNewNovel"
            >
              创建新作品
            </a-button>
          </div>
          
          <div v-else class="space-y-2">
            <div v-for="novel in novels" 
                 :key="novel.id" 
                 @click="selectNovel(novel)"
                 class="p-3 border border-gray-200 dark:border-gray-700 rounded-lg cursor-pointer 
                       hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors
                       flex items-center gap-3">
              <div class="flex-1 min-w-0">
                <h4 class="font-medium text-gray-900 dark:text-gray-100 truncate">{{ novel.title || '无标题' }}</h4>
                <p class="text-sm text-gray-500 dark:text-gray-400 truncate">{{ novel.description || '无描述' }}</p>
              </div>
              <Icon icon="tabler:chevron-right" class="w-5 h-5 text-gray-400" />
            </div>
          </div>
          
          <!-- 底部按钮 -->
          <div class="flex justify-end gap-3 mt-6">
            <a-button @click="handleClose">
              取消
            </a-button>
            <a-button 
              type="primary"
              :disabled="!selectedNovel"
              @click="nextStep"
            >
              下一步
            </a-button>
          </div>
        </div>
        
        <!-- 开发中提示 -->
        <div v-if="step === 2" class="py-8 text-center">
          <Icon icon="tabler:tool" class="w-16 h-16 mx-auto text-gray-400 dark:text-gray-500 mb-4" />
          <h3 class="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">功能开发中</h3>
          <p class="text-gray-600 dark:text-gray-300 mb-4">
            一键成文功能正在努力开发中，敬请期待！
          </p>
          <a-button @click="handleClose">
            我知道了
          </a-button>
        </div>
      </div>
    </div>
  </a-modal>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useNovelStore } from '@/stores/novelStore'
import { Icon } from '@iconify/vue'
import { message } from 'ant-design-vue'

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['update:visible', 'close'])

const router = useRouter()
const novelStore = useNovelStore()

const step = ref(0) // 从介绍页面开始
const loading = ref(false)
const novels = ref([])
const selectedNovel = ref(null)

// 监听visible变化，当弹窗显示时重置状态
watch(() => props.visible, async (newVisible) => {
  if (newVisible) {
    step.value = 0 // 每次打开都显示介绍页面
    selectedNovel.value = null
  }
})

// 确认介绍信息
const confirmIntro = async () => {
  step.value = 1
  await fetchNovels()
}

// 获取小说列表
const fetchNovels = async () => {
  loading.value = true
  try {
    await novelStore.fetchNovels()
    novels.value = novelStore.novels || []
  } catch (error) {
    message.error('获取小说列表失败')
    console.error('Failed to fetch novels:', error)
  } finally {
    loading.value = false
  }
}

// 选择小说
const selectNovel = (novel) => {
  selectedNovel.value = novel
  nextStep()
}

// 创建新小说
const createNewNovel = () => {
  handleClose()
  router.push('/novel/save')
}

// 下一步
const nextStep = () => {
  if (step.value === 1 && selectedNovel.value) {
    step.value = 2
  }
}

// 关闭弹窗
const handleClose = () => {
  emit('update:visible', false)
  emit('close')
}
</script>

<style scoped>
.one-click-writing-modal :deep(.ant-modal-content) {
  background-color: white;
}

.dark .one-click-writing-modal :deep(.ant-modal-content) {
  background-color: #1f2937;
  color: #e5e7eb;
}

.dark .one-click-writing-modal :deep(.ant-modal-title) {
  color: #e5e7eb;
}

.dark .one-click-writing-modal :deep(.ant-btn) {
  background-color: #374151;
  border-color: #4b5563;
  color: #e5e7eb;
}

.dark .one-click-writing-modal :deep(.ant-btn-primary) {
  background-color: #1f2937;
  border-color: #374151;
}
</style> 