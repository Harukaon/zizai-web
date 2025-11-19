/**
 * WebSocket心跳机制
 */
import { isVersionMatch, forceRefresh, APP_VERSION } from '@/config/version'

let heartbeatInterval = null;
const HEARTBEAT_INTERVAL = 30000; // 30秒

/**
 * 启动心跳机制
 * @param {WebSocket} socket - WebSocket实例
 * @param {Function} sendMessage - 发送消息的函数
 */
export function startHeartbeat(socket, sendMessage) {
  stopHeartbeat(); // 确保先停止可能存在的心跳
  
  heartbeatInterval = setInterval(() => {
    if (socket && socket.readyState === WebSocket.OPEN) {
      sendMessage('heartbeat', 'ping', null);
    }
  }, HEARTBEAT_INTERVAL);
  
}

/**
 * 停止心跳机制
 */
export function stopHeartbeat() {
  if (heartbeatInterval) {
    clearInterval(heartbeatInterval);
    heartbeatInterval = null;
    console.log('WebSocket心跳机制已停止');
  }
}

/**
 * 处理心跳响应
 * @param {object} message - 心跳响应消息
 */
export function handleHeartbeat(message) {
  // 检查版本号
  if (message.params && message.params.frontendVersion) {
    const remoteVersion = message.params.frontendVersion
    
    if (!isVersionMatch(remoteVersion)) {
      console.warn(`版本不匹配 - 当前版本: ${APP_VERSION}, 服务器版本: ${remoteVersion}`)
      
      // 触发强制刷新
      forceRefresh('版本更新')
    } else {
    }
  }
} 