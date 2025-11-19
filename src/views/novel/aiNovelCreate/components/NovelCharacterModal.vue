<template>
  <a-modal
    :open="visible"
    title="小说角色库"
    @cancel="$emit('close')"
    :footer="null"
    :maskClosable="true"
    :destroyOnClose="true"
    width="750px"
    class="novel-modal"
  >
    <div class="space-y-5">
      <a-alert
        v-if="!characters || characters.length === 0"
        message="小说角色由AI自动生成"
        description="持续与AI交流，它会根据您的想法自动创建小说角色。AI会分析您的需求，设计符合故事情境的角色。"
        type="info"
        show-icon
        class="bg-gray-50 border-gray-200 dark:bg-gray-700/30 dark:border-gray-600/50"
      />
      
      <div v-if="characters && characters.length > 0">
        <div class="flex justify-between items-center mb-3">
          <h3 class="text-lg font-medium text-gray-800 dark:text-gray-200">角色列表</h3>
          <a-button 
            v-if="!isEditing" 
            type="primary" 
            class="bg-indigo-600 hover:bg-indigo-700 border-indigo-600"
            @click="isEditing = true"
          >
            编辑角色
          </a-button>
          <div v-else class="flex gap-2">
            <a-button @click="cancelEdit">取消</a-button>
            <a-button type="primary" class="bg-green-600 hover:bg-green-700 border-green-600" @click="saveEdit">保存</a-button>
          </div>
        </div>
        
        <!-- 编辑模式 -->
        <div v-if="isEditing" class="space-y-4">
          <div v-for="(character, index) in editableCharacters" :key="index" class="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
            <div class="flex justify-between items-center mb-3">
              <a-input 
                v-model:value="character.name" 
                placeholder="角色名称" 
                class="w-1/2 font-medium"
              />
              <button 
                @click="removeCharacter(index)" 
                class="text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                title="删除角色"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M3 6h18"></path>
                  <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6"></path>
                  <path d="M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2"></path>
                </svg>
              </button>
            </div>
            
            <div class="space-y-2">
              <div v-for="(attr, attrIndex) in character.attributes" :key="attrIndex" class="flex items-center gap-2">
                <a-input v-model:value="attr.key" placeholder="属性" class="w-1/3" />
                <a-input v-model:value="attr.value" placeholder="内容" class="flex-1" />
                <button 
                  @click="removeAttribute(character, attrIndex)" 
                  class="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
                  title="删除属性"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                  </svg>
                </button>
              </div>
              
              <button 
                @click="addAttribute(character)" 
                class="text-sm text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300 mt-2 flex items-center"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="mr-1">
                  <line x1="12" y1="5" x2="12" y2="19"></line>
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                </svg>
                添加属性
              </button>
            </div>
          </div>
          
          <button 
            @click="addCharacter" 
            class="w-full py-2 px-4 border border-dashed border-gray-300 dark:border-gray-600 rounded-lg 
                   text-gray-600 dark:text-gray-300 hover:text-indigo-600 hover:border-indigo-600
                   dark:hover:text-indigo-400 dark:hover:border-indigo-400 flex items-center justify-center"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="mr-1.5">
              <line x1="12" y1="5" x2="12" y2="19"></line>
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
            添加新角色
          </button>
        </div>
        
        <!-- 查看模式 -->
        <div v-else class="character-display grid grid-cols-1 md:grid-cols-2 gap-4">
          <div 
            v-for="(character, index) in characters" 
            :key="index" 
            class="character-card border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:shadow-md transition-shadow"
          >
            <h4 class="text-md font-medium text-gray-800 dark:text-gray-200 border-b border-gray-200 dark:border-gray-700 pb-2 mb-3">
              {{ character.name }}
            </h4>
            <div class="space-y-2">
              <div v-for="(attr, attrIndex) in character.attributes" :key="attrIndex" class="flex">
                <div class="w-1/3 text-sm font-medium text-gray-600 dark:text-gray-400">{{ attr.key }}:</div>
                <div class="flex-1 text-sm text-gray-800 dark:text-gray-200">{{ attr.value }}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <!-- AI辅助按钮 -->
      <div class="mt-4 p-3 border border-dashed border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-800/50">
        <div class="flex items-center justify-between">
          <span class="text-sm text-gray-700 dark:text-gray-400">提示：在对话框中告诉AI您想要的角色类型和特点</span>
          <a-button type="primary" @click="$emit('close')" class="bg-gray-700 hover:bg-gray-800 border-gray-700 hover:border-gray-800 dark:bg-gray-600 dark:hover:bg-gray-700 dark:border-gray-600 dark:hover:border-gray-700">
            返回对话
          </a-button>
        </div>
      </div>
    </div>
  </a-modal>
