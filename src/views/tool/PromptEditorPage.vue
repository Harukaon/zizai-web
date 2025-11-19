<template>
  <div class="w-full h-full bg-white dark:bg-gray-900">
    <div class="max-w-5xl mx-auto p-4 md:p-8">
      <div class="flex items-center justify-between mb-6">
        <h1 class="text-2xl font-bold text-gray-900 dark:text-gray-100">
          {{ isEdit ? '编辑提示词' : '创建提示词' }}
        </h1>
        <div class="flex items-center gap-3">
          <a-button @click="goBack">返回</a-button>
          <a-button type="primary" :loading="loading" @click="onSubmit">
            {{ isEdit ? '保存草稿' : '提交创建' }}
          </a-button>
        </div>
      </div>

      <div class="flex" :class="indexStore.isMobile ? 'flex-col' : ''">
        <!-- 左侧结构导航（桌面） -->
        <div v-if="!indexStore.isMobile" class="w-64 shrink-0 bg-gradient-to-br from-gray-900 to-gray-800 text-white p-6 rounded-2xl mr-6 h-[70vh] flex flex-col">
          <div class="shrink-0 mb-6">
            <h3 class="text-xl font-bold">{{ isEdit ? '编辑结构' : '创建结构' }}</h3>
          </div>
          <div class="flex-1 overflow-y-auto custom-scrollbar -mr-4 pr-4">
            <div 
              @click="selectedKey = 'main'" 
              class="flex items-center gap-3 px-3 py-2.5 rounded-md cursor-pointer transition-colors"
              :class="selectedKey === 'main' ? 'bg-white/20' : 'hover:bg-white/10'"
            >
              <Icon icon="tabler:notebook" class="w-5 h-5 text-white/80" />
              <span class="font-medium text-sm">主提示词</span>
            </div>

            <a-divider v-if="dynamicList.length > 0" class="!my-3 border-white/10" />
            <div v-if="dynamicList.length > 0" class="flex items-center gap-2 px-3 mb-2">
              <h4 class="text-xs font-semibold text-gray-400 uppercase tracking-wider">辅助模块</h4>
            </div>

            <div 
              v-for="(dp, index) in dynamicList"
              :key="dp.id || index"
              @click="selectedKey = index"
              class="flex items-center gap-3 px-3 py-2.5 rounded-md cursor-pointer transition-colors group"
              :class="selectedKey === index ? 'bg-white/20' : 'hover:bg-white/10'"
            >
              <Icon icon="tabler:puzzle-2" class="w-5 h-5 text-white/80" />
              <span class="font-medium text-sm flex-1 truncate">{{ dp.title || `辅助 #${index + 1}` }}</span>
              <button @click.stop="removeDynamic(index)" class="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-white transition-all"><Icon icon="tabler:x" /></button>
            </div>
          </div>
          <div class="shrink-0 pt-4 mt-2">
            <button 
              @click="addDynamic" 
              :disabled="dynamicList.length >= 20"
              class="w-full flex items-center justify-center gap-2 text-sm py-2.5 text-gray-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Icon icon="tabler:plus" /> 添加辅助提示词
            </button>
          </div>
        </div>

        <!-- 右侧表单区域 -->
        <div class="w-full md:flex-1 flex flex-col bg-white dark:bg-gray-900" :class="indexStore.isMobile ? 'rounded-2xl' : 'rounded-r-2xl'">
          <div class="flex-1 overflow-y-auto custom-scrollbar p-8 space-y-6">
            <!-- 主提示词 -->
            <div v-show="indexStore.isMobile || selectedKey === 'main'" class="space-y-6">
              <div v-if="indexStore.isMobile" class="text-lg font-semibold mb-4">主提示词</div>
              <div>
                <label class="block mb-2 text-gray-700 dark:text-gray-200 font-medium">标题 <span class="text-red-500">*</span></label>
                <input v-model="form.title" type="text" maxlength="100" class="custom-input" placeholder="例如：赛博朋克世界观构建器" />
              </div>
              <div>
                <label class="block mb-2 text-gray-700 dark:text-gray-200 font-medium">描述</label>
                <mini-tiptap-editor v-model="form.description" :maxlength="500" placeholder="对这个提示词的简短说明" />
              </div>

              <div v-if="isEdit">
                <!-- 编辑模式使用 isPublic/isAnonymous -->
                <div class="flex items-center gap-6 my-2">
                  <div class="flex items-center gap-2">
                    <label class="text-sm text-gray-600 dark:text-gray-300">是否公开</label>
                    <a-switch v-model:checked="form.isPublic" />
                  </div>
                  <div v-if="form.isPublic" class="flex items-center gap-2">
                    <label class="text-sm text-gray-600 dark:text-gray-300">是否匿名</label>
                    <a-switch v-model:checked="form.isAnonymous" />
                  </div>
                </div>
              </div>
              <div v-else>
                <!-- 创建模式使用 is_public/is_anonymous/vip_only -->
                <div class="flex items-center gap-6 my-2">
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
              </div>

              <!-- 标签 -->
              <div v-if="customTags">
                <label class="block mb-2 text-gray-700 dark:text-gray-200 font-medium">标签 <span class="text-gray-400 text-xs">(最多5个，可留空自动生成)</span></label>
                <a-select mode="tags" v-model:value="form.tags" :max-tag-count="5" placeholder="输入后回车添加标签" style="width: 100%;" />
                <a class="mt-1 inline-block text-xs text-blue-500 cursor-pointer" @click="disableCustomTags">恢复 AI 生成</a>
              </div>
              <div v-else class="flex items-center text-sm text-gray-500 dark:text-gray-400 mb-4">
                <span class="flex-1">已启用 AI 自动生成标签</span>
                <a class="text-blue-600 cursor-pointer" @click="enableCustomTags">手动编辑标签</a>
              </div>

              <div>
                <label class="block mb-2 text-gray-700 dark:text-gray-200 font-medium">主提示词内容 <span class="text-red-500">*</span></label>
                <mini-tiptap-editor v-model="mainContent" :maxlength="4000" placeholder="你是一位顶级的赛博朋克小说家..." />
                <div v-if="mainContent && mainContent.length > 3000" class="text-right text-xs text-yellow-600 mt-1">内容较长, 建议拆分为辅助模块以便复用</div>
              </div>
            </div>

            <!-- 移动端分隔 -->
            <a-divider v-if="indexStore.isMobile && dynamicList.length > 0" class="!my-6" />

            <!-- 辅助模块表单 -->
            <template v-for="(dp, index) in dynamicList" :key="dp.id || index">
              <div v-show="indexStore.isMobile || selectedKey === index" class="space-y-6">
                <div class="flex justify-between items-center">
                  <h3 class="text-lg font-semibold">{{ dp.title || `辅助提示词 #${index + 1}` }}</h3>
                  <button v-if="indexStore.isMobile" class="text-red-500 hover:text-red-700 text-sm" @click="removeDynamic(index)">删除</button>
                </div>
                <div>
                  <label class="block mb-2 text-gray-700 dark:text-gray-200 font-medium">标题</label>
                  <input v-model="dp.title" type="text" class="custom-input" placeholder="例如：场景描写" />
                </div>
                <div>
                  <label class="block mb-2 text-gray-700 dark:text-gray-200 font-medium">内容</label>
                  <mini-tiptap-editor v-model="dp.content" :maxlength="1500" placeholder="请基于上述世界观..." />
                </div>
                <div>
                  <label class="block mb-2 text-gray-700 dark:text-gray-200 font-medium">描述</label>
                  <mini-tiptap-editor v-model="dp.description" :maxlength="500" placeholder="对这个辅助提示词的说明" />
                </div>
                <a-divider v-if="indexStore.isMobile && index < dynamicList.length - 1" class="!my-6" />
              </div>
            </template>
          </div>

          <!-- 底部操作栏 -->
          <div class="shrink-0 flex flex-wrap items-center justify-end gap-y-4 p-6 border-t border-gray-200 dark:border-gray-800">
            <div class="flex items-center gap-4">
              <button @click="goBack" class="px-6 py-2 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white rounded-full hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors duration-200">取消</button>
              <button @click="onSubmit" :disabled="loading" class="flex items-center justify-center px-6 py-2 text-white bg-gray-900 rounded-full hover:bg-gray-800 transition-colors duration-200 shadow-lg shadow-gray-900/20 disabled:opacity-50 disabled:cursor-not-allowed">
                <span v-if="loading" class="mr-2 inline-block animate-spin">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="10" stroke-opacity="0.25"></circle>
                    <path d="M12 2a10 10 0 0 1 10 10" stroke-opacity="0.75"></path>
                  </svg>
                </span>
                {{ isEdit ? '保存草稿' : '提交创建' }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, watch, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Icon } from '@iconify/vue'
