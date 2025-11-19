<template>
  <div class="w-full h-full flex flex-col">

    <div class="flex gap-0 bg-white dark:bg-gray-900 h-full" :class="indexStore.isMobile ? 'flex-col' : ''">
      <!-- Left form -->
      <div class="flex-1 flex flex-col min-h-0 h-full">
        <div class="flex-1 space-y-8 overflow-y-auto custom-scrollbar px-8 py-8">
          <!-- Main -->
          <div v-if="indexStore.isMobile || selectedKey === 'main'">
            <div v-if="indexStore.isMobile" class="text-lg font-semibold mb-4">主提示词</div>
            <div class="space-y-8">
              <div>
                <input v-model="form.title" type="text" maxlength="100" class="w-full px-4 py-3 bg-transparent dark:bg-transparent text-gray-900 dark:text-gray-100 outline-none transition-all duration-200 border-0 border-b border-gray-200 dark:border-gray-700 rounded-none focus:ring-0" placeholder="为你的提示词命名" />
              </div>
              <div>
                <textarea ref="descRef" @input="autoResizeDesc" v-model="form.description" maxlength="500" rows="1" class="w-full px-4 py-3 bg-transparent dark:bg-transparent text-gray-900 dark:text-gray-100 outline-none transition-all duration-200 border-0 border-b border-gray-200 dark:border-gray-700 resize-none focus:ring-0" style="overflow:hidden;" placeholder="描述一下你将要创建的提示词"></textarea>
              </div>
            </div>


            <!-- Tags -->
            <div v-if="customTags">
              <label class="block mb-2 text-gray-700 dark:text-gray-200 font-medium pl-2">标签 <span class="text-gray-400 text-xs">(推荐使用AI自动生成)</span></label>
              <div class="pl-2">
                <a-select mode="tags" v-model:value="form.tags" :max-tag-count="5" placeholder="输入后回车添加标签" style="width: 100%;" />
              </div>
              <a class="mt-1 inline-block text-xs text-blue-500 cursor-pointer pl-2" @click="disableCustomTags">恢复 AI 生成</a>
            </div>
            <div v-else class="flex items-center justify-end text-sm text-gray-500">
              <span class="mr-4">已启用 AI 自动生成标签</span>
              <a class="text-blue-600 cursor-pointer" @click="enableCustomTags">手动编辑标签</a>
            </div>

            <div class="mt-10">
              <textarea v-model="mainContent" maxlength="4000" rows="12" class="w-full px-4 py-3 bg-transparent dark:bg-transparent text-gray-900 dark:text-gray-100 rounded-lg outline-none transition-all duration-200 border-0 resize-none focus:ring-0" placeholder="在这里创建你的专属提示词"></textarea>
              <div v-if="mainContent && mainContent.length > 3000" class="text-right text-xs text-amber-600 dark:text-amber-400 mt-2">内容较长，建议拆分为辅助模块以便复用</div>
            </div>
          </div>

          <!-- Mobile divider -->
          <a-divider v-if="indexStore.isMobile && dynamicListVisible.length > 0" class="!my-6" />

          <!-- Dynamic prompts -->
          <template v-for="(dp, index) in dynamicList" :key="dp.id || index">
            <div v-if="(indexStore.isMobile || selectedKey === index) && !dp._deleted" class="relative">
              <button v-if="indexStore.isMobile" class="absolute top-2 right-2 text-red-500 hover:text-red-700 text-sm" @click="removeDynamic(index)">删除</button>
              <div class="space-y-8">
                <div>
                  <input v-model="dp.title" type="text" class="w-full px-4 py-3 bg-transparent dark:bg-transparent text-gray-900 dark:text-gray-100 outline-none transition-all duration-200 border-0 border-b border-gray-200 dark:border-gray-700 rounded-none focus:ring-0" placeholder="为该辅助模块命名" />
                </div>
                <div>
                  <textarea @input="autoResizeDpDesc" v-model="dp.description" maxlength="500" rows="1" class="dp-desc-autosize w-full px-4 py-3 bg-transparent dark:bg-transparent text-gray-900 dark:text-gray-100 outline-none transition-all duration-200 border-0 border-b border-gray-200 dark:border-gray-700 resize-none focus:ring-0" style="overflow:hidden;" placeholder="描述该辅助模块（可选）"></textarea>
                </div>
              </div>
              <!-- 占位：与主模块标签区域等高（根据 customTags 分支匹配），不可见但保留空间 -->
              <div v-if="!indexStore.isMobile">
                <!-- 当主模块为自定义标签编辑状态时，占位同结构高度 -->
                <div v-if="customTags" class="invisible pointer-events-none">
                  <label class="block mb-2 text-gray-700 dark:text-gray-200 font-medium pl-2">标签 <span class="text-gray-400 text-xs">(推荐使用AI自动生成)</span></label>
                  <div class="pl-2 h-8"></div>
                  <a class="mt-1 inline-block text-xs text-blue-500 pl-2">恢复 AI 生成</a>
                </div>
                <!-- 当主模块为自动生成标签提示行时，占位同高度 -->
                <div v-else class="flex items-center justify-end text-sm text-gray-500 invisible">
                  <span class="mr-4">已启用 AI 自动生成标签</span>
                  <a class="text-blue-600">手动编辑标签</a>
                </div>
              </div>
              <div class="mt-10">
                <textarea v-model="dp.content" maxlength="1500" rows="12" class="w-full px-4 py-3 bg-transparent dark:bg-transparent text-gray-900 dark:text-gray-100 rounded-lg outline-none transition-all duration-200 border-0 resize-none focus:ring-0" placeholder="在这里编写该辅助模块内容"></textarea>
              </div>
              <a-divider v-if="indexStore.isMobile && index < dynamicListVisible.length - 1" class="!my-6" />
            </div>
          </template>
        </div>
        
        <!-- Bottom Actions -->
        <div class="px-8 py-6 mt-auto border-t border-transparent">
          <div class="flex items-center justify-between">
            <!-- Switches -->
            <div v-if="isEdit" class="flex items-center gap-6">
              <div class="flex items-center gap-2">
                <label class="text-sm text-gray-600 dark:text-gray-300">是否公开</label>
                <a-switch v-model:checked="form.isPublic" />
              </div>
              <div v-if="form.isPublic" class="flex items-center gap-2">
                <label class="text-sm text-gray-600 dark:text-gray-300">是否匿名</label>
                <a-switch v-model:checked="form.isAnonymous" />
              </div>
            </div>
            <div v-else class="flex items-center gap-6">
              <div class="flex items-center gap-2">
                <label class="text-sm text-gray-600 dark:text-gray-300">是否公开</label>
                <button type="button" @click="form.is_public = !form.is_public" :class="form.is_public ? 'bg-gray-800' : 'bg-gray-200'" class="relative inline-flex h-6 w-11 items-center rounded-full transition-colors">
                  <span :class="form.is_public ? 'translate-x-6' : 'translate-x-1'" class="inline-block h-4 w-4 transform rounded-full bg-white transition-transform" />
                </button>
              </div>
              <div v-if="form.is_public" class="flex items-center gap-2">
                <label class="text-sm text-gray-600 dark:text-gray-300">是否匿名</label>
                <button type="button" @click="form.is_anonymous = !form.is_anonymous" :class="form.is_anonymous ? 'bg-gray-800' : 'bg-gray-200'" class="relative inline-flex h-6 w-11 items-center rounded-full transition-colors">
                  <span :class="form.is_anonymous ? 'translate-x-6' : 'translate-x-1'" class="inline-block h-4 w-4 transform rounded-full bg-white transition-transform" />
                </button>
              </div>
              <div v-if="form.is_public" class="flex items-center gap-2">
                <label class="text-sm text-gray-600 dark:text-gray-300">仅 VIP 可用</label>
                <a-switch v-model:checked="form.vip_only" />
              </div>
            </div>
            
            <!-- Action Buttons -->
            <div class="flex items-center gap-3">
              <button @click="handleCancel" class="px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 transition-colors">
                返回
              </button>
              <button @click="onSubmit" :disabled="loading" class="px-6 py-2 text-sm font-medium text-white bg-gray-800 hover:bg-gray-900 dark:bg-gray-700 dark:hover:bg-gray-600 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                {{ loading ? '保存中...' : (isEdit ? '保存' : '创建') }}
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Right nav (desktop) -->
      <div v-if="!indexStore.isMobile" class="w-64 md:w-72 lg:w-80 flex flex-col h-full">
        <div class="px-4 py-6 border-b border-gray-100 dark:border-gray-700">
          <h3 class="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">文档结构</h3>
        </div>
        <div class="flex-1 overflow-y-auto custom-scrollbar px-3 py-4">
          <div @click="selectedKey = 'main'" class="flex items-center gap-3 px-3 py-2.5 mx-1 mb-1 cursor-pointer transition-all duration-200 rounded-lg" :class="selectedKey === 'main' ? 'bg-gray-100 dark:bg-gray-800' : 'hover:bg-gray-100 dark:hover:bg-gray-800'">
            <Icon icon="tabler:file-text" class="w-4 h-4" :class="selectedKey === 'main' ? 'text-gray-800 dark:text-gray-200' : 'text-gray-600 dark:text-gray-400'" />
            <span class="text-sm font-medium" :class="selectedKey === 'main' ? 'text-gray-800 dark:text-gray-200' : 'text-gray-900 dark:text-gray-100'">主提示词</span>
          </div>
          <div v-if="dynamicListVisible.length > 0" class="px-3 py-3 mt-6 flex items-center justify-between">
            <h4 class="text-xs font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wider">辅助模块</h4>
            <a-tooltip placement="left">
              <template #title>
                我们采用“主提示词 + 辅助模块”的结构：主提示词提供核心框架；在编写时通过 @ 提及按需调用不同的辅助模块，从而拆分冗余提示、提升效率，并让指令更精确。
              </template>
              <span class="text-xs text-gray-400 hover:text-gray-500 cursor-help">什么是辅助模块？</span>
            </a-tooltip>
          </div>
          <div v-for="(dp, index) in dynamicListVisible" :key="dp.id || index" @click="selectedKey = index" class="flex items-center gap-3 px-3 py-2.5 mx-1 mb-1 cursor-pointer transition-all duration-200 rounded-lg group" :class="selectedKey === index ? 'bg-gray-100 dark:bg-gray-800' : 'hover:bg-gray-100 dark:hover:bg-gray-800'">
            <Icon icon="tabler:puzzle-2" class="w-4 h-4" :class="selectedKey === index ? 'text-gray-800 dark:text-gray-200' : 'text-gray-600 dark:text-gray-400'" />
            <span class="text-sm font-medium flex-1 truncate" :class="selectedKey === index ? 'text-gray-800 dark:text-gray-200' : 'text-gray-900 dark:text-gray-100'">{{ dp.title || `模块 ${index + 1}` }}</span>
            <button @click.stop="removeDynamic(index)" class="opacity-0 group-hover:opacity-100 p-1 hover:bg-gray-200 dark:hover:bg-gray-600 rounded transition-all">
              <Icon icon="tabler:x" class="w-3 h-3 text-gray-500 dark:text-gray-400" />
            </button>
          </div>
        </div>
        <div class="px-4 py-6 mt-auto">
          <button @click="addDynamic" :disabled="dynamicList.length >= 20" class="w-full flex items-center justify-center gap-2 px-6 py-2 text-sm font-medium text-white bg-gray-800 hover:bg-gray-900 dark:bg-gray-700 dark:hover:bg-gray-600 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
            <Icon icon="tabler:plus" class="w-4 h-4" />
            添加辅助模块
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, watch, nextTick } from 'vue'
import { Icon } from '@iconify/vue'
import { message } from 'ant-design-vue'
import { useIndexStore } from '@/stores/index'
import { createMyPrompt, getMyPromptDetail, editPrompt } from '@/api/prompt.js'

