<template>
  <a-modal
    :open="visible"
    title=""
    :mask-closable="false"
    :closable="false"
    :footer="null"
    :width="900"
    class="guide-modal"
  >
    <div class="guide-content">
      <!-- 第一步：欢迎界面（对角线设计） -->
      <div v-if="currentStep === 0" class="welcome-step min-h-[500px] relative rounded-lg overflow-hidden">
        <!-- 左上角标题区 -->
        <div class="welcome-header absolute top-10 left-10">
          <h2 ref="mainTitle" class="text-3xl md:text-5xl font-bold mb-3 md:mb-4 text-gray-800 dark:text-gray-100 opacity-0">欢迎使用字在AI</h2>
          <p ref="subTitle" class="text-lg md:text-2xl text-gray-600 dark:text-gray-300 opacity-0">我们的愿景是用AI打造爆款小说</p>
        </div>
        
        <!-- 右下角消息区 -->
        <div class="welcome-message absolute bottom-16 md:bottom-20 right-6 md:right-10 text-right max-w-md">
          <p ref="messageRef" class="text-base md:text-2xl text-gray-600 dark:text-gray-400 opacity-0">
            完善您的信息，我们将赠送<span class="text-blue-600 dark:text-blue-400 font-bold">体验额度</span>，帮助您更好地使用我们的平台。
          </p>
        </div>
        
        <!-- 步骤按钮 - 放入背景内部 -->
        <div class="absolute bottom-4 md:bottom-8 right-4 md:right-8">
          <a-button 
            type="primary" 
            @click="nextStep" 
            size="large"
            class="next-btn"
          >
            下一步
          </a-button>
        </div>
        
        <!-- 对角线装饰 -->
        <div class="diagonal-line"></div>
      </div>

      <!-- 第二步：调查问卷 -->
      <div v-else-if="currentStep === 1" class="survey-step min-h-[500px] flex flex-col">
        <h2 class="text-xl md:text-2xl font-bold mb-6 md:mb-8">帮助我们了解您</h2>
        
        <div class="survey-form flex-1">
          <div class="form-item mb-6 md:mb-8">
            <p class="mb-3 md:mb-4 text-base md:text-lg font-medium">你是如何接触我们的？</p>
            <a-radio-group v-model:value="surveyData.来源" class="survey-options">
              <a-radio value="搜索">搜索</a-radio>
              <a-radio value="B站">B站</a-radio>
              <a-radio value="抖音">抖音</a-radio>
              <a-radio value="知乎">知乎</a-radio>
              <a-radio value="朋友推荐">朋友推荐</a-radio>
              <a-radio value="其他">其他</a-radio>
            </a-radio-group>
          </div>
          
          <div class="form-item mb-6 md:mb-8">
            <p class="mb-3 md:mb-4 text-base md:text-lg font-medium">你喜欢的小说题材是？</p>
            <a-checkbox-group v-model:value="surveyData.喜好题材" class="survey-options">
              <a-checkbox value="玄幻奇幻">玄幻奇幻</a-checkbox>
              <a-checkbox value="言情">言情</a-checkbox>
              <a-checkbox value="都市">都市</a-checkbox>
              <a-checkbox value="悬疑推理">悬疑推理</a-checkbox>
              <a-checkbox value="其他">其他</a-checkbox>
            </a-checkbox-group>
          </div>
          
          <div class="form-item mb-6 md:mb-8">
            <p class="mb-3 md:mb-4 text-base md:text-lg font-medium">如果你使用AI写作，是想快速写出作品，还是想仔细打磨爆款？</p>
            <a-radio-group v-model:value="surveyData.创作目标" class="survey-options">
              <a-radio value="快速写出作品">快速写出作品</a-radio>
              <a-radio value="仔细打磨爆款">仔细打磨爆款</a-radio>
              <a-radio value="两者兼具">两者兼具</a-radio>
            </a-radio-group>
          </div>
          
          <div class="form-item mb-6 md:mb-8">
            <p class="mb-3 md:mb-4 text-base md:text-lg font-medium">您平时使用的是？</p>
            <a-radio-group v-model:value="surveyData.使用设备" class="survey-options">
              <a-radio value="手机写作">手机写作</a-radio>
              <a-radio value="电脑写作">电脑写作</a-radio>
              <a-radio value="两者都用">两者都用</a-radio>
            </a-radio-group>
          </div>
        </div>
        
        <!-- 步骤按钮 -->
        <div class="guide-footer">
          <div class="button-group">
            <a-button 
              v-if="currentStep > 0" 
              @click="prevStep"
              size="large"
            >
              上一步
            </a-button>
            <a-button 
              type="primary" 
              @click="nextStep"
              size="large"
              :disabled="currentStep === 1 && !validateSurvey()"
            >
              下一步
            </a-button>
          </div>
        </div>
      </div>

      <!-- 新增：第三步 - 用户身份选择 -->
      <div v-else-if="currentStep === 2" class="identity-step min-h-[500px] flex flex-col">
        <h2 class="text-xl md:text-3xl font-bold mb-6 md:mb-8 text-center">请选择您的身份</h2>
        
        <div class="identity-cards grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6 mt-4 md:mt-8">
          <!-- 大学生小说爱好者卡片 -->
          <div 
            class="identity-card flex flex-col items-center p-8 rounded-lg cursor-pointer transition-all duration-300"
            :class="{'identity-card-selected': selectedIdentity === '大学生小说爱好者'}"
            @click="selectIdentity('大学生小说爱好者')"
          >
            <div class="icon-wrapper mb-6">
              <read-outlined class="text-5xl text-blue-500" />
            </div>
            <h3 class="text-xl md:text-2xl font-medium mb-3">大学生小说爱好者</h3>
            <p class="text-base text-gray-500 text-center">热爱阅读与创作的学生群体</p>
          </div>
          
          <!-- 全职作家卡片 -->
          <div 
            class="identity-card flex flex-col items-center p-8 rounded-lg cursor-pointer transition-all duration-300"
            :class="{'identity-card-selected': selectedIdentity === '全职作家'}"
            @click="selectIdentity('全职作家')"
          >
            <div class="icon-wrapper mb-6">
              <edit-outlined class="text-5xl text-green-500" />
            </div>
            <h3 class="text-xl md:text-2xl font-medium mb-3">全职作家</h3>
            <p class="text-base text-gray-500 text-center">以写作为职业的专业创作者</p>
          </div>
          
          <!-- 其他卡片 -->
          <div 
            class="identity-card flex flex-col items-center p-8 rounded-lg cursor-pointer transition-all duration-300"
            :class="{'identity-card-selected': selectedIdentity === '其他'}"
            @click="selectIdentity('其他')"
          >
            <div class="icon-wrapper mb-6">
              <user-outlined class="text-5xl text-purple-500" />
            </div>
            <h3 class="text-xl md:text-2xl font-medium mb-3">其他</h3>
            <p class="text-base text-gray-500 text-center">有其他职业但对写作感兴趣</p>
          </div>
        </div>
        
        <!-- 步骤按钮 -->
        <div class="guide-footer mt-auto">
          <div class="button-group">
            <a-button 
              @click="prevStep"
              size="large"
            >
              上一步
            </a-button>
            <a-button 
              type="primary" 
              @click="nextStep"
              size="large"
              :disabled="!selectedIdentity"
            >
              下一步
            </a-button>
          </div>
        </div>
      </div>

      <!-- 第四步：领取奖励 -->
      <div v-else-if="currentStep === 3" class="reward-step min-h-[500px] flex flex-col items-center justify-center relative rounded-lg overflow-hidden">
        <!-- 对角线装饰 -->
        <div class="reward-diagonal-line"></div>
        
        <h2 ref="rewardTitle" class="text-xl md:text-3xl font-bold mb-10 md:mb-12 text-center relative z-10 opacity-0">快来领取你的额度吧！</h2>
        
        <div ref="rewardButton" class="reward-container flex flex-col items-center relative z-10 opacity-0">
          <button class="magic-reward-button" @click="completeGuide">
            <div class="bg"></div>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 342 208"
              height="208"
              width="342"
              class="splash"
            >
              <path
                stroke-linecap="round"
                stroke-width="3"
                d="M54.1054 99.7837C54.1054 99.7837 40.0984 90.7874 26.6893 97.6362C13.2802 104.485 1.5 97.6362 1.5 97.6362"
              ></path>
              <path
                stroke-linecap="round"
                stroke-width="3"
                d="M285.273 99.7841C285.273 99.7841 299.28 90.7879 312.689 97.6367C326.098 104.486 340.105 95.4893 340.105 95.4893"
              ></path>
              <path
                stroke-linecap="round"
                stroke-width="3"
                stroke-opacity="0.3"
                d="M281.133 64.9917C281.133 64.9917 287.96 49.8089 302.934 48.2295C317.908 46.6501 319.712 36.5272 319.712 36.5272"
              ></path>
              <path
                stroke-linecap="round"
                stroke-width="3"
                stroke-opacity="0.3"
                d="M281.133 138.984C281.133 138.984 287.96 154.167 302.934 155.746C317.908 157.326 319.712 167.449 319.712 167.449"
              ></path>
              <path
                stroke-linecap="round"
                stroke-width="3"
                d="M230.578 57.4476C230.578 57.4476 225.785 41.5051 236.061 30.4998C246.337 19.4945 244.686 12.9998 244.686 12.9998"
              ></path>
              <path
                stroke-linecap="round"
                stroke-width="3"
                d="M230.578 150.528C230.578 150.528 225.785 166.471 236.061 177.476C246.337 188.481 244.686 194.976 244.686 194.976"
              ></path>
              <path
                stroke-linecap="round"
                stroke-width="3"
                stroke-opacity="0.3"
                d="M170.392 57.0278C170.392 57.0278 173.89 42.1322 169.571 29.54C165.252 16.9478 168.751 2.05227 168.751 2.05227"
              ></path>
              <path
                stroke-linecap="round"
                stroke-width="3"
                stroke-opacity="0.3"
                d="M170.392 150.948C170.392 150.948 173.89 165.844 169.571 178.436C165.252 191.028 168.751 205.924 168.751 205.924"
              ></path>
              <path
                stroke-linecap="round"
                stroke-width="3"
                d="M112.609 57.4476C112.609 57.4476 117.401 41.5051 107.125 30.4998C96.8492 19.4945 98.5 12.9998 98.5 12.9998"
              ></path>
              <path
                stroke-linecap="round"
                stroke-width="3"
                d="M112.609 150.528C112.609 150.528 117.401 166.471 107.125 177.476C96.8492 188.481 98.5 194.976 98.5 194.976"
              ></path>
              <path
                stroke-linecap="round"
                stroke-width="3"
                stroke-opacity="0.3"
                d="M62.2941 64.9917C62.2941 64.9917 55.4671 49.8089 40.4932 48.2295C25.5194 46.6501 23.7159 36.5272 23.7159 36.5272"
              ></path>
              <path
                stroke-linecap="round"
                stroke-width="3"
                stroke-opacity="0.3"
                d="M62.2941 145.984C62.2941 145.984 55.4671 161.167 40.4932 162.746C25.5194 164.326 23.7159 174.449 23.7159 174.449"
              ></path>
            </svg>

            <div class="wrap">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 221 42"
                height="42"
                width="221"
                class="path"
              >
                <path
                  stroke-linecap="round"
                  stroke-width="3"
                  d="M182.674 2H203C211.837 2 219 9.16344 219 18V24C219 32.8366 211.837 40 203 40H18C9.16345 40 2 32.8366 2 24V18C2 9.16344 9.16344 2 18 2H47.8855"
                ></path>
              </svg>

              <div class="outline"></div>
              <div class="content">
                <span class="char state-1">
                  <span data-label="领" style="--i: 1">领</span>
                  <span data-label="取" style="--i: 2">取</span>
                  <span data-label="奖" style="--i: 3">奖</span>
                  <span data-label="励" style="--i: 4">励</span>
            </span>

                <div class="icon">
                  <div></div>
                </div>

                <span class="char state-2">
                  <span data-label="立" style="--i: 1">立</span>
                  <span data-label="即" style="--i: 2">即</span>
                  <span data-label="领" style="--i: 3">领</span>
                  <span data-label="取" style="--i: 4">取</span>
                </span>
              </div>
            </div>
          </button>
          
          <p class="text-xs text-gray-400 mt-4">仅限新用户</p>
        </div>
        
        <!-- 步骤按钮 -->
        <div ref="rewardPrevButton" class="guide-footer mt-auto relative z-10 opacity-0">
          <div class="button-group">
            <a-button 
              @click="prevStep"
              size="large"
            >
              上一步
            </a-button>
          </div>
        </div>
      </div>
    </div>
  </a-modal>