import { message } from 'ant-design-vue'
import MiniTiptapEditor from './components/MiniTiptapEditor.vue'
import { useIndexStore } from '@/stores/index'
import { createMyPrompt, getMyPromptDetail, editPrompt } from '@/api/prompt.js'

const indexStore = useIndexStore()
const route = useRoute()
const router = useRouter()

// 模式判定
const isEdit = computed(() => Boolean(route.params.id))

// 表单状态：创建与编辑字段命名差异
const form = reactive({
  // 创建模式字段
  title: '',
  description: '',
  is_public: false,
  is_anonymous: false,
  vip_only: false,
  tags: [],
  // 通用
  // 编辑模式字段
  isPublic: false,
  isAnonymous: false,
})

const mainContent = ref('')
const dynamicList = reactive([]) // {id?, title, content, description, _deleted?}
const selectedKey = ref('main')
const customTags = ref(false)
const loading = ref(false)

const goBack = () => router.push({ path: '/prompt-tool' })

const enableCustomTags = () => { customTags.value = true }
const disableCustomTags = () => { customTags.value = false; form.tags = [] }

const addDynamic = () => {
  if (dynamicList.length >= 20) {
    message.warning('最多只能添加20个辅助提示词')
    return
  }
  dynamicList.push({ title: '', content: '', description: '' })
  if (!indexStore.isMobile) selectedKey.value = dynamicList.length - 1
}

