/**
 * 用户自定义 API 配置管理
 * 存储在 localStorage，不发送到后端数据库
 */

const STORAGE_KEY = 'custom_api_config'

/**
 * 获取用户自定义 API 配置
 * @returns {Object|null} { apiUrl: string, apiKey: string } 或 null
 */
export function getCustomApiConfig() {
  try {
    const config = localStorage.getItem(STORAGE_KEY)
    if (!config) {
      return null
    }
    return JSON.parse(config)
  } catch (error) {
    console.error('读取自定义 API 配置失败:', error)
    return null
  }
}

/**
 * 保存用户自定义 API 配置
 * @param {string} apiUrl - API 地址
 * @param {string} apiKey - API Key
 */
export function saveCustomApiConfig(apiUrl, apiKey) {
  try {
    const config = {
      apiUrl: apiUrl?.trim() || '',
      apiKey: apiKey?.trim() || ''
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config))
    console.log('自定义 API 配置已保存')
  } catch (error) {
    console.error('保存自定义 API 配置失败:', error)
  }
}

/**
 * 清除用户自定义 API 配置
 */
export function clearCustomApiConfig() {
  try {
    localStorage.removeItem(STORAGE_KEY)
    console.log('自定义 API 配置已清除')
  } catch (error) {
    console.error('清除自定义 API 配置失败:', error)
  }
}

/**
 * 检查是否启用了自定义 API 配置
 * @returns {boolean}
 */
export function hasCustomApiConfig() {
  const config = getCustomApiConfig()
  return !!(config && config.apiUrl && config.apiKey)
}