</template>

<script setup>
import { ref, reactive, onMounted, watch } from 'vue'
import { useAuthStore } from '@/stores/authStore'
import { authAPI } from '@/api/auth'
import { message } from 'ant-design-vue'
import gsap from 'gsap'
import { useRouter } from 'vue-router'
import { ReadOutlined, EditOutlined, UserOutlined } from '@ant-design/icons-vue'

const router = useRouter()
const authStore = useAuthStore()
const visible = ref(false)
const currentStep = ref(0)
const selectedIdentity = ref('')

// 元素引用
const mainTitle = ref(null)
const subTitle = ref(null)
const messageRef = ref(null)
const rewardTitle = ref(null)
const rewardButton = ref(null)
const rewardPrevButton = ref(null)

// 问卷数据 - 使用中文键名
const surveyData = reactive({
  来源: '',
  喜好题材: [],
  创作目标: '',
  使用设备: '',
  用户身份: ''
})

// 监听可见性变化，触发动画
watch(visible, (newVal) => {
  if (newVal && currentStep.value === 0) {
    // 在下一个tick执行动画，确保DOM已更新
    setTimeout(() => {
      animateWelcomeTexts()
    }, 100)
  }
})

// 监听步骤变化，如果返回第一步则重新触发动画
watch(currentStep, (newVal) => {
  if (newVal === 0 && visible.value) {
    // 重置动画
    if (mainTitle.value) gsap.set(mainTitle.value, { opacity: 0, y: -20 })
    if (subTitle.value) gsap.set(subTitle.value, { opacity: 0, y: -20 })
    if (messageRef.value) gsap.set(messageRef.value, { opacity: 0, y: 20 })
    
    // 延迟一点执行动画
    setTimeout(() => {
      animateWelcomeTexts()
    }, 100)
  }
  
  // 第四步动画
  if (newVal === 3 && visible.value) {
    // 重置动画状态
    if (rewardTitle.value) gsap.set(rewardTitle.value, { opacity: 0, y: -30 })
    if (rewardButton.value) gsap.set(rewardButton.value, { opacity: 0, y: 30 })
    if (rewardPrevButton.value) gsap.set(rewardPrevButton.value, { opacity: 0, y: 20 })
    
    // 延迟一点执行动画
    setTimeout(() => {
      animateRewardElements()
    }, 100)
  }
})

