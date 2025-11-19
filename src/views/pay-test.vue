<template>
  <div class="pay-test-container">
    <h2>支付测试</h2>
    
    <div class="payment-methods">
      <div class="payment-method-item" :class="{ active: paymentMethod === 'wxpay' }" @click="paymentMethod = 'wxpay'">
        <img src="https://img.alicdn.com/imgextra/i4/O1CN01XCiY1B1px2kcgXMUG_!!6000000005421-2-tps-200-200.png" alt="微信支付" />
        <span>微信支付</span>
      </div>
      <div class="payment-method-item" :class="{ active: paymentMethod === 'alipay' }" @click="paymentMethod = 'alipay'">
        <img src="https://img.alicdn.com/imgextra/i3/O1CN01APvi7r1jw29IR3cB2_!!6000000004615-2-tps-200-200.png" alt="支付宝" />
        <span>支付宝</span>
      </div>
    </div>
    
    <div class="product-list">
      <div class="product-item" v-for="product in products" :key="product.id">
        <h3>{{ product.name }}</h3>
        <p>{{ product.description }}</p>
        <p class="price">¥{{ product.price / 100 }}</p>
        <button @click="handlePay(product.id)">立即购买</button>
      </div>
    </div>

    <!-- 微信支付二维码弹窗 -->
    <a-modal
      v-model:open="showQrCode"
      title="微信支付"
      width="30%"
      :maskClosable="false"
      :footer="null" 
    >
      <div class="qr-code-container">
        <div v-if="orderInfo.codeUrl">
          <qrcode-vue :value="orderInfo.codeUrl" :size="200" level="H" />
          <p class="order-info">
            订单号: {{ orderInfo.orderNo }}<br>
            金额: ¥{{ orderInfo.orderAmount / 100 }}<br>
            商品: {{ orderInfo.productName }}
          </p>
          <p class="expire-time">请在 {{ formatTime(orderInfo.expireTime) }} 前完成支付</p>
        </div>
        <div v-else>
          <p>加载中...</p>
        </div>
      </div>
      <div class="ant-modal-footer" style="text-align: right; margin-top: 15px;">
          <a-button @click="showQrCode = false">取消</a-button>
          <a-button type="primary" danger @click="closeOrder(orderInfo.orderNo)" style="margin-left: 8px;">关闭订单</a-button>
          <a-button type="primary" @click="checkOrderStatus" style="margin-left: 8px;">检查支付状态</a-button>
      </div>
    </a-modal>

    <!-- 支付宝支付弹窗 -->
    <a-modal
      v-model:open="showAlipay"
      title="支付宝支付"
      width="40%"
      :maskClosable="false"
      :footer="null"
    >
      <div class="alipay-container">
        <div v-if="alipayOrderInfo.orderNo">
          <div class="alipay-info">
            <p class="order-info">
              订单号: {{ alipayOrderInfo.orderNo }}<br>
              金额: ¥{{ alipayOrderInfo.orderAmount }}<br>
              商品: {{ alipayOrderInfo.productName }}
            </p>
            <p class="expire-time">请在 {{ formatTime(alipayOrderInfo.expireTime) }} 前完成支付</p>
          </div>
          <div class="alipay-buttons" style="margin-top: 15px;">
            <a-button type="primary" @click="openAlipay">点击跳转到支付宝支付</a-button>
          </div>
        </div>
        <div v-else>
          <p>加载中...</p>
        </div>
      </div>
      <div class="ant-modal-footer" style="text-align: right; margin-top: 15px;">
          <a-button @click="showAlipay = false">取消</a-button>
          <a-button type="primary" danger @click="closeOrder(alipayOrderInfo.orderNo)" style="margin-left: 8px;">关闭订单</a-button>
          <a-button type="primary" @click="checkAlipayOrderStatus" style="margin-left: 8px;">检查支付状态</a-button>
      </div>
    </a-modal>
  </div>
</template>

<script setup>
import { ref, onUnmounted } from 'vue'
import { message as AntMessage } from 'ant-design-vue' // Import Ant Design's message component
import QrcodeVue from 'qrcode.vue'
import axios from 'axios'

// 创建axios实例
const request = axios.create({
  baseURL: 'http://localhost:8086',
  headers: {
    'Authorization': `Bearer ${localStorage.getItem('token')}`
  }
})

