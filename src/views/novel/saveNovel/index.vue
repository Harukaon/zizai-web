<template>
  <div class="min-h-screen bg-white dark:bg-gray-900">
    <div class="max-w-6xl mx-auto px-4 md:px-8 py-6 md:py-10">
      <div class="flex items-center mb-6 md:mb-12">
        <button class="mr-4 p-2 rounded-full hover:bg-white dark:hover:bg-gray-800 transition-colors duration-200" @click="$router.back()">
          <svg class="w-5 h-5 md:w-6 md:h-6 text-gray-400 dark:text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <h2 class="text-xl md:text-3xl font-light text-gray-800 dark:text-gray-200">{{ isEdit ? '编辑小说' : '创建小说' }}</h2>
      </div>

      <!-- 移动端步骤指示器 -->
      <div v-if="!isEdit && indexStore.isMobile" class="mb-6">
        <div class="flex justify-between items-center">
          <div 
            v-for="(step, index) in steps" 
            :key="step.title" 
            class="flex flex-col items-center"
          >
            <div 
              class="w-8 h-8 rounded-full flex items-center justify-center transition-colors duration-300 mb-1"
              :class="currentStep >= index ? 'bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900' : 'bg-gray-200 text-gray-400 dark:bg-gray-700 dark:text-gray-400'"
            >
              {{ index + 1 }}
            </div>
            <span 
              class="text-xs text-center transition-colors duration-300"
              :class="currentStep >= index ? 'text-gray-900 dark:text-gray-100 font-medium' : 'text-gray-400 dark:text-gray-500'"
            >
              {{ step.title }}
            </span>
            <div 
              v-if="index < steps.length - 1" 
              class="hidden md:block absolute h-px bg-gray-200 dark:bg-gray-700 top-4 left-0 right-0"
              :class="{'bg-gray-900 dark:bg-gray-200': currentStep > index}"
            ></div>
          </div>
        </div>
      </div>

      <div class="flex flex-col md:flex-row md:gap-16">
        <!-- 左侧内容区 -->
        <div class="flex-1 bg-white dark:bg-gray-900 rounded-lg ">
          <component :is="isEdit ? EditNovel : CreateNovel" :current-step="currentStep"
            @update:current-step="currentStep = $event" />
        </div>

        <!-- 右侧步骤指示器 (仅在PC创建模式下显示) -->
        <div v-if="!isEdit && !indexStore.isMobile" class="hidden md:block w-48">
          <div class="sticky top-10 flex flex-col items-start space-y-12">
            <div v-for="(step, index) in steps" :key="step.title" class="flex items-center">
              <div class="relative">
                <div class="w-3 h-3 rounded-full transition-colors duration-300"
                  :class="currentStep >= index ? 'bg-gray-900 dark:bg-gray-100' : 'bg-gray-200 dark:bg-gray-700'" />
                <div v-if="index < steps.length - 1"
                  class="absolute top-3 left-1/2 w-px h-12 -translate-x-1/2 transition-colors duration-300"
                  :class="currentStep > index ? 'bg-gray-900 dark:bg-gray-100' : 'bg-gray-200 dark:bg-gray-700'" />
              </div>
              <span class="ml-6 text-sm transition-colors duration-300"
                :class="currentStep >= index ? 'text-gray-900 dark:text-gray-100 font-medium' : 'text-gray-400 dark:text-gray-500'">
                {{ step.title }}
              </span>
            </div>

            <div>
              <!-- <AIButton component-key="novelGenerator" :center-mode="true" /> -->
              <!-- <span class="ml-2 text-xl text-gray-500 dark:text-gray-400">
                AI 一键生成
              </span> -->
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useIndexStore } from '@/stores/index'
import { useNovelStore } from '@/stores/novelStore'
import CreateNovel from './components/CreateNovel.vue'
import EditNovel from './components/EditNovel.vue'
import AIButton from '@/components/AI/AIbutton.vue'

const route = useRoute()
const router = useRouter()
const indexStore = useIndexStore()
const novelStore = useNovelStore()
const isEdit = computed(() => !!route.params.novelId)

const steps = [
  { title: '基本信息' },
  { title: '大纲内容' }
]

const currentStep = ref(0)
</script>
