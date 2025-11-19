<template>
  <a-modal
    v-model:open="paymentStore.showMemberDialog"
    :title="null" 
    :width="indexStore.isMobile ? '95%' : '800px'"
    :mask-closable="false"
    wrap-class-name="membership-dialog"
    :centered="true" 
    :footer="null" 
  >
    <!-- Mobile Layout -->
    <div v-if="indexStore.isMobile" class="membership-container-mobile">
      <!-- 标题和说明 -->
      <div class="text-center mb-4 pt-4">
        <h2 class="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-gray-700 to-gray-900">选择会员套餐</h2>
        <p class="text-gray-500 mt-1 text-sm">解锁高级功能</p>
      </div>

      <!-- 商品列表 -->
      <div v-if="!paymentStore.loading" class="grid grid-cols-1 gap-3 px-4">
        <div 
          v-for="product in products" 
          :key="product.productId" 
          class="product-card relative rounded-xl p-4 border"
          :class="{
            'border-2 border-gray-700 bg-gray-50 shadow-md': selectedProduct?.productId === product.productId,
            'border-gray-200': selectedProduct?.productId !== product.productId
          }"
          @click="selectProduct(product)"
        >
          <!-- 推荐标记 -->
          <div v-if="product.sortOrder === 2" class="recommendation-tag">
            <span class="flex items-center px-2 py-0.5 bg-gradient-to-r from-gray-700 to-gray-800 text-white rounded-full text-xs font-medium shadow-md">
              <StarFilled class="mr-1 text-xs"/>荐
            </span>
          </div>
          
          <!-- 名称和价格 -->
          <div class="flex justify-between items-baseline pr-6 mb-2">
            <h3 class="text-sm font-medium text-gray-800 mr-2 truncate">{{ product.productName }}</h3>
            <span class="text-sm font-medium text-gray-800 text-right whitespace-nowrap">¥{{ (product.productPrice / 100).toFixed(2) }} <span class="text-xs text-gray-500">/{{ product.membershipDays }}天</span></span>
          </div>

          <!-- 分割线 -->
          <div class="divider w-full h-px bg-gray-100 my-2"></div>
          
          <!-- 商品特性 -->
          <div class="benefits space-y-1.5 text-xs">
            <div v-for="(feature, index) in parseProductDescription(product.productDescription)" :key="index" class="flex items-center">
              <template v-if="feature.type === 'yes'">
                <CheckOutlined class="text-green-500 mr-1.5 flex-shrink-0 text-xs"/>
                <span class="text-gray-600">{{ feature.text }}</span>
              </template>
              <template v-else-if="feature.type === 'no'">
                <CloseOutlined class="text-red-500 mr-1.5 flex-shrink-0 text-xs"/>
                <span class="text-gray-400">{{ feature.text }}</span>
              </template>
              <template v-else>
                <span class="ml-5 text-gray-500">{{ feature.text }}</span>
              </template>
            </div>
          </div>
          
          <!-- 已选择标记 -->
          <div v-if="selectedProduct?.productId === product.productId" class="selected-indicator">
             <CheckCircleFilled class="text-gray-700 text-lg" />
          </div>
        </div>
      </div>
      
      <!-- 加载中 -->
      <div v-else class="p-4">
         <a-skeleton active :paragraph="{ rows: 2 }" />
      </div>

      <!-- 底部 -->
      <div class="dialog-footer flex flex-col gap-3 p-4 border-t border-gray-100 mt-4" v-memo="[selectedProduct?.productId, selectedProduct?.productPrice, paymentStore.paymentMethod]">
        <!-- 支付方式 -->
        <div class="payment-methods-mobile">
          <div class="flex gap-2">
            <div class="payment-method-item items-center justify-center rounded-lg border p-1.5 cursor-pointer inline-flex" 
                 :class="{'border-gray-700 bg-gray-50': paymentStore.paymentMethod === 'wxpay', 'border-gray-200': paymentStore.paymentMethod !== 'wxpay'}" 
                 @click="selectPaymentMethod('wxpay')">
              <img src="/wx.png" class="w-5 h-5 mr-1.5" alt="微信支付" />
              <span class="text-sm font-medium">微信</span>
            </div>
            <div class="payment-method-item items-center justify-center rounded-lg border p-1.5 cursor-pointer inline-flex" 
                 :class="{'border-gray-700 bg-gray-50': paymentStore.paymentMethod === 'alipay', 'border-gray-200': paymentStore.paymentMethod !== 'alipay'}" 
                 @click="selectPaymentMethod('alipay')">
              <img src="/zfb.png" class="w-5 h-5 mr-1.5" alt="支付宝" />
              <span class="text-sm font-medium">支付宝</span>
            </div>
          </div>
        </div>
        <!-- 价格和按钮 -->
        <div class="flex justify-between items-center">
          <div class="selected-info" v-if="selectedProduct">
            <span class="text-gray-600 text-xs">总计:</span>
            <span class="text-base font-bold text-gray-800 ml-1">¥{{ (selectedProduct.productPrice / 100).toFixed(2) }}</span>
          </div>
          <div class="flex justify-end gap-2">
            <a-button size="small" @click="paymentStore.closeMemberDialog">取消</a-button>
            <a-button size="small" type="primary" class="flex items-center" :disabled="!selectedProduct || paymentStore.loading || !paymentStore.paymentMethod" @click="handlePay" :loading="paymentStore.loading">
              <template #icon><ShoppingCartOutlined /></template>
              {{ paymentStore.paymentMethod ? '立即支付' : '选择方式' }}
            </a-button>
          </div>
        </div>
      </div>
    </div>

    <!-- Desktop Layout -->
    <div v-else class="membership-container-desktop">
       <!-- 标题和说明 -->
      <div class="text-center mb-6 pt-4">
        <h2 class="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-gray-700 to-gray-900">选择您的会员套餐</h2>
        <p class="text-gray-500 mt-2">解锁高级功能，提升您的创作体验</p>
      </div>

      <!-- 商品列表 -->
      <div v-if="!paymentStore.loading" class="grid grid-cols-3 gap-8 pt-4 relative px-6">
        <div 
          v-for="product in products" 
          :key="product.productId" 
          class="product-card relative rounded-xl p-6 border"
          :class="{
            'border-2 border-gray-700 bg-gray-50 shadow-md': selectedProduct?.productId === product.productId,
            'border-gray-200 hover:border-gray-400 hover:shadow-sm': selectedProduct?.productId !== product.productId
          }"
          @click="selectProduct(product)"
        >
          <!-- 推荐标记 -->
          <div v-if="product.sortOrder === 2" class="recommendation-tag">
            <span class="flex items-center px-3 py-1 bg-gradient-to-r from-gray-700 to-gray-800 text-white rounded-full text-xs font-medium shadow-md">
              <StarFilled class="mr-1" />推荐
            </span>
          </div>
          
          <!-- 名称和价格 -->
          <h3 class="text-xl font-bold text-gray-800 mb-2">{{ product.productName }}</h3>
          <div class="price-section mb-4">
            <span class="text-2xl font-bold text-gray-800">¥{{ (product.productPrice / 100).toFixed(2) }}</span>
            <span class="text-sm text-gray-500 ml-1">/ {{ product.membershipDays }}天</span>
          </div>
          
          <!-- 分割线 -->
          <div class="divider w-full h-px bg-gray-200 my-4"></div>
          
          <!-- 商品特性 -->
          <div class="benefits space-y-2 mb-5 text-sm">
             <div v-for="(feature, index) in parseProductDescription(product.productDescription)" :key="index" class="flex items-center">
              <template v-if="feature.type === 'yes'">
                <CheckOutlined class="text-green-500 mr-2 flex-shrink-0"/>
                <span>{{ feature.text }}</span>
              </template>
              <template v-else-if="feature.type === 'no'">
                <CloseOutlined class="text-red-500 mr-2 flex-shrink-0"/>
                <span class="text-gray-400">{{ feature.text }}</span>
              </template>
              <template v-else>
                <span class="ml-6">{{ feature.text }}</span>
              </template>
            </div>
          </div>
          
          <!-- 已选择标记 -->
          <div v-if="selectedProduct?.productId === product.productId" class="selected-indicator">
             <CheckCircleFilled class="text-gray-700 text-xl" />
          </div>
        </div>
      </div>
      
      <!-- 加载中 -->
      <div v-else class="p-8">
         <a-skeleton active :paragraph="{ rows: 3 }" />
    </div>
    
      <!-- 底部 -->
       <div class="dialog-footer flex flex-col gap-2 p-4 border-t border-gray-100" v-memo="[selectedProduct?.productId, selectedProduct?.productPrice, paymentStore.paymentMethod]">
        <!-- 支付方式 -->
        <div class="payment-methods-container pb-2 mb-2 border-b border-gray-100">
            <h4 class="text-base font-semibold mb-2 flex items-center">
            <WalletOutlined class="mr-2" />
              支付方式
            </h4>
            <div class="flex flex-wrap gap-4">
            <div class="payment-method-item flex items-center rounded-lg border p-3 cursor-pointer" 
                 :class="{'border-gray-700 bg-gray-50': paymentStore.paymentMethod === 'wxpay', 'border-gray-200 hover:border-gray-400': paymentStore.paymentMethod !== 'wxpay'}" 
                 @click="selectPaymentMethod('wxpay')">
                <img src="/wx.png" class="w-6 h-6 mr-2" alt="微信支付" />
                <span class="text-base font-medium">微信支付</span>
              </div>
            <div class="payment-method-item flex items-center rounded-lg border p-3 cursor-pointer" 
                 :class="{'border-gray-700 bg-gray-50': paymentStore.paymentMethod === 'alipay', 'border-gray-200 hover:border-gray-400': paymentStore.paymentMethod !== 'alipay'}" 
                 @click="selectPaymentMethod('alipay')">
                <img src="/zfb.png" class="w-6 h-6 mr-2" alt="支付宝" />
                <span class="text-base font-medium">支付宝</span>
              </div>
            </div>
          </div>
        <!-- 价格和按钮 -->
          <div class="flex justify-between items-center">
            <div class="selected-info" v-if="selectedProduct">
              <span class="text-gray-600 mr-2">总计:</span>
              <span class="text-xl font-bold text-gray-800">¥{{ (selectedProduct.productPrice / 100).toFixed(2) }}</span>
            </div>
            <div class="buttons flex justify-end gap-2">
            <a-button @click="paymentStore.closeMemberDialog">取消</a-button>
            <a-button 
              type="primary" 
              class="flex items-center" 
                :disabled="!selectedProduct || paymentStore.loading || !paymentStore.paymentMethod" 
                @click="handlePay"
                :loading="paymentStore.loading"
              >
               <template #icon><ShoppingCartOutlined /></template>
                {{ paymentStore.paymentMethod ? '立即支付' : '请选择支付方式' }}
            </a-button>
          </div>
        </div>
      </div>
    </div>
  </a-modal>