const indexStore = useIndexStore()

const props = defineProps({
  mode: { type: String, default: 'create' }, // 'create' | 'edit'
  promptId: { type: [Number, String], default: null },
})

const emit = defineEmits(['cancel', 'success'])

const isEdit = computed(() => props.mode === 'edit')

// form state
const form = reactive({
  title: '',
  description: '',
  // create
  is_public: false,
  is_anonymous: false,
  vip_only: false,
  // edit
  isPublic: false,
  isAnonymous: false,
  tags: [],
})

const customTags = ref(false)
const mainContent = ref('')
const dynamicList = reactive([])
const selectedKey = ref('main')
const loading = ref(false)

// 本地草稿（仅创建模式）
const DRAFT_KEY = 'prompt_create_draft_v1'
let draftTimer = null
const buildDraft = () => ({
  title: form.title,
  description: form.description,
  mainPrompt: mainContent.value,
  is_public: form.is_public,
  is_anonymous: form.is_anonymous,
  vip_only: form.vip_only,
  dynamicPrompts: dynamicList.map(p => ({ title: p.title, content: p.content, description: p.description })),
  tags: customTags.value ? form.tags : [],
  customTags: customTags.value,
})
const saveDraftToLocal = () => {
  if (isEdit.value) return
  try { localStorage.setItem(DRAFT_KEY, JSON.stringify(buildDraft())) } catch {}
}
const loadDraftFromLocal = () => {
  if (isEdit.value) return
  try {
    const raw = localStorage.getItem(DRAFT_KEY)
    if (!raw) return
    const d = JSON.parse(raw)
    form.title = d.title || ''
    form.description = d.description || ''
    mainContent.value = d.mainPrompt || ''
    form.is_public = Boolean(d.is_public)
    form.is_anonymous = Boolean(d.is_anonymous)
    form.vip_only = Boolean(d.vip_only)
    dynamicList.splice(0)
    Array.isArray(d.dynamicPrompts) && d.dynamicPrompts.forEach(p => dynamicList.push({ title: p.title || '', content: p.content || '', description: p.description || '' }))
    form.tags = Array.isArray(d.tags) ? d.tags : []
    customTags.value = Boolean(d.customTags) || (form.tags.length > 0)
  } catch {}
}
const clearLocalDraft = () => { try { localStorage.removeItem(DRAFT_KEY) } catch {} }

