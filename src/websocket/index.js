/**
 * WebSocket模块主入口
 * 对外暴露统一API，封装内部实现
 */
import { 
  initWebSocket,
  closeConnection, 
  getConnectionState,
  getConnectionId,
  sendMessageWrapper,
  registerMessageHandler
} from './connection';
import { useWebSocketStore } from './store';

/**
 * 初始化并连接WebSocket
 * @returns {Promise<boolean>} 连接成功与否
 */
export async function connectWebSocket() {
  
  // 确保至少注册一个基本的系统消息处理器
  if (!messageHandlerRegistered) {
    onSystemMessage((message) => {
    })
    messageHandlerRegistered = true
  }
  
  return await initWebSocket()
}

// 添加一个标志来跟踪处理器是否已注册
let messageHandlerRegistered = false

/**
 * 断开WebSocket连接
 */
export function disconnectWebSocket() {
  closeConnection();
}

/**
 * 检查WebSocket是否连接
 * @returns {boolean} 是否已连接
 */
export function isConnected() {
  return getConnectionState() === WebSocket.OPEN;
}

/**
 * 发送聊天消息
 * @param {string} content - 消息内容
 * @param {string} receiverId - 接收者ID
 * @param {object} extraParams - 额外参数
 * @returns {boolean} 发送是否成功
 */
export function sendChatMessage(content, receiverId, extraParams = {}) {
  const wsStore = useWebSocketStore();
  const success = sendMessageWrapper('chat', content, receiverId, extraParams);
  
  if (success) {
    // 记录发送的消息到store
    wsStore.addMessage({
      type: 'chat',
      content,
      receiverId,
      senderId: localStorage.getItem('userId'),
      timestamp: Date.now(),
      params: extraParams
    });
  }
  
  return success;
}

/**
 * 发送系统消息
 * @param {string} content - 消息内容
 * @param {object} extraParams - 额外参数
 * @returns {boolean} 发送是否成功
 */
export function sendSystemMessage(content, extraParams = {}) {
  return sendMessageWrapper('system', content, null, extraParams);
}

/**
 * 注册聊天消息处理器
 * @param {Function} handler - 消息处理函数
 */
export function onChatMessage(handler) {
  registerMessageHandler('chat', handler);
}

/**
 * 注册系统消息处理器
 * @param {Function} handler - 消息处理函数
 */
export function onSystemMessage(handler) {
  registerMessageHandler('system', handler);
}

/**
 * 注册消息ID更新处理器
 * @param {Function} handler - 消息处理函数
 */
export function onMessageIdUpdate(handler) {
  registerMessageHandler('message_id_update', handler);
}

/**
 * 注册自定义消息类型处理器
 * @param {string} type - 消息类型
 * @param {Function} handler - 消息处理函数
 */
export function onMessageType(type, handler) {
  registerMessageHandler(type, handler);
}

/**
 * 获取WebSocket Store
 * @returns {object} Pinia Store
 */
export function getWebSocketStore() {
  return useWebSocketStore();
}

/**
 * 获取WebSocket连接状态文本
 * @returns {string} 状态描述
 */
export function getConnectionStatus() {
  const state = getConnectionState();
  switch(state) {
    case WebSocket.CONNECTING: return '连接中';
    case WebSocket.OPEN: return '已连接';
    case WebSocket.CLOSING: return '关闭中';
    case WebSocket.CLOSED: return '已关闭';
    default: return '未知状态';
  }
}

// 导出所有公共API
export default {
  connectWebSocket,
  disconnectWebSocket,
  isConnected,
  sendChatMessage,
  sendSystemMessage,
  onChatMessage,
  onSystemMessage,
  onMessageIdUpdate,
  onMessageType,
  getWebSocketStore,
  getConnectionStatus,
  getConnectionId
}; 