</template>

<script setup>
import { ref, onMounted, watch, nextTick } from 'vue'
import { usePaymentStore } from '@/stores/paymentStore'
import { useIndexStore } from '@/stores/index'
import { message } from 'ant-design-vue'
import { getProductList } from '@/api/payment'
import { 
  StarFilled, 
  CheckOutlined, 
  CloseOutlined, 
  WalletOutlined, 
  ShoppingCartOutlined, 
  CheckCircleFilled 
} from '@ant-design/icons-vue'
import { Skeleton as ASkeleton } from 'ant-design-vue'; // Explicit import needed if not globally registered

const paymentStore = usePaymentStore()
const indexStore = useIndexStore()
const products = ref([])
const selectedProduct = ref(null)

// 选择商品
const selectProduct = (product) => {
  if (selectedProduct.value?.productId === product.productId) return
  selectedProduct.value = product
}

// 加载商品列表
const loadProducts = async () => {
  paymentStore.loading = true
  try {
    const result = await getProductList()
    
    if (result.code === 200) {
      products.value = result.data
      // 默认选中推荐商品
      if (products.value.length > 1) {
        selectedProduct.value = products.value.find(p => p.sortOrder === 2) || products.value[0]
      } else if (products.value.length === 1) {
        selectedProduct.value = products.value[0]
      }
    } else {
      message.error(result.msg || '获取商品列表失败')
    }
  } catch (error) {
    message.error('获取商品列表失败: ' + error.message)
  } finally {
    paymentStore.loading = false
  }
}