// 描述自动高度（默认1行，最多5行，超过出现滚动条）
const descRef = ref(null)
const autoResizeWithMax = (el, maxRows = 5) => {
  if (!el) return
  // 先重置高度以获得正确的 scrollHeight
  el.style.height = 'auto'
  const styles = window.getComputedStyle(el)
  const lineHeight = parseFloat(styles.lineHeight) || (parseFloat(styles.fontSize) * 1.5) || 20
  const paddingTop = parseFloat(styles.paddingTop) || 0
  const paddingBottom = parseFloat(styles.paddingBottom) || 0
  const maxHeight = lineHeight * maxRows + paddingTop + paddingBottom
  const newHeight = Math.min(el.scrollHeight, maxHeight)
  el.style.height = newHeight + 'px'
  el.style.overflowY = el.scrollHeight > maxHeight ? 'auto' : 'hidden'
}
const autoResizeDesc = () => autoResizeWithMax(descRef.value)
const autoResizeDpDesc = (e) => autoResizeWithMax(e?.target)

const dynamicListVisible = computed(() => dynamicList.filter(dp => !dp._deleted))

const addDynamic = () => {
  if (dynamicList.length >= 20) return message.warning('最多只能添加20个辅助提示词')
  dynamicList.push({ title: '', content: '', description: '' })
  if (!indexStore.isMobile) selectedKey.value = dynamicList.length - 1
}

