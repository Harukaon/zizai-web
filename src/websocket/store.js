/**
 * WebSocket Pinia状态管理
 */
import { defineStore } from 'pinia';

export const useWebSocketStore = defineStore('websocket', {
  state: () => ({
    connected: false,        // 是否已连接
    connecting: false,       // 是否正在连接中
    connectionId: null,      // 当前连接ID
    connectionError: null,   // 连接错误信息
    messages: [],            // 消息历史记录
    unreadCount: 0,          // 未读消息数
    lastActivity: null,      // 最后活动时间
  }),
  
  getters: {
    isConnected: (state) => state.connected,
    isConnecting: (state) => state.connecting,
    hasError: (state) => !!state.connectionError,
    getError: (state) => state.connectionError,
    getMessages: (state) => state.messages,
    getUnreadCount: (state) => state.unreadCount,
  },
  
  actions: {
    // 设置连接状态
    setConnected(status) {
      this.connected = status;
      if (status) {
        this.connectionError = null;
        this.lastActivity = Date.now();
      }
    },
    
    // 设置连接中状态
    setConnecting(status) {
      this.connecting = status;
    },
    
    // 设置连接ID
    setConnectionId(id) {
      this.connectionId = id;
    },
    
    // 设置连接错误
    setConnectError(error) {
      this.connectionError = error;
      this.connected = false;
    },
    
    // 添加新消息
    addMessage(message) {
      this.messages.push(message);
      this.lastActivity = Date.now();
      
      // 如果消息不是本人发送的，增加未读数
      if (message.senderId !== localStorage.getItem('userId')) {
        this.unreadCount++;
      }
    },
    
    // 清空未读消息计数
    clearUnreadCount() {
      this.unreadCount = 0;
    },
    
    // 清空所有消息记录
    clearMessages() {
      this.messages = [];
    },
    
    // 过滤掉指定类型或发送者的消息
    filterMessages(predicate) {
      this.messages = this.messages.filter(predicate);
    },
    
    // 更新最后活动时间
    updateLastActivity() {
      this.lastActivity = Date.now();
    }
  }
}); 