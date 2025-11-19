<!-- 角色弹窗组件 -->
<template>
  <a-modal
    v-model:open="dialogVisible"
    :footer="null"
    :mask-closable="false"
    :keyboard="true"
    @cancel="handleCancel"
    class="character-dialog bg-transparent" 
    :width="indexStore.isMobile ? '95%' : '800px'"
    :bodyStyle="{ padding: 0 }"
    :centered="false"
    :style="{ top: '7vh' }"
    :closable="true" 
  >
    <div class="flex" :class="indexStore.isMobile ? 'h-[70vh]' : 'h-[600px]'">
      <!-- 左侧信息区域 - 仅在非移动端显示 -->
      <!-- 左侧信息区域：仅编辑态展示，创建态（AI模式）隐藏 -->
      <div v-if="!indexStore.isMobile && isEdit" class="w-1/3 bg-gradient-to-br from-gray-900 to-gray-800 text-white p-8 rounded-l-2xl flex flex-col h-full">
        <div class="shrink-0">
          <div class="flex items-center gap-4 mb-6">
            <div class="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center text-2xl font-medium">
              {{ form.name?.charAt(0) || '?' }}
            </div>
            <h3 class="text-2xl font-bold">{{ isEdit ? '编辑角色' : '创建新角色' }}</h3>
          </div>
          <p class="text-gray-400 mb-8">{{ isEdit ? '修改角色信息' : '为你的故事添加生动的角色' }}</p>
        </div>
        <div class="flex-1 overflow-y-auto custom-scrollbar min-h-0">
          <div class="relative h-full">
            <div class="absolute -left-2 top-0 w-1 h-full bg-white/20"></div>
            <div class="space-y-4 pl-6">
              <p class="text-sm text-gray-400">当前属性</p>
              <div 
                v-for="attr in localAttributes" 
                :key="attr.key"
                class="text-sm text-white/80"
              >
                {{ attr.key }}
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 右侧编辑区域 -->
      <div :class="[
        indexStore.isMobile ? 'w-full rounded-lg' : (isEdit ? 'w-2/3 rounded-r-2xl' : 'w-full rounded-2xl'), 
        'flex flex-col bg-white h-full'
      ]">
        <!-- 标题栏 - 仅在移动端显示 -->
        <div v-if="indexStore.isMobile" class="shrink-0 flex items-center justify-between p-4 border-b border-gray-100">
          <h3 class="text-xl font-bold">{{ isEdit ? '编辑角色' : '创建新角色' }}</h3>
        </div>

        <!-- 编辑区域 -->
        <div class="flex-1 overflow-y-auto custom-scrollbar min-h-0 relative">
          <div class="px-8 pt-6 pb-6 space-y-6">
            <!-- 创建模式固定为 AI 生成（隐藏切换） -->
            <div v-if="false"></div>

            <!-- AI 生成模式输入 -->
            <div v-if="!isEdit && aiMode" class="space-y-3">
              <label class="block mb-1 text-gray-700 font-medium">自然语言输入（AI 将自动解析创建） <span class="text-red-500">*</span></label>
              <p class="text-xs text-gray-500">说明：系统会使用 AI 智能解析你的描述，自动生成角色名称与多项属性，无需手动填写。</p>
              <textarea
                v-model="aiInput"
                rows="10"
                class="w-full px-4 py-3 bg-gray-50 rounded-lg outline-none transition-all duration-200 focus:ring-2 focus:ring-gray-900/20 resize-none min-h-56"
                placeholder="例如：一个坚毅果敢、正义感强的女刑警，外表冷峻，内心温柔，擅长推理与格斗。"
                :disabled="loading"
              />
              <p v-if="errors.aiInput" class="mt-1 text-sm text-red-500">{{ errors.aiInput }}</p>
            </div>

            <!-- 角色名称 -->
            <div v-if="!aiMode || isEdit">
              <label class="block mb-2 text-gray-700 font-medium">角色名称 <span class="text-red-500">*</span></label>
              <input
                v-model="form.name"
                type="text"
                class="w-full px-4 py-3 bg-gray-50 rounded-lg outline-none transition-all duration-200 focus:ring-2 focus:ring-gray-900/20"
                :class="{ 'border-l-2 border-red-500': errors.name }"
                placeholder="请输入角色名称"
              />
              <p v-if="errors.name" class="mt-1 text-sm text-red-500">
                {{ errors.name }}
              </p>
            </div>

            <!-- 属性列表 -->
            <div v-if="!aiMode || isEdit" class="space-y-4">
              <!-- 固定在顶部的标题和添加按钮 -->
              <div class="sticky top-0 bg-white py-2 z-10 border-b border-gray-100">
                <div class="flex justify-between items-center">
                  <label class="text-gray-700 font-medium">角色属性</label>
                  <button
                    class="px-4 py-2 text-gray-600 hover:text-gray-900 flex items-center gap-2 rounded-full hover:bg-gray-50 transition-colors duration-200"
                    @click="showAttributeSelect = true"
                  >
                    <span class="text-lg">+</span>
                    添加属性
                  </button>
                </div>
              </div>
              
              <div class="space-y-4 pt-2">
                <div 
                  v-for="(attr, index) in localAttributes" 
                  :key="index"
                  class="relative group bg-gray-50 rounded-xl p-4 hover:bg-gray-100 transition-colors duration-200"
                >
                  <div class="flex justify-between items-center text-gray-600 mb-3">
                    <span class="font-medium">{{ attr.key }}</span>
                    <button
                      class="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-500 transition-all duration-200"
                      @click="removeAttribute(index)"
                    >
                      删除
                    </button>
                  </div>
                  <textarea
                    v-model="attr.value"
                    rows="3"
                    maxlength="200"
                    class="w-full px-4 py-3 bg-white rounded-lg outline-none transition-all duration-200 focus:ring-2 focus:ring-gray-900/20 resize-none"
                    :placeholder="`请输入${attr.key}描述`"
                  />
                  <div class="flex justify-end mt-1">
                    <span class="text-xs text-gray-400">{{ attr.value ? attr.value.length : 0 }}/200</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 底部按钮区域，不使用a-modal自带的footer插槽，保持原有样式 -->
        <div class="shrink-0 flex justify-end gap-4 p-6 border-t border-gray-100">
          <button
            class="px-6 py-2 text-gray-600 hover:text-gray-900 rounded-full hover:bg-gray-50 transition-colors duration-200"
            @click="handleCancel"
          >
            取消
          </button>
          <button
            class="px-6 py-2 text-white bg-gray-900 rounded-full hover:bg-gray-800 transition-colors duration-200 shadow-lg shadow-gray-900/20 disabled:opacity-60 disabled:cursor-not-allowed"
            @click="handleConfirm"
            :disabled="loading"
          >
            <span v-if="loading" class="inline-flex items-center gap-2">
              <svg class="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
              </svg>
              {{ isEdit ? '保存中…' : (aiMode ? 'AI 创建中…' : '保存中…') }}
            </span>
            <span v-else>
              {{ isEdit ? '保存修改' : '确定添加' }}
            </span>
          </button>
          <!-- <AIbutton 
            componentKey="characterGenerator" 
            :component-props="{ characterData: form }" 
            :center-mode="true"
          /> -->
        </div>
      </div>
    </div>
  </a-modal>

  <!-- 选择属性弹窗 -->
  <a-modal
    v-model:open="showAttributeSelect"
    :title="null"
    :width="indexStore.isMobile ? '90%' : '500px'"
    :closable="true" 
    :mask-closable="true"
    :keyboard="true"
    class="attribute-select-dialog"
    :bodyStyle="{ padding: 0 }"
    :footer="null"
    @cancel="showAttributeSelect = false" 
  >
    <!-- 自定义标题栏 -->
    <div class="px-6 py-4 border-b border-gray-100">
      <h3 class="text-xl font-medium text-gray-800">选择属性</h3>
    </div>
  
    <div class="p-6">
      <div class="space-y-6">
        <!-- 预设属性列表 -->
        <div class="grid grid-cols-2 gap-4" :class="{'grid-cols-1': indexStore.isMobile}">
          <button
            v-for="preset in availablePresets"
            :key="preset"
            class="py-3 px-4 text-left text-gray-600 hover:text-gray-900 rounded-lg hover:bg-gray-50 transition-all duration-200 group relative"
            @click="addPresetAttribute(preset)"
          >
            <span class="absolute right-4 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-200">+</span>
            {{ preset }}
          </button>
        </div>

        <!-- 自定义属性 -->
        <div class="pt-6 border-t border-gray-100">
          <div class="flex gap-3" :class="{'flex-col': indexStore.isMobile}">
            <input
              v-model="customAttributeKey"
              type="text"
              class="flex-1 px-4 py-3 bg-gray-50 rounded-lg outline-none transition-all duration-200 focus:ring-2 focus:ring-gray-900/20"
              placeholder="自定义属性名称"
            />
            <button
              class="px-6 py-2 text-white bg-gray-900 rounded-full hover:bg-gray-800 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              @click="addCustomAttribute"
              :disabled="!customAttributeKey"
            >
              添加
            </button>
          </div>
        </div>
      </div>
    </div>
  </a-modal>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { onMounted, onUnmounted } from 'vue'