// 欢迎文字动画
const animateWelcomeTexts = () => {
  // 主标题动画
  if (mainTitle.value) {
    gsap.to(mainTitle.value, {
      opacity: 1,
      y: 0,
      duration: 0.8,
      ease: 'power2.out'
    })
  }
  
  // 副标题动画（延迟执行）
  if (subTitle.value) {
    gsap.to(subTitle.value, {
      opacity: 1,
      y: 0,
      duration: 0.8,
      delay: 0.3,
      ease: 'power2.out'
    })
  }
  
  // 消息文字动画（更长延迟）
  if (messageRef.value) {
    gsap.to(messageRef.value, {
      opacity: 1,
      y: 0,
      duration: 0.8,
      delay: 0.6,
      ease: 'power2.out'
    })
  }
}

// 第四步奖励元素动画
const animateRewardElements = () => {
  // 标题动画
  if (rewardTitle.value) {
    gsap.to(rewardTitle.value, {
      opacity: 1,
      y: 0,
      duration: 0.8,
      ease: 'power2.out'
    })
  }
  
  // 按钮动画（延迟执行）
  if (rewardButton.value) {
    gsap.to(rewardButton.value, {
      opacity: 1,
      y: 0,
      duration: 0.8,
      delay: 0.3,
      ease: 'back.out(1.7)'
    })
  }
  
  // 上一步按钮动画（更长延迟）
  if (rewardPrevButton.value) {
    gsap.to(rewardPrevButton.value, {
      opacity: 1,
      y: 0,
      duration: 0.6,
      delay: 0.6,
      ease: 'power2.out'
    })
  }
}

