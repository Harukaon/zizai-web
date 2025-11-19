<template>
  <div class="relative">
    <div class="relative">
      <Icon icon="tabler:search" class="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
      <input
        v-model="searchQuery"
        @keydown.enter="handleSearchEnter"
        @input="handleInput"
        type="text"
        placeholder="搜索标签，找不到会自动创建..."
        class="w-full pl-10 pr-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 
               rounded-lg text-gray-800 dark:text-gray-200 placeholder-gray-500 dark:placeholder-gray-400
               focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
               transition-all duration-200"
      />
    </div>
    
    <!-- 搜索建议 -->
    <div v-if="searchQuery && searchSuggestions.length > 0" 
         class="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 
                rounded-lg shadow-lg z-10 max-h-40 overflow-y-auto">
      <button
        v-for="suggestion in searchSuggestions"
        :key="suggestion.id"
        @click="selectSearchSuggestion(suggestion)"
        class="w-full px-4 py-2 text-left hover:bg-gray-50 dark:hover:bg-gray-700 
               text-gray-800 dark:text-gray-200 transition-colors"
      >
        {{ suggestion.name }}
      </button>
    </div>

    <!-- 创建新标签提示 -->
    <div v-if="searchQuery && searchSuggestions.length === 0 && searchQuery.trim().length > 0"
         class="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 
                rounded-lg shadow-lg z-10">
      <button
        @click="createCustomTag"
        class="w-full px-4 py-2 text-left hover:bg-gray-50 dark:hover:bg-gray-700 
               text-gray-800 dark:text-gray-200 transition-colors flex items-center"
      >
        <Icon icon="tabler:plus" class="w-4 h-4 mr-2 text-green-500" />
        创建标签 "{{ searchQuery.trim() }}"
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { Icon } from '@iconify/vue'

const props = defineProps({
  allTags: {
    type: Array,
    default: () => []
  },
  selectedTags: {
    type: Array,
    default: () => []
  }
})

const emit = defineEmits(['search', 'create-tag', 'select-tag'])

const searchQuery = ref('')

// 搜索建议
const searchSuggestions = computed(() => {
  if (!searchQuery.value.trim()) return []
  
  return props.allTags
    .filter(tag => 
      tag.name.toLowerCase().includes(searchQuery.value.toLowerCase()) &&
      !props.selectedTags.some(selected => selected.id === tag.id)
    )
    .slice(0, 5) // 最多显示5个建议
})

const handleInput = () => {
  emit('search', searchQuery.value)
}

const handleSearchEnter = () => {
  if (searchSuggestions.value.length > 0) {
    selectSearchSuggestion(searchSuggestions.value[0])
  } else if (searchQuery.value.trim()) {
    createCustomTag()
  }
}

const selectSearchSuggestion = (suggestion) => {
  emit('select-tag', suggestion)
  searchQuery.value = ''
  // 清空搜索后需要触发搜索事件来恢复标签显示
  emit('search', '')
}

const createCustomTag = () => {
  if (!searchQuery.value.trim()) return
  
  emit('create-tag', searchQuery.value.trim())
  searchQuery.value = ''
  // 清空搜索后需要触发搜索事件来恢复标签显示
  emit('search', '')
}
</script>

<style scoped>
/* 样式继承父组件的全局样式 */
</style>
