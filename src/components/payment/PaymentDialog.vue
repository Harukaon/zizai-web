<template>
  <a-modal
    v-model:open="paymentStore.showPaymentDialog"
    :title="paymentStore.paymentMethod === 'wxpay' ? '微信支付' : '支付宝支付'"
    :width="indexStore.isMobile ? '95%' : '420px'"
    :mask-closable="false"
    wrap-class-name="payment-dialog"
    :centered="true"
    :footer="null"
  >
    <div class="payment-dialog-container py-2"> 
      <!-- 倒计时条 -->
      <div class="countdown-bar px-4" v-if="paymentStore.orderInfo.orderNo && paymentStatus !== 'PAID'">
        <div class="countdown-progress">
          <a-progress 
            :percent="countdownPercentage" 
            :strokeColor="countdownColor"
            :showInfo="false"
            :strokeWidth="4"
          />
        </div>
        <div class="countdown-text text-center text-xs text-gray-500 mt-1">
          <span>订单将在 {{ formatCountdown }} 后失效</span>
        </div>
      </div>

      <!-- 微信支付 -->
      <div v-if="paymentStore.paymentMethod === 'wxpay'" class="wx-payment-container">
        <div v-if="paymentStore.orderInfo.codeUrl" class="qrcode-wrapper flex flex-col items-center py-4">
          <div class="qrcode-box p-3 border-4 border-green-500 rounded-lg">
            <qrcode-vue :value="paymentStore.orderInfo.codeUrl" :size="indexStore.isMobile ? 180 : 200" level="H" />
          </div>
          <div class="flex items-center mt-4 text-green-600">
            <InfoCircleFilled class="mr-1" />
            <p class="text-sm">请使用微信扫描二维码完成支付</p>
          </div>
        </div>
        <div v-else-if="paymentStore.loading" class="flex justify-center py-12">
          <a-skeleton active :paragraph="{ rows: 3 }" /> 
        </div>
        <div v-else class="flex flex-col items-center justify-center py-8">
          <WarningFilled class="text-red-500 text-4xl mb-4" />
          <p class="text-gray-600 mb-4">二维码加载失败</p>
          <a-button type="primary" size="large" @click="retryCreateOrder">重新加载</a-button>
        </div>
      </div>

      <!-- 支付宝支付 -->
      <div v-else class="alipay-container">
        <div v-if="paymentStore.alipayLoaded" class="alipay-info flex flex-col items-center py-4">
          <div class="alipay-logo-box bg-blue-50 rounded-full p-4 mb-4">
            <img src="/zfb.png" class="w-16 h-16 md:w-20 md:h-20" alt="支付宝" />
          </div>
          <div class="alipay-tip mb-6 text-center text-sm text-gray-600">
            <p>即将在新页面打开支付宝付款</p>
            <p>支付完成前请不要关闭此窗口</p>
          </div>
          <a-button type="primary" size="large" class="w-full md:w-60" @click="openAlipay">
            点击跳转到支付宝付款
          </a-button>
        </div>
        <div v-else class="flex justify-center py-12">
          <a-skeleton active :paragraph="{ rows: 3 }" />
        </div>
      </div>

      <!-- 订单信息 -->
      <a-collapse v-if="paymentStore.orderInfo.orderNo" class="order-info-collapse mt-4" :bordered="false" ghost>
        <a-collapse-panel key="1">
          <template #header>
            <div class="flex items-center text-gray-600 text-sm">
              <FileTextOutlined class="mr-1" />
              <span>订单详情</span>
            </div>
          </template>
          <div class="order-info p-3 bg-gray-50 rounded-lg text-sm">
            <div class="flex justify-between items-center mb-2">
              <span class="text-gray-600">订单号</span>
              <div class="flex items-center">
                <span class="font-medium">{{ formatOrderNo(paymentStore.orderInfo.orderNo) }}</span>
                <a-button type="link" size="small" @click="copyOrderNo">
                  <template #icon><CopyOutlined /></template>
                </a-button>
              </div>
            </div>
            <div class="flex justify-between items-center mb-2">
              <span class="text-gray-600">商品</span>
              <span class="font-medium">{{ paymentStore.orderInfo.productName }}</span>
            </div>
            <div class="flex justify-between items-center mb-2">
              <span class="text-gray-600">金额</span>
              <span class="font-bold text-blue-600">¥{{ formatPrice(paymentStore.orderInfo.orderAmount) }}</span>
            </div>
            <div class="flex justify-between items-center">
              <span class="text-gray-600">有效期至</span>
              <span class="font-medium">{{ formatTime(paymentStore.orderInfo.expireTime) }}</span>
            </div>
          </div>
        </a-collapse-panel>
      </a-collapse>

      <!-- 支付状态 -->
      <div class="payment-status mt-4 py-2 px-4"> 
        <div class="payment-status-indicator flex items-center justify-center p-2 rounded-lg" 
             :class="{
               'bg-green-50 text-green-600': paymentStatus === 'PAID',
               'bg-yellow-50 text-yellow-600': paymentStatus === 'UNPAID',
               'bg-red-50 text-red-600': paymentStatus === 'ERROR' || paymentStatus === 'CLOSED' || paymentStatus === 'CANCEL',
             }">
          <span class="anticon mr-2 text-lg">
             <component :is="getStatusIcon()" :spin="paymentStatus === 'UNPAID'" />
          </span>
          <span class="font-medium">{{ getStatusText() }}</span>
        </div>
      </div>

      <!-- 订单信息调试 -->
      <div v-if="isDev" class="debug-info mt-4 p-2 border border-dashed border-gray-300 rounded text-xs text-gray-500">
        <p>支付方式: {{ paymentStore.paymentMethod }}</p>
        <p>订单号: {{ paymentStore.orderInfo.orderNo || '无' }}</p>
        <p>商品: {{ paymentStore.orderInfo.productName || '无' }}</p>
        <p>二维码URL: {{ paymentStore.orderInfo.codeUrl ? 'OK' : 'NULL' }}</p>
      </div>
    </div>
    
    <div class="dialog-footer p-4 border-t border-gray-100">
      <!-- PC端布局 -->
      <div v-if="!indexStore.isMobile" class="flex justify-between items-center">
        <a-button @click="cancelPayment" :disabled="paymentStatus === 'PAID'">取消支付</a-button>
        <div class="flex items-center gap-2">
          <a-button @click="refreshStatus" :loading="checkingStatus">
            <template #icon><SyncOutlined /></template>刷新状态
          </a-button>
          <a-button type="primary" @click="paymentComplete" v-if="paymentStatus === 'PAID'">
            <template #icon><CheckOutlined /></template>完成
          </a-button>
        </div>
      </div>
      
      <!-- 移动端布局 -->
      <div v-else class="flex flex-col gap-2">
        <div class="flex items-center justify-between gap-1">
          <a-button @click="cancelPayment" :disabled="paymentStatus === 'PAID'" size="small">取消支付</a-button>
          <a-button @click="refreshStatus" :loading="checkingStatus" size="small">
             <template #icon><SyncOutlined /></template>刷新
          </a-button>
        </div>
        <a-button v-if="paymentStatus === 'PAID'" type="primary" @click="paymentComplete" class="w-full">
           <template #icon><CheckOutlined /></template>完成支付
        </a-button>
      </div>
    </div>
  </a-modal>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed, watch } from 'vue'
