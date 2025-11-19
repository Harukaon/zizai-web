<template>
  <div class="minimal-container h-full w-full flex items-center justify-center bg-transparent">
    <div class="content-area w-full max-w-sm">
      <!-- 标题区域 -->
      <div class="title-area text-center mb-10">
        <h1 class="artistic-title">嘿！{{ displayText }}<span class="blinking-cursor"></span></h1>
      </div>
      
      <!-- 艺术感提示文本 -->
      <div class="poetic-prompt text-center mb-8">
        <p class="text-gray-400 italic font-light tracking-wide leading-relaxed text-xs">
          <span class="block mb-1">「 {{ randomPoem.first }} 」</span>
          <span class="block opacity-60">{{ randomPoem.second }}</span>
        </p>
      </div>
      
      <!-- 简化的问题选择 -->
      <div class="question-links space-y-5">
        <!-- <div 
          class="option-item py-2 cursor-pointer text-center text-gray-600 hover:text-gray-900 transition-all duration-200"
          @click="fillQuestion('如何让我的小说角色更加立体？')"
        >
          如何让我的小说角色更加立体？
        </div>
        
        <div 
          class="option-item py-2 cursor-pointer text-center text-gray-600 hover:text-gray-900 transition-all duration-200"
          @click="fillQuestion('帮我构思一个奇幻世界的背景设定')"
        >
          帮我构思一个奇幻世界的背景设定
        </div>
        
        <div 
          class="option-item py-2 cursor-pointer text-center text-gray-600 hover:text-gray-900 transition-all duration-200"
          @click="fillQuestion('如何写好小说中的对话部分？')"
        >
          如何写好小说中的对话部分？
        </div> -->
      </div>
      
   
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'

// 定义事件
const emit = defineEmits(['fill-question'])

// 打字机文本状态
const displayText = ref('')
const textStates = [
  '来',
  '来写',
  '来写点',
  '来写点什',
  '来写点什么',
  '来写点什么吧',
  '来写点什么吧', // 重复一次，用于停留
  '来写点什么吧', // 再重复一次，用于停留
  '来写点什',
  '来写点',
  '来写',
  '来',
  ''
]
let isAnimating = true

// 打字机效果函数
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

const typewriterEffect = async () => {
  while (isAnimating) {
    for (let i = 0; i < textStates.length; i++) {
      displayText.value = textStates[i]
      
      if(i === 5){
         await sleep(3000) // 等待2秒
      }else
      if ( i === textStates.length - 1) {
        await sleep(1000) // 等待2秒
      } else {
        await sleep(50) // 正常间隔
      }
    }
  }
}

// 在组件挂载时启动打字机效果
onMounted(() => {
  typewriterEffect()
})

// 诗意语句库
const poeticPhrases = [

{ first: "词语的工匠，思想的乞丐", second: "精通形式，贫困内核" },
{ first: "算法编织的诗篇", second: "像塑料花一样永不凋谢，也永不鲜活" },
  { first: "笔尖藏着千古江山", second: "一念花开，满纸馨香" },
  { first: "妙想如春风拂面", second: "一字一句皆是风景" },
  { first: "文字织成的梦境", second: "思绪编织的星河" },
  { first: "字里行间皆是道", second: "一纸文章写沧桑" },
  { first: "一字一句皆有光", second: "行云流水间，自在成章" },
  { first: "心有万千曲，笔下尽成诗", second: "思接千载，神游万里" },
  { first: "一砚清泉映月明", second: "半纸素笺写春秋" },
  { first: "心中丘壑任挥毫", second: "笔底波澜尽成章" },
  { first: "创作如逆水行舟", second: "不进则退，不思则殆" },
  { first: "心中锦绣未经霜", second: "笔下繁华正绽放" },
  { first: "灵感来时如春雷", second: "未及提笔，已归沉寂" },
  { first: "创作如深夜的吶喊", second: "惊醒世间，亦惊醒自己" },
  { first: "灵感如西子湖畔的雨", second: "轻盈，婉转，却又刻骨铭心" },
  { first: "生命是一袭华美的袍", second: "文字是上面爬行的虱子" }  
]

// 随机选择的语句
const randomPoem = ref(poeticPhrases[0])

// 在组件挂载时随机选择一条语句
onMounted(() => {
  const randomIndex = Math.floor(Math.random() * poeticPhrases.length)
  randomPoem.value = poeticPhrases[randomIndex]
})

// 点击示例问题时触发
const fillQuestion = (question: string) => {
  emit('fill-question', question)
}
</script>

<style scoped>
/* 艺术标题样式 */
.artistic-title {
  font-size: 2rem;
  font-weight: 300;
  letter-spacing: 0.05em;
  color: #666;
  position: relative;
  display: inline-block;
  width: auto;
  max-width: 100%;
  line-height: 1.5;
}

.artistic-title::before {
  content: "";
  position: absolute;
  left: 0;
  top: 0;
  z-index: -1;
}

.artistic-title::after {
  content: "";
  position: absolute;
  left: 0;
  top: 0;
  z-index: -1;
}

/* 闪烁的圆点光标 */
.blinking-cursor {
  display: inline-block;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background-color: #666;
  margin-left: 8px;
  vertical-align: middle;
  position: relative;
  top: -2px;
  animation: blink 1s ease-in-out infinite;
}

@keyframes blink {
  0%, 100% { 
    opacity: 1;
  }
  50% { 
    opacity: 0;
  }
}

/* 艺术文字动画 */
.poetic-prompt span {
  animation: fadeIn 1.5s ease-out forwards;
  opacity: 0;
  color: rgba(128, 128, 128, 0.5);
}

.poetic-prompt span:nth-child(2) {
  animation-delay: 0.5s;
  font-size: 0.7rem;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(5px); }
  to { opacity: 1; transform: translateY(0); }
}

/* 选项悬停效果 */
.option-item {
  position: relative;
}

.option-item::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 50%;
  width: 0;
  height: 1px;
  background-color: #888;
  transition: all 0.3s ease;
}

.option-item:hover::after {
  width: 100px;
  left: calc(50% - 50px);
}
</style> 