const removeDynamic = (index) => {
  const dp = dynamicList[index]
  if (!dp) return
  if (isEdit.value && dp.id) {
    dp._deleted = true
  } else {
    dynamicList.splice(index, 1)
  }
  if (selectedKey.value === index) selectedKey.value = 'main'
}

// 判空：富文本
const isTiptapContentEmpty = (html) => {
  if (!html || html === '<p></p>') return true
  const d = document.createElement('div')
  d.innerHTML = html
  return d.textContent.trim() === ''
}

// 载入编辑数据
const loadEdit = async (id) => {
  if (!id) return
  loading.value = true
  try {
    const res = await getMyPromptDetail({ promptId: id })
    if (res.code !== 200 || !res.data) throw new Error(res.msg || '获取详情失败')
    const data = res.data

    // 草稿覆盖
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
      } catch (e) {
        // ignore
      }
    }

    // 赋值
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
  if (isEdit.value) {
    loadEdit(route.params.id)
  }
})

watch(() => route.params.id, (nid) => {
  if (nid) loadEdit(nid)
})

const onSubmit = async () => {
  if (loading.value) return
  // 基础校验
  if (!form.title || isTiptapContentEmpty(mainContent.value)) {
    message.warning('主提示词的标题和内容不能为空')
    return
  }

  loading.value = true
  try {
    if (!isEdit.value) {
      // 创建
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
      router.push({ path: '/prompt-tool' })
    } else {
      // 编辑：保存草稿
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
      const payload = { promptId: Number(route.params.id), draftData: JSON.stringify(draft) }
      const res = await editPrompt(payload)
      if (res.code !== 200) throw new Error(res.msg || '保存失败')
      message.success('保存成功！')
      router.push({ path: '/prompt-tool' })
    }
  } catch (e) {
    message.error(e.message || (isEdit.value ? '保存失败' : '创建失败'))
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.custom-scrollbar { scrollbar-width: thin; scrollbar-color: rgba(156,163,175,0.5) transparent; }
.custom-scrollbar::-webkit-scrollbar { width: 6px; }
.custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.custom-scrollbar::-webkit-scrollbar-thumb { background-color: rgba(156,163,175,0.4); border-radius: 3px; }
.custom-scrollbar::-webkit-scrollbar-thumb:hover { background-color: rgba(156,163,175,0.6); }
.custom-input { @apply w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 rounded-lg outline-none transition duration-200 focus:ring-2 focus:ring-gray-900/20; }
</style>
