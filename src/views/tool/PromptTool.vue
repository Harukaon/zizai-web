<template>
  <div class="w-full h-full bg-white dark:bg-gray-900 flex flex-col">
    <!-- Header Navigation -->
    <div class="border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
      <div class="max-w-6xl mx-auto px-4 md:px-6">
        <div class="flex items-center justify-between py-4">
          <h1 class="text-xl font-bold text-gray-900 dark:text-gray-100">提示词工具</h1>
          <nav class="flex space-x-1">
            <button
              v-for="(item, index) in navigationItems"
              :key="index"
              @click="activeNavIndex = index"
              :class="[
                'flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors',
                activeNavIndex === index
                  ? 'bg-gray-100 text-gray-900 dark:bg-gray-800 dark:text-gray-100'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-100'
              ]"
            >
              <Icon :icon="item.icon" class="w-4 h-4" />
              <span>{{ item.label }}</span>
            </button>
          </nav>
        </div>
      </div>
    </div>

    <!-- Content Area -->
    <div class="flex-1 max-w-6xl w-full mx-auto px-4 md:px-6 flex flex-col min-h-0">
      <!-- Content for each tab -->
      <div class="text-gray-700 h-full dark:text-gray-300">
        <div class="h-full" v-if="activeNavIndex === 0">
          <PromptHall />
        </div>
        <div class="h-full" v-else-if="activeNavIndex === 1">
          <div v-if="!showEditorPane">
            <MyPrompts
              ref="myPromptsRef"
              @create="openCreatePane"
              @edit="openEditPane"
            />
          </div>
        
          <div class="w-full h-full" v-else>
            <PromptEditorPane
              :mode="editorMode"
              :prompt-id="editorPromptId"
              @cancel="closeEditorPane"
              @success="handleEditorSuccess"
            />
          </div>
        </div>
        <div class="h-full" v-else-if="activeNavIndex === 2">
          <PromptReviews />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue';
import { Icon } from '@iconify/vue';
import PromptHall from './components/PromptHall.vue';
import MyPrompts from './components/MyPrompts.vue';
import PromptReviews from './components/PromptReviews.vue';
import PromptEditorPane from './components/PromptEditorPane.vue';

// 导航项
const navigationItems = ref([
  { icon: 'tabler:layout-grid', label: '提示词大厅' },
  { icon: 'tabler:user-circle', label: '我的提示词' },
  { icon: 'tabler:history', label: '审核记录' }
]);

// 当前激活索引
const activeNavIndex = ref(0);

const myPromptsRef = ref(null);

// 在页内显示编辑器面板
const showEditorPane = ref(false);
const editorMode = ref('create'); // 'create' | 'edit'
const editorPromptId = ref(null);

const openCreatePane = () => {
  editorMode.value = 'create';
  editorPromptId.value = null;
  showEditorPane.value = true;
};

const openEditPane = (prompt) => {
  if (!prompt || !prompt.promptId) return;
  editorMode.value = 'edit';
  editorPromptId.value = prompt.promptId;
  showEditorPane.value = true;
};

const closeEditorPane = () => {
  showEditorPane.value = false;
};

const handleEditorSuccess = () => {
  showEditorPane.value = false;
  myPromptsRef.value?.refresh();
};

// 当切换到“我的提示词”页签时，重置编辑器状态，避免误入编辑界面
watch(activeNavIndex, (val) => {
  if (val === 1) {
    showEditorPane.value = false;
    editorMode.value = 'create';
    editorPromptId.value = null;
  }
});
</script>

 