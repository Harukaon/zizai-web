import { http } from '@/utils/request'

/**
 * 获取商品列表
 * @returns {Promise}
 */
export function getProductList() {
  return http({
    url: '/api/products',
    method: 'get'
  })
}

/**
 * 创建支付订单
 * @param {Object} data 
 * @param {number} data.productId - 商品ID
 * @param {string} data.payType - 支付类型 (wxpay/alipay)
 * @param {string} data.payChannel - 支付渠道 (NATIVE/PC)
 * @returns {Promise}
 */
export function createPayOrder(data) {
  // 打印请求数据，便于调试
  console.log('创建订单API请求数据:', data)
  return http({
    url: '/api/pay/order',
    method: 'post',
    data
  }).then(response => {
    // 打印响应数据，便于调试
    console.log('创建订单API响应数据:', response)
    
    // 特殊处理：如果是微信支付，确保codeUrl字段存在
    if (data.payType === 'wxpay' && response.code === 200 && response.data) {
      if (!response.data.codeUrl) {
        console.warn('警告: 微信支付响应中缺少codeUrl字段', response.data)
      }
    }
    
    return response
  })
}

/**
 * 查询订单状态
 * @param {string} orderNo - 订单号
 * @returns {Promise}
 */
export function queryOrderStatus(orderNo) {
  return http({
    url: `/api/pay/order/${orderNo}`,
    method: 'get'
  })
}

/**
 * 关闭订单
 * @param {string} orderNo - 订单号
 * @returns {Promise}
 */
export function closeOrder(orderNo) {
  return http({
    url: `/api/pay/order/${orderNo}/close`,
    method: 'post'
  })
} 