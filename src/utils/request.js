import axios from 'axios'
import { message } from 'ant-design-vue'

// 创建 axios 实例
const service = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json;charset=utf-8'
  }
})

// 请求拦截器
service.interceptors.request.use(
  config => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`
    }
    return config
  },
  error => {
    return Promise.reject(error)
  }
)

// 响应拦截器
service.interceptors.response.use(
  response => {
    // 如果是二进制数据（如文件下载），直接返回响应对象
    if (response.config.responseType === 'blob') {
      // 检查响应是否有效
      if (response.data instanceof Blob && response.data.size === 0) {
        message.error('下载的文件为空')
        return Promise.reject(new Error('下载的文件为空'))
      }
      return response
    }
    
    const res = response.data
    
    // 如果响应码不是200，则显示错误信息并拒绝Promise
    if (res.code != 200) {
      message.error(res.msg || '请求失败')
      return Promise.reject(new Error(res.msg || '请求失败'))
    }
    
    return res
  },
  error => {
    message.error(error.message || '请求异常')
    return Promise.reject(error)
  }
)

// 导出封装的请求方法
export const http = service 