// 验证问卷
const validateSurvey = () => {
  return surveyData.来源 && surveyData.喜好题材.length > 0 && surveyData.创作目标 && surveyData.使用设备
}

// 显示引导
const showGuide = () => {
  visible.value = true
}

// 上一步
const prevStep = () => {
  if (currentStep.value > 0) {
    currentStep.value--
  }
}

// 下一步
const nextStep = () => {
  if (currentStep.value < 3) {
    currentStep.value++
  }
}

// 选择用户身份
const selectIdentity = (identity) => {
  selectedIdentity.value = identity
  // 将身份信息添加到问卷数据中
  surveyData.用户身份 = identity
}

// 完成引导
const completeGuide = async () => {
  try {
    const btnEl = document.querySelector('.magic-reward-button');
    if (btnEl) {
      // 添加加载状态样式
      btnEl.classList.add('loading');
      btnEl.style.pointerEvents = 'none';
    }
    
    // 等待1秒让用户看动画效果
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // 调用API更新用户的引导状态，并提交问卷内容
    const result = await authAPI.updateSeenGuide(1, {
      content: JSON.stringify(surveyData)
    });
    
    // 更新本地用户信息
    if (authStore.userInfo) {
      authStore.userInfo.seenGuide = 1;
    }
    
    // 关闭引导
    visible.value = false;
    
    message.success('恭喜！体验额度已发放到您的账户');

    // 添加路由跳转逻辑
    router.push('/ai-inspiration');
  } catch (error) {
    console.error('更新引导状态失败:', error);
    message.error('领取失败，请稍后重试');
  } finally {
    // 移除加载状态
    const btnEl = document.querySelector('.magic-reward-button');
    if (btnEl) {
      btnEl.classList.remove('loading');
      btnEl.style.pointerEvents = 'auto';
    }
  }
}