const removeDynamic = (index) => {
  const dp = dynamicList[index]
  if (!dp) return
  if (isEdit.value && dp.id) dp._deleted = true
  else dynamicList.splice(index, 1)
  if (selectedKey.value === index) selectedKey.value = 'main'
}

const enableCustomTags = () => { customTags.value = true }
const disableCustomTags = () => { customTags.value = false; form.tags = [] }

const isTiptapContentEmpty = (html) => {
  if (!html || html === '<p></p>') return true
  const d = document.createElement('div')
  d.innerHTML = html
  return d.textContent.trim() === ''
}

const loadEdit = async (id) => {
  if (!id) return
  loading.value = true
  try {
    const res = await getMyPromptDetail({ promptId: id })
    if (res.code !== 200 || !res.data) throw new Error(res.msg || '获取详情失败')
    const data = res.data

    // 覆盖草稿
    let dyn = data.dynamicPrompts || []
    if (data.draftData) {
      try {
        const draft = JSON.parse(data.draftData)
        if (draft.title) data.title = draft.title
        if (draft.description) data.description = draft.description
        if (draft.mainPrompt) data.mainPrompt = draft.mainPrompt
        if (draft.hasOwnProperty('isAnonymous')) data.isAnonymous = draft.isAnonymous
        if (Array.isArray(draft.dynamicPrompts)) dyn = draft.dynamicPrompts
        if (draft.tags && Array.isArray(draft.tags)) data.tags = draft.tags
        if (draft.hasOwnProperty('isPublic')) data.isPublic = draft.isPublic
      } catch {}
    }

    form.title = data.title || ''
    form.description = data.description || ''
    form.isPublic = Boolean(data.isPublic)
    form.isAnonymous = Boolean(data.isAnonymous)
    form.tags = Array.isArray(data.tags) ? data.tags : []
    mainContent.value = data.mainPrompt || ''

    dynamicList.splice(0)
    dyn.forEach(p => dynamicList.push({ ...p }))

    customTags.value = form.tags.length > 0
  } catch (e) {
    message.error(e.message || '获取详情失败')
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  if (isEdit.value && props.promptId) {
    loadEdit(props.promptId)
  } else {
    loadDraftFromLocal()
  }
  nextTick(() => autoResizeDesc())
})