// 监听弹窗显示状态
watch(() => paymentStore.showMemberDialog, (newVal) => {
  if (newVal === true) {
    paymentStore.paymentMethod = ''
    loadProducts()
  }
}, { immediate: true })

// 处理支付
const handlePay = () => {
  if (!selectedProduct.value) {
    message.warning('请选择一个会员套餐')
    return
  }
  
  if (!paymentStore.paymentMethod) {
    message.warning('请选择支付方式')
    return
  }
  
  paymentStore.selectedProduct = selectedProduct.value
  paymentStore.resetOrder() 
  
  paymentStore.closeMemberDialog()
  paymentStore.openPaymentDialog()
}

// 修改支付方式项点击事件
const selectPaymentMethod = (method) => {
  paymentStore.paymentMethod = ''
  nextTick(() => {
    paymentStore.paymentMethod = method
  })
}

// 解析productDescription字段
const parseProductDescription = (description) => {
  if (!description) return []
  return description.split('\n').map(line => {
    line = line.trim()
    if (line.startsWith('yes')) {
      return { type: 'yes', text: line.substring(4) }
    } else if (line.startsWith('no')) {
      return { type: 'no', text: line.substring(3) }
    } else {
      return { type: 'text', text: line }
    }
  }).filter(item => item.text.trim() !== '')
}
</script>

<style scoped>
.membership-dialog :deep(.ant-modal-body) {
  padding: 0;
}

.membership-container-mobile,
.membership-container-desktop {
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: rgba(0,0,0,0.2) transparent;
}

/* Increase max-height specifically for mobile */
.membership-container-mobile {
   max-height: 85vh; 
}

/* Keep desktop max-height or adjust if needed */
.membership-container-desktop {
   max-height: 70vh; 
}

.membership-container-mobile::-webkit-scrollbar,
.membership-container-desktop::-webkit-scrollbar {
  width: 6px;
}

.membership-container-mobile::-webkit-scrollbar-thumb,
.membership-container-desktop::-webkit-scrollbar-thumb {
  background-color: rgba(0,0,0,0.2);
  border-radius: 6px;
}

.product-card {
  cursor: pointer;
  transition: all 0.2s ease;
  position: relative;
}

.recommendation-tag {
  position: absolute;
  top: -6px;
  right: -10px;
  z-index: 10;
  transform: translateY(-25%);
}

.payment-method-item {
  transition: all 0.2s ease;
}

.selected-indicator {
  position: absolute;
  top: 10px;
  right: 10px;
}

.skeleton-card {
  min-height: 250px;
}

@media (min-width: 768px) {
  .skeleton-card {
    min-height: 300px;
  }
}
</style> 