/**
 * 前端版本配置
 */
import { message } from 'ant-design-vue'

export const APP_VERSION = '1.0.1'

/**
 * 检查版本是否匹配
 * @param {string} remoteVersion - 后端返回的版本号
 * @returns {boolean} 版本是否匹配
 */
export function isVersionMatch(remoteVersion) {
  return remoteVersion === APP_VERSION
}

/**
 * 强制刷新页面
 * @param {string} reason - 刷新原因
 */
export function forceRefresh(reason = '版本更新') {
  message.warning({
    content: `检测到${reason}，即将刷新页面...`,
    duration: 3
  })
  
  // 给用户一个短暂的提示时间
  setTimeout(() => {
    window.location.reload(true)
  }, 1000)
}