</template>

<script setup>
import { ref, computed, watch } from 'vue';
import { message } from 'ant-design-vue';

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  },
  characters: {
    type: Array,
    default: () => []
  }
});

const emit = defineEmits(['close', 'update:characters']);

const isEditing = ref(false);
const editableCharacters = ref([]);

// 监听角色数据变化
watch(() => props.characters, (newCharacters) => {
  if (newCharacters && newCharacters.length > 0) {
    // 深拷贝角色数据，避免直接修改props
    editableCharacters.value = JSON.parse(JSON.stringify(newCharacters));
  }
}, { deep: true, immediate: true });

// 取消编辑
const cancelEdit = () => {
  editableCharacters.value = JSON.parse(JSON.stringify(props.characters));
  isEditing.value = false;
};

// 保存编辑
const saveEdit = () => {
  // 验证角色数据
  const isValid = editableCharacters.value.every(character => {
    if (!character.name || !character.name.trim()) {
      message.warning('角色名称不能为空');
      return false;
    }
    
    // 检查属性
    const hasEmptyAttr = character.attributes.some(attr => 
      !attr.key || !attr.key.trim() || !attr.value || !attr.value.trim()
    );
    
    if (hasEmptyAttr) {
      message.warning(`角色 "${character.name}" 的属性不能为空`);
      return false;
    }
    
    return true;
  });
  
  if (!isValid) return;
  
  // 更新角色数据
  emit('update:characters', editableCharacters.value);
  isEditing.value = false;
  message.success('角色信息已保存');
};

// 添加新角色
const addCharacter = () => {
  editableCharacters.value.push({
    name: '新角色',
    attributes: [
      { key: '性别', value: '' },
      { key: '年龄', value: '' },
      { key: '身份', value: '' }
    ]
  });
};

// 移除角色
const removeCharacter = (index) => {
  editableCharacters.value.splice(index, 1);
};

// 添加属性
const addAttribute = (character) => {
  character.attributes.push({ key: '', value: '' });
};

// 移除属性
const removeAttribute = (character, attrIndex) => {
  character.attributes.splice(attrIndex, 1);
};
</script>

<style scoped>
/* 角色展示区样式 */
.character-display {
  max-height: 60vh;
  overflow-y: auto;
  padding: 0.5rem;
}

/* 暗色模式下的样式调整 */
.dark .character-card {
  background-color: #2a2a2a;
}

/* 自定义暗色模式下的一些颜色 */
.dark .bg-gray-750 {
  background-color: #1f2937;
}
.dark .border-gray-650 {
  border-color: #374151;
}

/* 保留一些特定的灰色调定制样式 */
:deep(.ant-alert-info) {
  @apply bg-gray-50 border-gray-200 dark:bg-gray-700/30 dark:border-gray-600/50;
}

/* 滚动条样式 */
.character-display::-webkit-scrollbar {
  width: 6px;
}

.character-display::-webkit-scrollbar-thumb {
  background-color: #CBD5E1; /* gray-400 */
  border-radius: 3px;
}

.character-display::-webkit-scrollbar-thumb:hover {
  background-color: #A0AEC0; /* gray-500 */
}

.dark .character-display::-webkit-scrollbar-thumb {
  background-color: #4B5563; /* dark gray-600 */
}

.dark .character-display::-webkit-scrollbar-thumb:hover {
  background-color: #6B7280; /* dark gray-500 */
}
</style> 