const handleCancel = () => emit('cancel')

const onSubmit = async () => {
  if (loading.value) return
  if (!form.title || isTiptapContentEmpty(mainContent.value)) return message.warning('主提示词的标题和内容不能为空')
  loading.value = true
  try {
    if (!isEdit.value) {
      const filteredDynamic = dynamicList.filter(p => p.title?.trim() && !isTiptapContentEmpty(p.content))
      const payload = {
        title: form.title,
        description: form.description,
        mainPrompt: mainContent.value,
        isPublic: form.is_public,
        isAnonymous: form.is_anonymous,
        vipOnly: form.vip_only,
        dynamicPrompts: filteredDynamic.map(p => ({ title: p.title, content: p.content, description: p.description })),
        tags: customTags.value ? form.tags : [],
      }
      const res = await createMyPrompt(payload)
      if (res.code !== 200) throw new Error(res.msg || '创建失败')
      message.success('创建成功！')
      clearLocalDraft()
      emit('success')
    } else {
      const dynamicPayload = dynamicList.map(dp => ({
        id: dp.id || null,
        title: dp.title,
        content: dp.content,
        description: dp.description,
        deleted: Boolean(dp._deleted),
      }))
      const draft = {
        title: form.title,
        description: form.description,
        mainPrompt: mainContent.value,
        isPublic: form.isPublic,
        isAnonymous: form.isAnonymous,
        dynamicPrompts: dynamicPayload,
        tags: customTags.value ? form.tags : [],
      }
      const payload = { promptId: Number(props.promptId), draftData: JSON.stringify(draft) }
      const res = await editPrompt(payload)
      if (res.code !== 200) throw new Error(res.msg || '保存失败')
      message.success('保存成功！')
      emit('success')
    }
  } catch (e) {
    message.error(e.message || (isEdit.value ? '保存失败' : '创建失败'))
  } finally {
    loading.value = false
  }
}

// 监听描述内容变化，动态调整高度
watch(() => form.description, () => nextTick(() => autoResizeDesc()))

// 当辅助模块可见列表变化或添加/删除时，触发一次批量自适应
watch(
  () => dynamicListVisible.value.map(d => d.description),
  () => {
    nextTick(() => {
      document.querySelectorAll('.dp-desc-autosize').forEach(el => autoResizeWithMax(el))
    })
  }
)

// 自动保存（创建模式）- 500ms 防抖
watch(
  () => ({
    form: { title: form.title, description: form.description, is_public: form.is_public, is_anonymous: form.is_anonymous, vip_only: form.vip_only, tags: form.tags },
    main: mainContent.value,
    customTags: customTags.value,
    dynamic: dynamicList.map(p => ({ title: p.title, content: p.content, description: p.description })),
  }),
  () => {
    if (isEdit.value) return
    if (draftTimer) clearTimeout(draftTimer)
    draftTimer = setTimeout(saveDraftToLocal, 500)
  },
  { deep: true }
)
</script>

<style scoped>
.custom-scrollbar { scrollbar-width: thin; scrollbar-color: rgba(156,163,175,0.5) transparent; }
.custom-scrollbar::-webkit-scrollbar { width: 6px; }
.custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.custom-scrollbar::-webkit-scrollbar-thumb { background-color: rgba(156,163,175,0.4); border-radius: 3px; }
.custom-scrollbar::-webkit-scrollbar-thumb:hover { background-color: rgba(156,163,175,0.6); }
.custom-input { @apply w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 rounded-xl outline-none transition duration-200 border-0; }

</style>
