<template>
  <div :class="['chat-message-item flex', message.sender === 'user' ? 'justify-end' : 'justify-start']">
    <div 
      v-if="message.sender === 'user'" 
      :class="[
        'max-w-[85%] sm:max-w-[75%] p-3 rounded-xl text-sm sm:text-[15px] leading-relaxed select-text',
        'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200 shadow-sm'
      ]"
      style="word-break: break-word; overflow-wrap: break-word;"
    >
      <p class="whitespace-pre-wrap">{{ message.text }}</p>
    </div>
    <!-- AI消息外层容器保持w-full，这样滚动条会显示在最右侧 -->
    <div 
      v-else 
      class="w-full select-text"
    >
      <!-- AI消息内容限制最大宽度 -->
      <div class="text-sm sm:text-[15px] leading-relaxed text-gray-700 dark:text-gray-300"
           style="word-break: break-word; overflow-wrap: break-word;">
        <!-- AI 消息 -->
        <div v-if="message.isLoading" class="flex items-center dark:text-gray-300"">
          <span class="mr-2">{{ message.text }}</span>
        
        </div>
        <div v-else-if="message.isError" class="whitespace-pre-wrap text-red-500 dark:text-red-400">
          <p>{{ message.text }}</p>
        </div>
        <div v-else class="relative group">
          <MarkdownRenderer 
            :content="message.text"
            :is-streaming="message.isStreaming"
            @novel-selected="handleNovelSelected" 
            @outline-selected="handleOutlineSelected"
            @character-selected="handleCharacterSelected"
            @outline-content="handleOutlineContent"
            @character-content="handleCharacterContent"
          />
          <!-- 复制按钮 - 移到左下角且只在悬浮时显示 -->
          <div class="mt-2 flex justify-start">
            <button 
              @click="copyToClipboard"
              class="text-xs px-2 py-1 flex items-center text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700/70 rounded opacity-0 group-hover:opacity-100 transition-opacity duration-200"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
              {{ copied ? '已复制' : '复制' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import MarkdownRenderer from './MarkdownRenderer.vue';
import { ref } from 'vue';

const props = defineProps({
  message: {
    type: Object,
    required: true,
    default: () => ({ 
      id: '', 
      text: '', 
      sender: 'user', 
      isLoading: false, 
      isError: false,
      isStreaming: false // 新增：标记是否为流式输出中的消息
    })
  }
});

const emit = defineEmits([
  'novel-selected', 
  'outline-selected', 
  'character-selected',
  'outline-content',
  'character-content'
]);

const copied = ref(false);

// 处理Markdown渲染器中的小说选择事件并向上传递
const handleNovelSelected = (novelInfo) => {
  emit('novel-selected', novelInfo);
};

// 处理Markdown渲染器中的大纲选择事件并向上传递
const handleOutlineSelected = (outlineInfo) => {
  emit('outline-selected', outlineInfo);
};

// 处理Markdown渲染器中的角色选择事件并向上传递
const handleCharacterSelected = (characterInfo) => {
  emit('character-selected', characterInfo);
};

// 处理Markdown渲染器中的大纲内容事件并向上传递
const handleOutlineContent = (content) => {
  emit('outline-content', content);
};

// 处理Markdown渲染器中的角色内容事件并向上传递
const handleCharacterContent = (characters) => {
  emit('character-content', characters);
};

const copyToClipboard = async () => {
  if (!navigator.clipboard) {
    // 降级处理：创建一个临时input元素
    const textarea = document.createElement('textarea');
    textarea.value = props.message.text;
    textarea.style.position = 'fixed';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    try {
      document.execCommand('copy');
      copied.value = true;
      setTimeout(() => {
        copied.value = false;
      }, 2000);
    } catch (err) {
      console.error('复制失败:', err);
    }
    document.body.removeChild(textarea);
  } else {
    // 使用Clipboard API
    try {
      await navigator.clipboard.writeText(props.message.text);
      copied.value = true;
      setTimeout(() => {
        copied.value = false;
      }, 2000);
    } catch (err) {
      console.error('复制失败:', err);
    }
  }
};
</script>

<style scoped>
.chat-message-item + .chat-message-item {
  margin-top: 1rem; /* 16px, 增加一点消息间距 */
}

/* 移除了特定圆角优化，用户气泡将使用 rounded-xl */
</style> 