import { useIndexStore } from '@/stores/index'
import AIbutton from '@/components/AI/AIbutton.vue'

const indexStore = useIndexStore()

// 预设的属性列表
const PRESET_ATTRIBUTES = [
  '性格',
  '外貌',
  '背景',
  '年龄',
  '身份',
  '特长',
  '爱好',
  '职业'
]

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  character: {
    type: Object,
    default: () => ({
      name: '',
      description: '[]'
    })
  },
  attributes: {
    type: Array,
    default: () => []
  },
  isEdit: {
    type: Boolean,
    default: false
  },
  // 加载状态：用于 AI 创建延迟时禁用交互并显示加载
  loading: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits([
  'update:modelValue',
  'remove-attribute',
  'cancel',
  'confirm'
])

// 创建一个计算属性来同步modelValue和dialogVisible
const dialogVisible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

const form = ref({
  name: '',
  description: ''
})

const errors = ref({})
const localAttributes = ref([])
const showAttributeSelect = ref(false)
const customAttributeKey = ref('')
const aiMode = ref(true) // 创建时固定为 AI 生成模式
const aiInput = ref('')   // AI 生成的自然语言输入

// 监听角色数据变化
watch(() => props.character, (newVal) => {
  form.value = { ...newVal }
}, { deep: true, immediate: true })