import { usePaymentStore } from '@/stores/paymentStore'
import { useIndexStore } from '@/stores/index'
import QrcodeVue from 'qrcode.vue'
import { message, Modal } from 'ant-design-vue'
import { 
  WarningFilled, 
  InfoCircleFilled, 
  FileTextOutlined, 
  CopyOutlined, 
  CheckCircleFilled, 
  LoadingOutlined, 
  CheckOutlined, 
  SyncOutlined, 
  CloseCircleFilled 
} from '@ant-design/icons-vue'
import { Progress as AProgress, Skeleton as ASkeleton, Collapse as ACollapse, CollapsePanel as ACollapsePanel, Button as AButton } from 'ant-design-vue'
import { createPayOrder, queryOrderStatus, closeOrder } from '@/api/payment'

const paymentStore = usePaymentStore()
const indexStore = useIndexStore()
const paymentStatus = ref('UNPAID')
const checkingStatus = ref(false)
let statusCheckTimer = null
const expireCountdown = ref(0) 
let countdownTimer = null

// 是否为开发环境
const isDev = computed(() => {
  return import.meta.env.MODE === 'development'
})

// 倒计时百分比
const countdownPercentage = computed(() => {
  if (!paymentStore.orderInfo.expireTime) return 100
  
  const createTime = paymentStore.orderInfo.createTime ? new Date(paymentStore.orderInfo.createTime).getTime() : Date.now();
  const expireTime = new Date(paymentStore.orderInfo.expireTime).getTime()
  const totalDuration = Math.max(1, (expireTime - createTime) / 1000);
  const remaining = expireCountdown.value
  
  return Math.max(0, Math.min(100, (remaining / totalDuration) * 100))
})