defineExpose({
  showGuide
})
</script>

<style scoped>
.guide-content {
  padding: 20px 0;
  position: relative;
}

.welcome-step {
  overflow: hidden;
  padding: 16px;
}

/* 对角线装饰 */
.diagonal-line::after {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: linear-gradient(to bottom right, transparent 49.5%, rgba(59, 130, 246, 0.1) 49.5%, rgba(59, 130, 246, 0.1) 50.5%, transparent 50.5%);
  pointer-events: none;
  z-index: 1;
}

/* 第四步奖励页对角线装饰 */
.reward-diagonal-line::after {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: linear-gradient(to bottom right, transparent 49.5%, rgba(139, 92, 246, 0.08) 49.5%, rgba(139, 92, 246, 0.08) 50.5%, transparent 50.5%);
  pointer-events: none;
  z-index: 1;
}

/* 下一步按钮 */
.next-btn {
  min-width: 100px;
}

.survey-form {
  max-width: 600px;
  margin: 0 auto;
}

.survey-options {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  gap: 10px;
}

.survey-options :deep(.ant-radio-wrapper),
.survey-options :deep(.ant-checkbox-wrapper) {
  font-size: 14px;
  margin-right: 10px;
  margin-bottom: 8px;
}

@media (min-width: 768px) {
  .welcome-step {
    padding: 20px;
  }
  
  .survey-options {
    gap: 12px;
  }
  
  .survey-options :deep(.ant-radio-wrapper),
  .survey-options :deep(.ant-checkbox-wrapper) {
    font-size: 16px;
    margin-right: 16px;
    margin-bottom: 12px;
  }
}

.guide-footer {
  display: flex;
  justify-content: flex-end;
  margin-top: 30px;
}

.button-group {
  display: flex;
  gap: 12px;
}

:deep(.ant-modal-body) {
  padding: 24px;
}

@media (min-width: 768px) {
  .guide-footer {
    margin-top: 40px;
  }
  
  .button-group {
    gap: 16px;
  }
  
  :deep(.ant-modal-body) {
    padding: 32px 40px;
  }
}

:deep(.ant-modal-header) {
  padding: 16px 24px;
}

:deep(.ant-modal-title) {
  font-size: 18px;
  font-weight: bold;
}

@media (min-width: 768px) {
  :deep(.ant-modal-header) {
    padding: 20px 40px;
  }
  
  :deep(.ant-modal-title) {
    font-size: 22px;
  }
}

:deep(.ant-btn-lg) {
  height: 40px;
  padding: 0 20px;
  font-size: 14px;
}

@media (min-width: 768px) {
  :deep(.ant-btn-lg) {
    height: 44px;
    padding: 0 24px;
    font-size: 16px;
  }
}

