/**
 * WebSocket连接管理模块
 */
import { generateConnectionId, buildWebSocketUrl } from './utils';
import { startHeartbeat, stopHeartbeat, handleHeartbeat } from './heartbeat';
import { sendMessage, handleReceivedMessage } from './message';
import { useWebSocketStore } from './store';
import { useEditorStore } from '@/stores/editorStore';

// 重连配置
const RECONNECT_INTERVAL = 3000; // 3秒
const RECONNECT_MAX_INTERVAL = 30000; // 最大重连间隔30秒
const RECONNECT_THRESHOLD_FOR_UI = 5; // UI显示错误的重连尝试阈值

// 全局状态
let socket = null;
let connectionId = null;
let reconnectAttempts = 0;
let reconnectTimer = null;
let messageHandlers = new Map();

/**
 * 初始化WebSocket连接
 * @returns {Promise<boolean>} 连接是否成功
 */
export function initWebSocket() {
  return new Promise((resolve) => {
    // 关闭现有连接
    closeConnection();
    
    // 生成新的连接ID
    connectionId = generateConnectionId();
    
    // 获取Pinia存储
    const wsStore = useWebSocketStore();
    wsStore.setConnecting(true);
    
    try {
      // 建立WebSocket连接
      const wsUrl = buildWebSocketUrl(connectionId);
      socket = new WebSocket(wsUrl);
      
      // 设置事件处理器
      socket.onopen = (event) => {
        wsStore.setConnected(true);
        wsStore.setConnecting(false);
        reconnectAttempts = 0; // 重置重连计数
        
        // 启动心跳
        startHeartbeat(socket, sendMessageWrapper);
        
        resolve(true);
      };
      
      socket.onmessage = (event) => {
        handleReceivedMessage(
          event.data,
          (msg) => messageHandlers.get('chat')?.(msg),
          (msg) => messageHandlers.get('system')?.(msg),
          handleHeartbeat,
          messageHandlers
        );
      };
      
      socket.onclose = (event) => {
        console.log('WebSocket连接已关闭', event.code, event.reason);
        wsStore.setConnected(false);
        wsStore.setConnecting(false);
        stopHeartbeat();
        
        // 尝试重连
        if (!event.wasClean) {
          attemptReconnect();
        }
      };
      
      socket.onerror = (event) => {
        console.error('WebSocket错误:', event);
        wsStore.setConnectError('连接错误');
        wsStore.setConnecting(false);
      };
      
    } catch (error) {
      console.error('初始化WebSocket失败:', error);
      wsStore.setConnectError(error.message);
      wsStore.setConnecting(false);
      resolve(false);
    }
  });
}

/**
 * 注册消息处理器
 * @param {string} type - 消息类型
 * @param {Function} handler - 消息处理函数
 */
export function registerMessageHandler(type, handler) {
  if (typeof handler === 'function') {
    messageHandlers.set(type, handler);
  }
}

/**
 * 发送消息包装器
 * @param {string} type - 消息类型
 * @param {string} content - 消息内容
 * @param {string|null} receiverId - 接收者ID
 * @param {object} extraParams - 附加参数
 * @returns {boolean} 发送是否成功
 */
export function sendMessageWrapper(type, content, receiverId, extraParams = {}) {
  return sendMessage(socket, type, content, receiverId, connectionId, extraParams);
}

/**
 * 尝试重新连接
 */
function attemptReconnect() {
  const wsStore = useWebSocketStore();
  
  // 超过阈值次数后，设置错误状态，但仍继续尝试重连
  if (reconnectAttempts >= RECONNECT_THRESHOLD_FOR_UI) {
    console.log(`已尝试重连${reconnectAttempts}次，显示UI错误提示`);
    wsStore.setConnectError('连接失败，正在持续重试...');
  }
  
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
  }
  
  // 计算重连延迟，使用指数退避策略，但设置上限
  const delay = Math.min(
    RECONNECT_INTERVAL * Math.pow(1.5, reconnectAttempts), 
    RECONNECT_MAX_INTERVAL
  );
  
  reconnectTimer = setTimeout(() => {
    reconnectAttempts++;
    console.log(`尝试重连 (第${reconnectAttempts}次)...`);
    wsStore.setConnecting(true);
    
    initWebSocket().catch((error) => {
      console.error('重连失败:', error);
      wsStore.setConnecting(false);
      // 继续尝试重连，无论失败多少次
      attemptReconnect();
    });
  }, delay);
}

/**
 * 关闭WebSocket连接
 */
export function closeConnection() {
  stopHeartbeat();
  
  if (socket) {
    try {
      if (socket.readyState === WebSocket.OPEN) {
        socket.close(1000, "用户主动关闭连接");
      }
    } catch (error) {
      console.error('关闭WebSocket连接失败:', error);
    } finally {
      socket = null;
    }
  }
  
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  
  const wsStore = useWebSocketStore();
  wsStore.setConnected(false);
}

/**
 * 获取当前WebSocket连接状态
 * @returns {number} WebSocket连接状态码
 */
export function getConnectionState() {
  if (!socket) return WebSocket.CLOSED;
  return socket.readyState;
}

/**
 * 获取当前连接ID
 * @returns {string|null} 连接ID
 */
export function getConnectionId() {
  return connectionId;
} 