// 倒计时颜色
const countdownColor = computed(() => {
  const percentage = countdownPercentage.value
  if (percentage > 60) return '#52c41a'
  if (percentage > 30) return '#faad14'
  return '#f5222d'
})

// 格式化倒计时
const formatCountdown = computed(() => {
  const minutes = Math.floor(expireCountdown.value / 60)
  const seconds = expireCountdown.value % 60
  return `${minutes}:${seconds.toString().padStart(2, '0')}`
})

// 初始化倒计时
const initCountdown = () => {
  if (countdownTimer) {
    clearInterval(countdownTimer)
    countdownTimer = null
  }
  if (!paymentStore.orderInfo.expireTime) return
  
  const expireTime = new Date(paymentStore.orderInfo.expireTime).getTime()
  const now = Date.now()
  const remainingSeconds = Math.max(0, Math.floor((expireTime - now) / 1000))
  
  expireCountdown.value = remainingSeconds
  
  countdownTimer = setInterval(() => {
    if (expireCountdown.value <= 0) {
      clearInterval(countdownTimer)
      countdownTimer = null
      paymentStatus.value = 'CLOSED';
      stopStatusCheck();
      return
    }
    expireCountdown.value -= 1
  }, 1000)
}

// 格式化价格
const formatPrice = (price) => {
  if (typeof price === 'number') {
    return (price / 100).toFixed(2)
  }
  return price
}