.custom-btn {
  width: 180px;
  height: 180px;
  border-radius: 50%;
  background: radial-gradient(circle at 30% 30%, #4CAF50, #00796B);
  color: white;
  box-shadow: 
    0 10px 25px rgba(0, 121, 107, 0.5),
    0 0 0 10px rgba(0, 121, 107, 0.05),
    inset 0 0 20px rgba(255, 255, 255, 0.3);
  transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
  animation: pulse 3s infinite alternate;
  position: relative;
  overflow: hidden;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
  z-index: 1;
}

.custom-btn::before {
  content: '';
  position: absolute;
  top: -50%;
  left: -50%;
  width: 200%;
  height: 200%;
  background: radial-gradient(circle, rgba(255, 255, 255, 0.3) 0%, rgba(255, 255, 255, 0) 70%);
  opacity: 0;
  z-index: -1;
  transform: scale(0.5);
  transition: all 0.5s ease-out;
}

.custom-btn::after {
  content: '';
  position: absolute;
  top: 10px;
  left: 10px;
  right: 10px;
  bottom: 10px;
  border-radius: 50%;
  border: 2px dashed rgba(255, 255, 255, 0.3);
  animation: spin 30s linear infinite;
}

.custom-btn:hover {
  transform: scale(1.05) translateY(-5px);
  box-shadow: 
    0 20px 30px rgba(0, 121, 107, 0.7),
    0 0 0 15px rgba(0, 121, 107, 0.08),
    inset 0 0 25px rgba(255, 255, 255, 0.4);
}

.custom-btn:hover::before {
  opacity: 1;
  transform: scale(1);
}

.custom-btn:active {
  transform: scale(0.95);
  box-shadow: 0 5px 15px rgba(0, 121, 107, 0.35);
}

@keyframes pulse {
  0%, 100% {
    box-shadow: 
      0 10px 25px rgba(0, 121, 107, 0.5),
      0 0 0 10px rgba(0, 121, 107, 0.05),
      inset 0 0 20px rgba(255, 255, 255, 0.3);
  }
  50% {
    box-shadow: 
      0 15px 30px rgba(0, 121, 107, 0.6),
      0 0 0 15px rgba(0, 121, 107, 0.08),
      inset 0 0 30px rgba(255, 255, 255, 0.4);
  }
}

@keyframes spin {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}

@media (min-width: 768px) {
  .custom-btn {
    width: 220px;
    height: 220px;
  }
}

.custom-btn.loading::after {
  content: '';
  position: absolute;
  top: 10px;
  left: 10px;
  right: 10px;
  bottom: 10px;
  border-radius: 50%;
  border: 3px solid rgba(255, 255, 255, 0.2);
  border-top: 3px solid #fff;
  animation: spin 0.8s linear infinite;
}

.custom-btn.loading {
  background: radial-gradient(circle at 30% 30%, #3a8e3f, #005f56);
  opacity: 0.8;
}

.custom-btn.loading span {
  opacity: 0.7;
}

/* 魔法奖励按钮样式 */
.magic-reward-button {
  --white: #ffe7ff;
  --purple-100: #f4b1fd;
  --purple-200: #d190ff;
  --purple-300: #c389f2;
  --purple-400: #8e26e2;
  --purple-500: #5e2b83;
  --radius: 18px;

  border-radius: var(--radius);
  outline: none;
  cursor: pointer;
  font-size: 18px;
  font-family: Arial, sans-serif;
  background: transparent;
  letter-spacing: -0.5px;
  border: 0;
  position: relative;
  width: 220px;
  height: 80px;
  /* 移除 3D 变换效果 */
}

.magic-reward-button .bg {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  filter: blur(1px);
}

.magic-reward-button .bg::before,
.magic-reward-button .bg::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: calc(var(--radius) * 1.1);
  background: var(--purple-500);
}

.magic-reward-button .bg::before {
  filter: blur(5px);
  transition: all 0.3s ease;
  box-shadow: 0 4px 20px rgba(115, 75, 155, 0.3);
}

.magic-reward-button .wrap {
  border-radius: inherit;
  overflow: hidden;
  height: 100%;
  transform: translate(0, 0);
  padding: 3px;
  background: linear-gradient(
    to bottom,
    var(--purple-100) 0%,
    var(--purple-400) 100%
  );
  position: relative;
  transition: all 0.3s ease;
}

.magic-reward-button .outline {
  position: absolute;
  overflow: hidden;
  inset: 0;
  opacity: 0;
  outline: none;
  border-radius: inherit;
  transition: all 0.4s ease;
}

.magic-reward-button .outline::before {
  content: "";
  position: absolute;
  inset: 2px;
  width: 120px;
  height: 300px;
  margin: auto;
  background: linear-gradient(
    to right,
    transparent 0%,
    white 50%,
    transparent 100%
  );
  animation: spin 3s linear infinite;
  animation-play-state: paused;
}

.magic-reward-button .content {
  pointer-events: none;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1;
  position: relative;
  height: 100%;
  gap: 16px;
  border-radius: calc(var(--radius) * 0.85);
  font-weight: 600;
  transition: all 0.3s ease;
  background: linear-gradient(
    to bottom,
    var(--purple-300) 0%,
    var(--purple-400) 100%
  );
  box-shadow: inset 0 2px 4px rgba(255, 255, 255, 0.2);
}

.magic-reward-button .content::before {
  content: "";
  inset: 0;
  position: absolute;
  z-index: 10;
  width: 80%;
  top: 45%;
  bottom: 35%;
  opacity: 0.7;
  margin: auto;
  background: linear-gradient(to bottom, transparent, var(--purple-400));
  filter: brightness(1.3) blur(5px);
}

.magic-reward-button .char {
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  justify-content: center;
}

.magic-reward-button .char span {
  display: block;
  color: transparent;
  position: relative;
}

.magic-reward-button .char.state-1 span {
  animation: charAppear 1.2s ease backwards calc(var(--i) * 0.03s);
}

.magic-reward-button .char.state-1 span::before,
.magic-reward-button .char span::after {
  content: attr(data-label);
  position: absolute;
  color: var(--white);
  text-shadow: -1px 1px 2px var(--purple-500);
  left: 0;
}

.magic-reward-button .char span::before {
  opacity: 0;
  transform: translateY(-100%);
}

.magic-reward-button .char.state-2 {
  position: absolute;
  left: 68px;
}

.magic-reward-button .char.state-2 span::after {
  opacity: 1;
}

.magic-reward-button .icon {
  animation: resetArrow 0.8s cubic-bezier(0.7, -0.5, 0.3, 1.2) forwards;
  z-index: 10;
}

.magic-reward-button .icon div,
.magic-reward-button .icon div::before,
.magic-reward-button .icon div::after {
  height: 3px;
  border-radius: 1px;
  background-color: var(--white);
}

.magic-reward-button .icon div::before,
.magic-reward-button .icon div::after {
  content: "";
  position: absolute;
  right: 0;
  transform-origin: center right;
  width: 14px;
  border-radius: 15px;
  transition: all 0.3s ease;
}

.magic-reward-button .icon div {
  position: relative;
  width: 24px;
  box-shadow: -2px 2px 5px var(--purple-400);
  transform: scale(0.9);
  background: linear-gradient(to bottom, var(--white), var(--purple-100));
  animation: swingArrow 1s ease-in-out infinite;
  animation-play-state: paused;
}

.magic-reward-button .icon div::before {
  transform: rotate(44deg);
  top: 1px;
  box-shadow: 1px -2px 3px -1px var(--purple-400);
  animation: rotateArrowLine 1s linear infinite;
  animation-play-state: paused;
}

.magic-reward-button .icon div::after {
  bottom: 1px;
  transform: rotate(316deg);
  box-shadow: -2px 2px 3px 0 var(--purple-400);
  background: linear-gradient(200deg, var(--white), var(--purple-100));
  animation: rotateArrowLine2 1s linear infinite;
  animation-play-state: paused;
}

.magic-reward-button .path {
  position: absolute;
  z-index: 12;
  bottom: 0;
  left: 0;
  right: 0;
  stroke-dasharray: 150 480;
  stroke-dashoffset: 150;
  pointer-events: none;
}

.magic-reward-button .splash {
  position: absolute;
  top: 0;
  left: 0;
  pointer-events: none;
  stroke-dasharray: 60 60;
  stroke-dashoffset: 60;
  transform: translate(-17%, -31%);
  stroke: var(--purple-300);
}

/* 按钮状态 */
.magic-reward-button:hover .char.state-1 span::before {
  animation: charAppear 0.7s ease calc(var(--i) * 0.03s);
}

.magic-reward-button:hover .char.state-1 span::after {
  opacity: 1;
  animation: charDisappear 0.7s ease calc(var(--i) * 0.03s);
}

.magic-reward-button:hover .wrap {
  transform: translate(0, -2px);
}

.magic-reward-button:hover .outline {
  opacity: 1;
}

.magic-reward-button:hover .outline::before,
.magic-reward-button:hover .icon div::before,
.magic-reward-button:hover .icon div::after,
.magic-reward-button:hover .icon div {
  animation-play-state: running;
}

.magic-reward-button:active .bg::before {
  filter: blur(5px);
  opacity: 0.7;
  box-shadow: 0 2px 10px rgba(115, 75, 155, 0.4);
}

.magic-reward-button:active .content {
  box-shadow: inset 0 2px 6px rgba(71, 0, 137, 0.3);
}

.magic-reward-button:active .outline {
  opacity: 0;
}

.magic-reward-button:active .wrap {
  transform: translate(0, 0);
}

.magic-reward-button:active .splash {
  animation: splash 0.8s cubic-bezier(0.3, 0, 0, 1) forwards 0.05s;
}

.magic-reward-button:focus .path {
  animation: path 1.6s ease forwards 0.2s;
}

.magic-reward-button:focus .icon {
  animation: arrow 1s cubic-bezier(0.7, -0.5, 0.3, 1.5) forwards;
}

.magic-reward-button .char.state-2 span::after,
.magic-reward-button:focus .char.state-1 span {
  animation: charDisappear 0.5s ease forwards calc(var(--i) * 0.03s);
}

.magic-reward-button:focus .char.state-2 span::after {
  animation: charAppear 1s ease backwards calc(var(--i) * 0.03s);
}

/* 动画关键帧 */
@keyframes charAppear {
  0% {
    transform: translateY(50%);
    opacity: 0;
    filter: blur(20px);
  }
  20% {
    transform: translateY(70%);
    opacity: 1;
  }
  50% {
    transform: translateY(-15%);
    opacity: 1;
    filter: blur(0);
  }
  100% {
    transform: translateY(0);
    opacity: 1;
  }
}

@keyframes charDisappear {
  0% {
    transform: translateY(0);
    opacity: 1;
  }
  100% {
    transform: translateY(-70%);
    opacity: 0;
    filter: blur(3px);
  }
}

@keyframes arrow {
  0% {
    opacity: 1;
  }
  50% {
    transform: translateX(60px);
    opacity: 0;
  }
  51% {
    transform: translateX(-200px);
    opacity: 0;
  }
  100% {
    transform: translateX(-128px);
    opacity: 1;
  }
}

@keyframes swingArrow {
  50% {
    transform: translateX(5px) scale(0.9);
  }
}

@keyframes rotateArrowLine {
  50% {
    transform: rotate(30deg);
  }
  80% {
    transform: rotate(55deg);
  }
}

@keyframes rotateArrowLine2 {
  50% {
    transform: rotate(330deg);
  }
  80% {
    transform: rotate(300deg);
  }
}

@keyframes resetArrow {
  0% {
    transform: translateX(-128px);
  }
  100% {
    transform: translateX(0);
  }
}

@keyframes path {
  from {
    stroke: white;
  }
  to {
    stroke-dashoffset: -480;
    stroke: #f9c6fe;
  }
}

@keyframes splash {
  to {
    stroke-dasharray: 2 60;
    stroke-dashoffset: -60;
  }
}

/* 加载状态 */
.magic-reward-button.loading {
  opacity: 0.7;
  pointer-events: none;
}

.magic-reward-button.loading .content {
  position: relative;
}

.magic-reward-button.loading .content::after {
  content: '';
  position: absolute;
  width: 20px;
  height: 20px;
  top: calc(50% - 10px);
  right: 20px;
  border-radius: 50%;
  border: 2px solid rgba(255, 255, 255, 0.2);
  border-top: 2px solid #fff;
  animation: spin 0.8s linear infinite;
  z-index: 20;
}

/* 响应式调整 */
@media (min-width: 768px) {
  .magic-reward-button {
    width: 260px;
    height: 90px;
    font-size: 20px;
  }
  
  .magic-reward-button .char.state-2 {
    left: 80px;
  }
}

/* 身份卡片样式 */
.identity-cards {
  max-width: 900px;
  margin: 0 auto;
}

.identity-card {
  background-color: #f9f9f9;
  border: 2px solid transparent;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);
  min-height: 280px;
  display: flex;
  justify-content: center;
}

.identity-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 8px 15px rgba(0, 0, 0, 0.1);
}

.identity-card-selected {
  border-color: #1890ff;
  background-color: #f0f7ff;
  border-width: 3px;
}

.icon-wrapper {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 100px;
  height: 100px;
  border-radius: 50%;
  background-color: #f0f0f0;
}

/* 响应式调整 */
@media (max-width: 768px) {
  .identity-cards {
    gap: 20px;
    max-width: 100%; /* 移动端利用更多水平空间 */
  }
  
  .identity-card {
    min-height: 180px; /* 移动端降低高度 */
    padding: 16px !important;
    width: 95%; /* 移动端几乎占满宽度 */
    margin: 0 auto;
  }
  
  .icon-wrapper {
    width: 70px;
    height: 70px;
    margin-bottom: 12px !important;
  }
  
  .identity-card h3 {
    margin-bottom: 8px !important;
  }
}

/* 桌面端优化 */
@media (min-width: 769px) {
  .identity-card {
    min-height: 300px; /* PC端增加高度 */
    max-width: 280px; /* PC端控制宽度 */
    margin: 0 auto;
    width: 100%;
  }
}
</style> 