// 支付方式
const paymentMethod = ref('wxpay') // 默认微信支付

// 模拟商品数据
const products = ref([
  {
    id: 1,
    name: '测试商品1',
    description: '这是一个测试商品',
    price: 100 // 单位：分
  },
  {
    id: 2,
    name: '测试商品2',
    description: '这是另一个测试商品',
    price: 200 // 单位：分
  }
])

// 微信支付相关
const showQrCode = ref(false)
const orderInfo = ref({
  orderNo: '',
  codeUrl: '',
  orderAmount: 0,
  productName: '',
  expireTime: null
})

// 支付宝支付相关
const showAlipay = ref(false)
const alipayFormHtml = ref('')
const alipayOrderInfo = ref({
  orderNo: '',
  orderAmount: '',
  productName: '',
  expireTime: null
})

// 处理支付
const handlePay = (productId) => {
  if (paymentMethod.value === 'wxpay') {
    createWxOrder(productId)
  } else if (paymentMethod.value === 'alipay') {
    createAlipayOrder(productId)
  }
}

// 创建微信支付订单
const createWxOrder = async (productId) => {
  try {
    const response = await request.post('/api/pay/order', {
      productId,
      payType: "wxpay",
      payChannel: "NATIVE"
    })
    
    if (response.data.code === 200) {
      orderInfo.value = response.data.data
      showQrCode.value = true
      // 开始轮询订单状态
      startWxPolling()
    } else {
      AntMessage.error(response.data.msg || '创建订单失败') // Use AntMessage
    }
  } catch (error) {
    AntMessage.error('创建订单失败：' + error.message) // Use AntMessage
  }
}

// 创建支付宝订单
const createAlipayOrder = async (productId) => {
  try {
    const response = await request.post('/api/pay/order', {
      productId,
      payType: "alipay",
      payChannel: "PC"
    })
    
    if (response.data.code === 200) {
      // 提取支付表单中的action地址和参数
      const orderData = response.data.data;
      alipayOrderInfo.value = {
        orderNo: orderData.orderNo,
        orderAmount: orderData.orderAmount,
        productName: orderData.productName,
        expireTime: orderData.expireTime,
        payForm: orderData.payForm
      }
      
      // 保存原始表单HTML用于后续打开
      alipayFormHtml.value = orderData.payForm
      
      showAlipay.value = true
      // 开始轮询订单状态
      startAlipayPolling()
    } else {
      AntMessage.error(response.data.msg || '创建支付宝订单失败') // Use AntMessage
    }
  } catch (error) {
    AntMessage.error('创建支付宝订单失败：' + error.message) // Use AntMessage
  }
}

// 打开支付宝支付页面
const openAlipay = () => {
  // 提取支付表单中的参数和URL
  const tempDiv = document.createElement('div')
  tempDiv.innerHTML = alipayFormHtml.value
  
  const form = tempDiv.querySelector('form')
  if (form) {
    const action = form.action
    const bizContent = form.querySelector('input[name="biz_content"]').value
    
    // 创建一个临时表单并提交到新窗口
    const tempForm = document.createElement('form')
    tempForm.method = 'POST'
    tempForm.action = action
    tempForm.target = '_blank'
    
    const input = document.createElement('input')
    input.type = 'hidden'
    input.name = 'biz_content'
    input.value = bizContent
    
    tempForm.appendChild(input)
    document.body.appendChild(tempForm)
    tempForm.submit()
    document.body.removeChild(tempForm)
  } else {
    AntMessage.error('无法解析支付表单') // Use AntMessage
  }
}

// 检查微信订单状态
const checkOrderStatus = async () => {
  try {
    const response = await request.get(`/api/pay/order/${orderInfo.value.orderNo}`)
    
    if (response.data.code === 200) {
      const orderData = response.data.data
      if (orderData.payStatus === 'PAID') {
        AntMessage.success('支付成功！') // Use AntMessage
        showQrCode.value = false
        stopWxPolling()
      } else if (orderData.payStatus === 'UNPAID') {
        AntMessage.info('订单未支付') // Use AntMessage
      } else {
        AntMessage.warning('订单状态：' + orderData.payStatus) // Use AntMessage
      }
    } else {
      AntMessage.error(response.data.msg || '查询订单状态失败') // Use AntMessage
    }
  } catch (error) {
    AntMessage.error('查询订单状态失败：' + error.message) // Use AntMessage
  }
}

