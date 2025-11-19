# Agent 模块前后端数据契约 (v2 - 后端优先)

本文档以后端已有的 `ToolsMessage` 和 `ToolsConversation` 数据库实体为准，定义前后端交互数据结构。

## 1. 核心数据结构

### 1.1. `Message` 对象 (前端 `agentStore` 状态)

前端 `messages` 数组中每个消息对象的结构，应严格映射后端 `ToolsMessage` 实体。

```typescript
interface Message {
  /** 对应 ToolsMessage.messageId */
  messageId: number;

  /** 对应 ToolsMessage.conversationId */
  conversationId: number;

  /** 
   * 对应 ToolsMessage.messageType
   * 类型为: 'USER' | 'ASSISTANT' | 'TOOL' | 'SYSTEM'
   */
  messageType: 'USER' | 'ASSISTANT' | 'TOOL' | 'SYSTEM';

  /** 对应 ToolsMessage.content (文本内容) */
  content: string;

  /** 
   * 对应 ToolsMessage.toolData (JSON 字符串)
   * 前端需要根据 messageType 自行解析此字段。
   * - 若 messageType === 'ASSISTANT'，此字段为 ToolCall[] 的 JSON 字符串。
   * - 若 messageType === 'TOOL'，此字段为包含 tool_call_id 和 tool_name 的 JSON 字符串。
   */
  toolData?: string; 

  /** 对应 ToolsMessage.sequenceNumber */
  sequenceNumber: number;

  /** 对应 ToolsMessage.createTime (ISO 8601 格式的日期字符串) */
  createTime: string;
}
```

### 1.2. `ToolCall` 对象 (内嵌于 `toolData`)

当 `messageType` 为 `ASSISTANT` 且 `toolData` 存在时，`JSON.parse(toolData)` 后得到的数组中对象的结构。

```typescript
interface ToolCall {
  /** 工具调用的唯一ID，由大模型生成 */
  id: string;

  /** 目前固定为 'function' */
  type: 'function';

  /** 函数调用详情 */
  function: {
    /** 工具名称, e.g., "replace_chapter_content" */
    name: string;

    /** JSON 字符串格式的参数, e.g., '{"chapterId": 123, "newContent": "..."}' */
    arguments: string;
  };
}
```

## 2. 后端 API

### 2.1. 加载历史消息 API (新增或复用)

*   **Endpoint**: (建议) `GET /api/tools/messages`
*   **Query Params**: `conversationId: number`
*   **Success Response (200)**:
    ```json
    {
      "code": 200,
      "data": [
        // Message 对象数组
        {
          "messageId": 101,
          "conversationId": 1,
          "messageType": "USER",
          "content": "帮我修改一下第一章",
          "toolData": null,
          "sequenceNumber": 1,
          "createTime": "2023-10-28T10:00:00Z"
        },
        {
          "messageId": 102,
          "conversationId": 1,
          "messageType": "ASSISTANT",
          "content": "",
          "toolData": "[{\"id\":\"call_abc\",\"type\":\"function\",\"function\":{\"name\":\"replace_chapter_content\",\"arguments\":\"{\\\"chapterId\\\":1}\"}}]",
          "sequenceNumber": 2,
          "createTime": "2023-10-28T10:00:05Z"
        }
      ]
    }
    ```

### 2.2. 流式对话 API (保持不变)

*   **Endpoint**: `POST /api/tools/chat` (SSE)
*   **功能**: 用于实时生成一条新的 `ASSISTANT` 消息。
*   **SSE 载荷结构**: 保持 v1 文档中的 `SsePayload` 结构不变。前端在接收到 `done` 事件后，就构建出了一条临时的、符合 `Message` 结构的新消息，并等待下一次从API刷新时获取其持久化后的 `messageId` 等信息。

---
**文档版本: 2.0**
**最后更新: {{CURRENT_DATE}}** 