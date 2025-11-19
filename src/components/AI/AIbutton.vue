<template>
  <div class="relative inline-block">
    <button 
      class="w-9 h-9 relative flex items-center justify-center"
      @click="toggleBubble"
      ref="buttonRef"
    >
      <!-- 主背景 - 更鲜艳的渐变 -->
      <div class="absolute inset-0 bg-gradient-to-tr from-blue-700 via-indigo-500 to-fuchsia-600 rounded-xl"></div>
      
      <!-- 全息效果层 -->
      <div class="absolute inset-0 rounded-xl overflow-hidden mix-blend-overlay">
        <div class="w-full h-full bg-[linear-gradient(135deg,rgba(255,255,255,0.3)_0%,rgba(255,255,255,0)_50%,rgba(255,255,255,0.3)_100%)]"></div>
      </div>
      
      <!-- 网格纹理 - 更明显 -->
      <div class="absolute inset-0 rounded-xl overflow-hidden">
        <div class="w-full h-full opacity-20 bg-[linear-gradient(90deg,transparent_9px,rgba(255,255,255,0.8)_10px,transparent_11px),linear-gradient(0deg,transparent_9px,rgba(255,255,255,0.8)_10px,transparent_11px)] bg-[size:10px_10px]"></div>
      </div>
      
      <!-- 内部光晕 -->
      <div class="absolute inset-[2px] rounded-[9px] bg-gradient-to-br from-blue-400/40 via-indigo-500/20 to-purple-600/40"></div>
      
      <!-- 边缘发光 -->
      <div class="absolute inset-0 rounded-xl border border-white/30"></div>
      
      <!-- 中心光点 -->
      <div class="absolute inset-0 flex items-center justify-center">
        <div class="w-5 h-5 rounded-full bg-gradient-to-r from-cyan-300 to-blue-300 opacity-30 blur-sm"></div>
      </div>
      
      <!-- 文字 - 更大更醒目 -->
      <div class="relative z-10">
        <span class="text-base font-black tracking-widest text-white" style="text-shadow: 0 0 5px rgba(255,255,255,0.5);">AI</span>
      </div>
    </button>
    
    <AIBubble 
      v-model="visible" 
      :component-key="componentKey" 
      :component-props="componentProps"
      :button-ref="buttonRef"
      :center-mode="centerMode"
    />
  </div>
</template>

<script setup>
import AIBubble from '@/components/AI/AIbubble.vue'
import { ref, defineProps } from 'vue'

const buttonRef = ref(null);

const props = defineProps({
    componentKey: {
        type: String,
        required: true
    },
    componentProps: {
        type: Object,
        default: () => ({})
    },
    centerMode: {
        type: Boolean,
        default: false
    }
})

const visible = ref(false)

const toggleBubble = () => {
  visible.value = !visible.value
}
</script>

<style scoped>
</style>