// 监听属性数据变化
watch(() => props.attributes, (newVal) => {
  // 使用深拷贝来避免直接修改props的引用
  localAttributes.value = JSON.parse(JSON.stringify(newVal))
}, { deep: true, immediate: true })

// 计算可用的预设属性（排除已添加的）
const availablePresets = computed(() => {
  const usedKeys = new Set(localAttributes.value.map(attr => attr.key))
  return PRESET_ATTRIBUTES.filter(key => !usedKeys.has(key))
})

// 添加预设属性
const addPresetAttribute = (key) => {
  localAttributes.value.push({ key, value: '' })
  showAttributeSelect.value = false
}

// 添加自定义属性
const addCustomAttribute = () => {
  if (customAttributeKey.value) {
    localAttributes.value.push({ key: customAttributeKey.value, value: '' })
    customAttributeKey.value = ''
    showAttributeSelect.value = false
  }
}

// 删除属性
const removeAttribute = (index) => {
  localAttributes.value.splice(index, 1)
  // 仍然触发事件，用于向上兼容
  emit('remove-attribute', index)
}

// 验证表单
const validateForm = () => {
  const newErrors = {}
  
  if (!props.isEdit && aiMode.value) {
    if (!aiInput.value || !aiInput.value.trim()) {
      newErrors.aiInput = '请输入用于生成角色的自然语言描述'
    }
  } else {
    if (!form.value.name) {
      newErrors.name = '请输入角色名称'
    }
  }
  
  errors.value = newErrors
  return Object.keys(newErrors).length === 0
}

// 处理取消
const handleCancel = () => {
  emit('update:modelValue', false)
  emit('cancel')
  // 重置本地状态
  showAttributeSelect.value = false
  customAttributeKey.value = ''
}

// 处理确认
const handleConfirm = () => {
  if (validateForm()) {
    if (!props.isEdit && aiMode.value) {
      // AI 生成模式：仅回传 aiInput，由父组件调用 createByInput
      emit('confirm', {
        aiInput: aiInput.value.trim()
      })
    } else {
      // 手动编辑 / 编辑模式：保持原逻辑
      const filteredAttributes = localAttributes.value.filter(attr => attr.value && attr.value.trim() !== '')
      emit('confirm', {
        ...form.value,
        description: JSON.stringify(filteredAttributes)
      })
    }
  }
}
</script>

<style>
/* 自定义滚动条样式 */
.custom-scrollbar {
  scrollbar-width: thin;
  scrollbar-color: rgba(156, 163, 175, 0.5) transparent;
  scrollbar-gutter: stable;
}

.custom-scrollbar::-webkit-scrollbar {
  width: 6px;
}

.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}

.custom-scrollbar::-webkit-scrollbar-thumb {
  background-color: rgba(156, 163, 175, 0.5);
  border-radius: 3px;
}

.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background-color: rgba(156, 163, 175, 0.7);
} 

/* 最小必要的样式调整 */
.character-dialog .ant-modal-content,
.character-dialog .ant-modal-body,
.attribute-select-dialog .ant-modal-body {
  padding: 0 !important;
  background-color: transparent !important;
}
</style> 