// 检查支付宝订单状态
const checkAlipayOrderStatus = async () => {
  try {
    const response = await request.get(`/api/pay/order/${alipayOrderInfo.value.orderNo}`)
    
    if (response.data.code === 200) {
      const orderData = response.data.data;
      if (orderData.payStatus === 'PAID') {
        AntMessage.success('支付成功！') // Use AntMessage
        showAlipay.value = false
        stopAlipayPolling()
      } else if (orderData.payStatus === 'UNPAID') {
        AntMessage.info('订单未支付') // Use AntMessage
      } else {
        AntMessage.warning('订单状态：' + orderData.payStatus) // Use AntMessage
      }
    } else {
      AntMessage.error(response.data.msg || '查询订单状态失败') // Use AntMessage
    }
  } catch (error) {
    AntMessage.error('查询订单状态失败：' + error.message) // Use AntMessage
  }
}

// 轮询相关
let wxPollingTimer = null
let alipayPollingTimer = null

const startWxPolling = () => {
  wxPollingTimer = setInterval(() => {
    checkOrderStatus()
  }, 5000) // 每5秒检查一次
}

const stopWxPolling = () => {
  if (wxPollingTimer) {
    clearInterval(wxPollingTimer)
    wxPollingTimer = null
  }
}

const startAlipayPolling = () => {
  alipayPollingTimer = setInterval(() => {
    checkAlipayOrderStatus()
  }, 5000) // 每5秒检查一次
}

const stopAlipayPolling = () => {
  if (alipayPollingTimer) {
    clearInterval(alipayPollingTimer)
    alipayPollingTimer = null
  }
}

// 格式化时间
const formatTime = (time) => {
  if (!time) return ''
  return new Date(time).toLocaleString()
}

// 关闭订单
const closeOrder = async (orderNo) => {
  try {
    const response = await request.post(`/api/pay/order/${orderNo}/close`)
    
    if (response.data.code === 200) {
      AntMessage.success('订单已关闭') // Use AntMessage
      if (paymentMethod.value === 'wxpay') {
        showQrCode.value = false
        stopWxPolling()
      } else {
        showAlipay.value = false
        stopAlipayPolling()
      }
    } else {
      AntMessage.error(response.data.msg || '关闭订单失败') // Use AntMessage
    }
  } catch (error) {
    AntMessage.error('关闭订单失败：' + error.message) // Use AntMessage
  }
}

// 组件卸载时停止轮询
onUnmounted(() => {
  stopWxPolling()
  stopAlipayPolling()
})
</script>

<style scoped>
.pay-test-container {
  padding: 20px;
  max-width: 1200px;
  margin: 0 auto;
}

.payment-methods {
  display: flex;
  gap: 20px;
  margin: 20px 0;
}

.payment-method-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  cursor: pointer;
  padding: 10px;
  border-radius: 8px;
  border: 2px solid transparent;
}

.payment-method-item img {
  width: 40px;
  height: 40px;
  margin-bottom: 8px;
}

.payment-method-item.active {
  border-color: #409eff;
  background-color: #ecf5ff;
}

.product-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 20px;
  margin-top: 20px;
}

.product-item {
  border: 1px solid #eee;
  padding: 20px;
  border-radius: 8px;
  text-align: center;
}

.product-item h3 {
  margin: 0 0 10px 0;
}

.product-item .price {
  color: #f56c6c;
  font-size: 1.2em;
  font-weight: bold;
  margin: 10px 0;
}

.product-item button {
  background-color: #409eff;
  color: white;
  border: none;
  padding: 8px 16px;
  border-radius: 4px;
  cursor: pointer;
}

.product-item button:hover {
  background-color: #66b1ff;
}

.qr-code-container {
  text-align: center;
  padding: 20px;
}

.alipay-container {
  padding: 20px;
  height: 500px;
  overflow: auto;
}

.order-info {
  margin: 20px 0;
  text-align: left;
  padding: 10px;
  background-color: #f5f7fa;
  border-radius: 4px;
}

.expire-time {
  color: #f56c6c;
  margin-top: 10px;
}
</style> 