// 格式化时间
const formatTime = (time) => {
  if (!time) return ''
  const date = new Date(time);
  return `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')} ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
}

// 格式化订单号
const formatOrderNo = (orderNo) => {
  if (!orderNo) return ''
  if (orderNo.length <= 10) return orderNo
  return `${orderNo.substring(0, 6)}...${orderNo.substring(orderNo.length - 4)}`
}

// 复制订单号
const copyOrderNo = () => {
  const orderNo = paymentStore.orderInfo.orderNo
  if (!orderNo) return
  
  navigator.clipboard.writeText(orderNo).then(() => {
    message.success('订单号已复制到剪贴板')
  }).catch(() => {
    message.error('复制失败，请手动复制')
  })
}

// 获取支付状态图标
const getStatusIcon = () => {
  switch (paymentStatus.value) {
    case 'PAID':
      return CheckCircleFilled
    case 'UNPAID':
      return LoadingOutlined
    case 'ERROR':
    case 'CLOSED':
    case 'CANCEL':
      return CloseCircleFilled
    default:
      return WarningFilled
  }
}

// 获取支付状态文本
const getStatusText = () => {
  switch (paymentStatus.value) {
    case 'PAID':
      return '支付成功'
    case 'UNPAID':
      return '等待支付'
    case 'ERROR':
      return '支付异常'
    case 'CLOSED':
      return '订单已关闭'
    case 'CANCEL':
      return '订单已取消'
    default:
      return '未知状态'
  }
}

// 检查订单状态
const checkOrderStatus = async () => {
  if (!paymentStore.orderInfo.orderNo || checkingStatus.value) return

  try {
    checkingStatus.value = true
    const result = await queryOrderStatus(paymentStore.orderInfo.orderNo)
    
    if (result.code === 200 && result.data) {
      const newStatus = result.data.payStatus || 'UNPAID'
      if (newStatus !== paymentStatus.value) {
         paymentStatus.value = newStatus
         console.log('订单状态更新:', paymentStatus.value);
         if (paymentStatus.value === 'PAID') {
           stopStatusCheck()
           stopCountdown()
           message.success({ content: '支付成功，感谢您的购买！', duration: 3 })
         } else if (['CLOSED', 'CANCEL', 'ERROR'].includes(paymentStatus.value)) {
           stopStatusCheck()
           stopCountdown()
         }
      }
    } else {
      console.warn('查询订单状态失败或无数据:', result.msg);
    }
  } catch (error) {
    console.error('检查订单状态异常:', error)
  } finally {
    checkingStatus.value = false
  }
}

// 启动状态检查定时器
const startStatusCheck = () => {
  stopStatusCheck() 
  if (paymentStatus.value === 'PAID' || paymentStatus.value === 'CLOSED' || paymentStatus.value === 'CANCEL') return;

  console.log('开始订单状态轮询')
  checkOrderStatus();
  statusCheckTimer = setInterval(() => {
     if (paymentStatus.value !== 'PAID' && paymentStatus.value !== 'CLOSED' && paymentStatus.value !== 'CANCEL') {
         checkOrderStatus()
     } else {
         stopStatusCheck();
     }
  }, 5000)
}

// 停止状态检查
const stopStatusCheck = () => {
  if (statusCheckTimer) {
    console.log('停止订单状态轮询')
    clearInterval(statusCheckTimer)
    statusCheckTimer = null
  }
}

// 停止倒计时
const stopCountdown = () => {
  if (countdownTimer) {
    clearInterval(countdownTimer)
    countdownTimer = null
  }
}

// 创建订单
const createOrder = async () => {
  console.log('准备创建订单，商品信息:', paymentStore.selectedProduct)
  
  if (!paymentStore.selectedProduct) {
    console.error('未选择商品，无法创建订单')
    message.error('未选择商品，请先选择会员套餐')
    paymentStore.closePaymentDialog()
    return
  }
  
  paymentStatus.value = 'UNPAID';
  paymentStore.loading = true
  paymentStore.alipayLoaded = false;

  try {
    const data = {
      productId: paymentStore.selectedProduct.productId,
      payType: paymentStore.paymentMethod,
      payChannel: paymentStore.paymentMethod === 'wxpay' ? 'NATIVE' : 'PC'
    }
    
    console.log('创建订单请求:', data)
    const result = await createPayOrder(data)
    console.log('创建订单结果:', result)
    
    if (result.code === 200 && result.data) {
      paymentStore.orderInfo = {
        orderNo: result.data.orderNo || '',
        codeUrl: result.data.codeUrl || '',
        payForm: result.data.payForm || '',
        orderAmount: result.data.orderAmount || 0,
        productName: result.data.productName || '',
        expireTime: result.data.expireTime || null,
        createTime: result.data.createTime || null
      }
      
      console.log('订单信息设置完成:', paymentStore.orderInfo)
      paymentStore.alipayLoaded = true
      
      startStatusCheck()
      initCountdown()
    } else {
      message.error(result.msg || '创建订单失败')
      paymentStore.closePaymentDialog()
    }
  } catch (error) {
    console.error('创建订单失败:', error)
    message.error('创建订单失败: ' + (error.message || '未知错误'))
    paymentStore.closePaymentDialog()
  } finally {
    paymentStore.loading = false
  }
}

// 打开支付宝支付页面
const openAlipay = () => {
  if (!paymentStore.orderInfo.payForm) {
     message.error('支付宝支付信息不可用');
     return;
  }
  
  const div = document.createElement('div');
  div.innerHTML = paymentStore.orderInfo.payForm;
  document.body.appendChild(div);
  const form = div.querySelector('form');
  if (form) {
    form.target = '_blank';
    form.submit();
  } else {
     message.error('无法解析支付宝支付表单');
  }
  document.body.removeChild(div);
}

// 手动刷新支付状态
const refreshStatus = () => {
  if (checkingStatus.value) return
  checkOrderStatus()
}

// 取消支付
const cancelPayment = async () => {
  if (paymentStore.orderInfo.orderNo && paymentStatus.value !== 'PAID') {
     Modal.confirm({
        title: '确认取消订单？',
        content: '订单取消后将无法恢复支付。',
        okText: '确认取消',
        cancelText: '继续支付',
        onOk: async () => {
            try {
                checkingStatus.value = true;
                stopStatusCheck();
                stopCountdown();
                await closeOrder(paymentStore.orderInfo.orderNo)
                message.info('订单已取消')
                paymentStatus.value = 'CANCEL';
                paymentStore.resetOrder()
                paymentStore.closePaymentDialog()
            } catch (error) {
                console.error('关闭订单失败', error)
                message.error('取消订单失败，请稍后重试');
                startStatusCheck();
                initCountdown();
            } finally {
                checkingStatus.value = false;
            }
        },
        onCancel: () => {
            console.log('用户选择继续支付');
        }
     });
  } else {
      stopStatusCheck()
      stopCountdown()
      paymentStore.resetOrder()
      paymentStore.closePaymentDialog()
  }
}

// 支付完成
const paymentComplete = () => {
  paymentStore.resetOrder()
  paymentStore.closePaymentDialog()
  message.success({ content: '感谢您的购买，会员权限已激活！', duration: 3 })
}

// 重试创建订单
const retryCreateOrder = () => {
  createOrder()
}

// 监听弹窗显示状态
watch(() => paymentStore.showPaymentDialog, (newVal) => {
  if (newVal === true && paymentStore.selectedProduct) {
    console.log('支付弹窗打开，准备创建订单')
    paymentStatus.value = 'UNPAID';
    setTimeout(() => {
      createOrder()
    }, 100)
  } else if (newVal === false) {
    console.log('支付弹窗关闭，停止轮询和倒计时')
    stopStatusCheck()
    stopCountdown()
  }
}, { immediate: false })

onMounted(() => {
  if (paymentStore.showPaymentDialog && paymentStore.selectedProduct) {
      console.log('支付弹窗在挂载时已打开，创建订单');
      paymentStatus.value = 'UNPAID';
      createOrder();
  }
})

onUnmounted(() => {
  console.log('PaymentDialog组件卸载，停止轮询和倒计时')
  stopStatusCheck()
  stopCountdown()
})

</script>

<style scoped>
.payment-dialog :deep(.ant-modal-body) {
  padding: 0;
}

.payment-dialog-container {
}

.qrcode-wrapper {
}

.qrcode-box {
  transition: all 0.3s ease;
}

.qrcode-box:hover {
  transform: scale(1.02);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.countdown-bar {
  margin-bottom: 15px;
}

.payment-status-indicator {
  transition: all 0.3s ease;
}

.order-info-collapse :deep(.ant-collapse-header) {
  padding: 8px 0 !important;
  border: none !important;
}
.order-info-collapse :deep(.ant-collapse-content-box) {
  padding: 0 !important;
}
.order-info-collapse :deep(.ant-collapse-item) {
  border-bottom: none !important;
}

.anticon-spin::before {
    display: inline-block;
    animation: loadingCircle 1s infinite linear;
}

@media (max-width: 767px) {
  .dialog-footer :deep(.ant-btn-sm) {
     padding: 0 10px;
     font-size: 12px;
     height: 28px;
  }
}
</style> 