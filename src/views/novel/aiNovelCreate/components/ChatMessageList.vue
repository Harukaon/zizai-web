<template>
  <div class="chat-message-list w-full space-y-4 pl-2">
    <ChatMessageItem
      :class="[
        'max-w-2xl mx-auto',
        indexStore.isMobile ? 'px-3' : ''
      ]"
      v-for="message in messages"
      :key="message.id"
      :message="message"
      @novel-selected="handleNovelSelected"
      @outline-selected="handleOutlineSelected"
      @character-selected="handleCharacterSelected"
      @outline-content="handleOutlineContent"
      @character-content="handleCharacterContent"
      @scroll="handleScroll"
    />
    <!-- 底部间隔，确保最后一条消息不会被固定输入框遮挡 -->
    <div v-if="messages.length > 0" class="h-28"></div>
  </div>
</template>

<script setup>
import ChatMessageItem from './ChatMessageItem.vue'; // 待创建
import { useIndexStore } from '@/stores/index';
 
const indexStore = useIndexStore();

defineProps({
  messages: {
    type: Array,
    required: true,
    default: () => []
  }
});

const emit = defineEmits([
  'novel-selected', 
  'outline-selected', 
  'character-selected',
  'outline-content',
  'character-content',
  'scroll'
]);

// 处理小说选择事件并向上传递
const handleNovelSelected = (novelInfo) => {
  emit('novel-selected', novelInfo);
};

// 处理大纲选择事件并向上传递
const handleOutlineSelected = (outlineInfo) => {
  emit('outline-selected', outlineInfo);
};

// 处理角色选择事件并向上传递
const handleCharacterSelected = (characterInfo) => {
  emit('character-selected', characterInfo);
};

// 添加处理大纲内容和角色内容的方法
const handleOutlineContent = (content) => {
  emit('outline-content', content);
};

const handleCharacterContent = (characters) => {
  emit('character-content', characters);
};

// 处理滚动事件
const handleScroll = () => {
  emit('scroll');
};
</script>

<style scoped>
.chat-message-list {
  /* 允许列表内容滚动 */
  overflow-y: auto;
  /* 当列表内容超出时，可以考虑添加一些内边距，避免内容紧贴边缘 */
  /* padding-bottom: 8px; */ /* 给底部留出一点空间 - 已通过底部间隔div代替 */
}

/* 可以为滚动条设置样式，但跨浏览器兼容性可能需要额外处理 */
.chat-message-list::-webkit-scrollbar {
  width: 6px;
}

.chat-message-list::-webkit-scrollbar-thumb {
  background-color: #CBD5E1; /* gray-400 */
  border-radius: 3px;
}

@media (prefers-color-scheme: dark) {
  .chat-message-list::-webkit-scrollbar-thumb {
    background-color: #4B5563; /* dark gray-600 */
  }
  
  .chat-message-list::-webkit-scrollbar-thumb:hover {
    background-color: #6B7280; /* dark gray-500 */
  }
}

.chat-message-list::-webkit-scrollbar-thumb:hover {
  background-color: #A0AEC0; /* gray-500 */
}

.chat-message-list::-webkit-scrollbar-track {
  background-color: transparent;
}
</style> 