import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

export const usePaymentStore = defineStore('payment', () => {
  // 状态
  const showMemberDialog = ref(false)
  const showPaymentDialog = ref(false)
  const paymentMethod = ref('wxpay') // 默认微信支付
  const loading = ref(false)
  const selectedProduct = ref(null)
  const alipayLoaded = ref(false)
  
  // 订单信息
  const orderInfo = ref({
    orderNo: '',
    codeUrl: '',
    payForm: '',
    orderAmount: 0,
    productName: '',
    expireTime: null
  })
  
  // 打开会员购买弹窗
  const openMemberDialog = () => {
    showMemberDialog.value = true
  }
  
  // 关闭会员购买弹窗
  const closeMemberDialog = () => {
    showMemberDialog.value = false
  }
  
  // 打开支付弹窗
  const openPaymentDialog = () => {
    showPaymentDialog.value = true
  }
  
  // 关闭支付弹窗
  const closePaymentDialog = () => {
    console.log('关闭支付弹窗，清理订单状态')
    showPaymentDialog.value = false
    // 关闭弹窗时重置订单信息
    resetOrder()
  }
  
  // 重置订单信息
  const resetOrder = () => {
    orderInfo.value = {
      orderNo: '',
      codeUrl: '',
      payForm: '',
      orderAmount: 0,
      productName: '',
      expireTime: null
    }
    alipayLoaded.value = false
    loading.value = false
  }
  
  // 监听支付方式变化，在支付方式变化时需要重新创建订单
  let payMethodChangeTimer = null
  watch(paymentMethod, (newMethod, oldMethod) => {
    console.log(`支付方式从 ${oldMethod} 切换到 ${newMethod}`)
    
    // 如果支付弹窗已打开且已有订单，则需要重置并创建新订单
    if (showPaymentDialog.value && orderInfo.value.orderNo) {
      // 重置订单前先关闭之前的订单
      const closeOldOrder = async () => {
        try {
          // 这里可以调用关闭订单API，但为了简化，我们直接重置
          resetOrder()
          console.log('已重置订单信息，准备创建新订单')
          
          // 通过派发一个自定义事件，通知组件重新创建订单
          document.dispatchEvent(new CustomEvent('payment-method-changed'))
        } catch (error) {
          console.error('切换支付方式时重置订单失败', error)
        }
      }
      
      // 清除之前的计时器
      if (payMethodChangeTimer) {
        clearTimeout(payMethodChangeTimer)
      }
      
      // 设置一个短暂的延时，确保UI已更新
      payMethodChangeTimer = setTimeout(() => {
        closeOldOrder()
      }, 100)
    }
  })
  
  return {
    // 状态
    showMemberDialog,
    showPaymentDialog,
    paymentMethod,
    loading,
    selectedProduct,
    orderInfo,
    alipayLoaded,
    
    // 方法
    openMemberDialog,
    closeMemberDialog,
    openPaymentDialog,
    closePaymentDialog,
    resetOrder
  }
}) 