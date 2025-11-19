<template>
  <div class="markdown-body">
    <div ref="contentRef"></div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted, onBeforeUnmount, defineEmits } from 'vue'
import MarkdownIt from 'markdown-it'
import hljs from 'highlight.js'
import { DiffDOM } from 'diff-dom'
import { useDetailOutlineStore } from '@/stores/detailOutlineStore'
import { message } from 'ant-design-vue'

const props = defineProps<{
  content: string
  isUserMessage?: boolean
}>()

// 定义组件发出的事件
const emit = defineEmits(['replace-content', 'append-content'])

const contentRef = ref<HTMLElement | null>(null)
const dd = new DiffDOM()
let prevContent = ''
let isFirstRender = true

// 引入细纲store
const detailOutlineStore = useDetailOutlineStore()

// 处理模型思考标记的函数
const processThinkingTags = (content: string): string => {
  // 如果内容中没有<think>标签，直接返回原内容
  if (content.indexOf('<think>') === -1) {
    return content;
  }
  
  // 完全移除<think>和</think>之间的内容
  let result = '';
  let lastIndex = 0;
  let thinkStartIndex = -1;
  let thinkEndIndex = -1;
  
  while (true) {
    // 查找下一个<think>标签
    thinkStartIndex = content.indexOf('<think>', lastIndex);
    if (thinkStartIndex === -1) {
      // 没有更多<think>标签，添加剩余内容
      result += content.slice(lastIndex);
      break;
    }
    
    // 添加<think>前的内容
    result += content.slice(lastIndex, thinkStartIndex);
    
    // 查找对应的</think>标签
    thinkEndIndex = content.indexOf('</think>', thinkStartIndex);
    
    // 如果没有找到结束标签，表示思考还在进行中
    if (thinkEndIndex === -1) {
      // 添加动效指示器，表示模型正在组织语言
      result += '<div class="thinking-indicator-container"><div class="thinking-message">模型组织语言中</div><div class="thinking-dots"><span></span><span></span><span></span></div></div>';
      // 更新处理位置为当前位置
      lastIndex = content.length;
      break;
    }
    
    // 找到了结束标签，跳过<think>与</think>之间的内容
    lastIndex = thinkEndIndex + 8; // 8是</think>的长度
  }
  
  return result;
}

// 初始化MarkdownIt
const md = new MarkdownIt({
  html: true,
  linkify: true,
  typographer: true,
  highlight: function (str, lang) {
    if (lang && hljs.getLanguage(lang)) {
      try {
        // 只返回高亮后的HTML，不添加额外的结构
        return hljs.highlight(str, { language: lang }).value;
      } catch (__) {}
    }
    return '' // 使用默认的转义
  }
})

// 自定义引用块渲染
const defaultBlockquoteRule = md.renderer.rules.blockquote_open || function(tokens, idx, options, env, self) {
  return self.renderToken(tokens, idx, options);
};

md.renderer.rules.blockquote_open = (tokens, idx, options, env, self) => {
  const token = tokens[idx];
  const isUserMessage = env && env.isUserMessage;
  
  if (isUserMessage) {
    // 为用户消息添加简单引用提示，使用tabler:quote图标
    return `<div class="quote-indicator">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">
            <path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 11H6a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v6q0 4-4 5m13-7h-4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v6q0 4-4 5" />
          </svg>
              <span>选中文章</span>
            </div>
            <!-- 原文内容不显示 -->
            <div style="display:none;">`;
  }
  
  return defaultBlockquoteRule(tokens, idx, options, env, self);
};

// 自定义引用块结束标签渲染
const defaultBlockquoteCloseRule = md.renderer.rules.blockquote_close || function(tokens, idx, options, env, self) {
  return self.renderToken(tokens, idx, options);
};

md.renderer.rules.blockquote_close = (tokens, idx, options, env, self) => {
  const isUserMessage = env && env.isUserMessage;
  
  if (isUserMessage) {
    return `</div>`;
  }
  
  return defaultBlockquoteCloseRule(tokens, idx, options, env, self);
};

// 自定义代码块渲染
md.renderer.rules.fence = (tokens, idx, options, env, slf) => {
  const token = tokens[idx];
  const code = token.content;
  const langName = token.info ? token.info.trim() : '';
  const highlighted = token.info && hljs.getLanguage(langName)
    ? hljs.highlight(code, { language: langName }).value
    : md.utils.escapeHtml(code);
  
  const codeId = `code-${Math.random().toString(36).substr(2, 9)}`;
  const buttonsHtml = `
    <div class="markdown-code-actions">
      <button type="button" class="markdown-code-button copy-button" data-code-id="${codeId}" title="复制代码">
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
        </svg>
      </button>
      <button type="button" class="markdown-code-button replace-button" data-code-id="${codeId}" title="替换编辑器内容">
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"></path>
        </svg>
        <span class="button-text">写作</span>
      </button>
      <button type="button" class="markdown-code-button append-button" data-code-id="${codeId}" title="追加到编辑器">
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="22 12 16 12 14 15 10 15 8 12 2 12"></polyline>
          <path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"></path>
        </svg>
        <span class="button-text">追加</span>
      </button>
    </div>
  `;
  
  return `<div class="markdown-code-block-wrapper">
            <div class="markdown-code-header">
              ${langName ? `<div class="markdown-code-lang">${langName}</div>` : ''}
            ${buttonsHtml}
            </div>
            <pre class="hljs"><code>${highlighted}</code></pre>
            <textarea style="display: none;" id="${codeId}">${code}</textarea>
          </div>`;
};

// 自定义内联代码渲染
const defaultInlineRule = md.renderer.rules.code_inline || function(tokens, idx, options, env, self) {
  return self.renderToken(tokens, idx, options);
};

md.renderer.rules.code_inline = (tokens, idx, options, env, self) => {
  const token = tokens[idx];
  return `<code>${md.utils.escapeHtml(token.content)}</code>`;
};

// 处理按钮点击事件 (事件委托)
const handleButtonClick = async (e: MouseEvent) => {
  const target = e.target as HTMLElement
  // 处理点击的是SVG图标的情况
  const button = target.closest('.markdown-code-button')
  if (!button) return
  
  const codeId = button.getAttribute('data-code-id')
  if (!codeId) return
  
  const textarea = document.getElementById(codeId) as HTMLTextAreaElement
  if (!textarea) return
  
  const codeContent = textarea.value

  if (button.classList.contains('copy-button')) {
    // 复制逻辑
    try {
      // 首先检查navigator.clipboard API是否可用
      if (!navigator.clipboard) {
        // 降级方案：使用传统方法复制文本
        const tempTextArea = document.createElement('textarea');
        tempTextArea.value = codeContent;
        // 确保元素不可见
        tempTextArea.style.position = 'absolute';
        tempTextArea.style.left = '-9999px';
        document.body.appendChild(tempTextArea);
        // 选择文本并复制
        tempTextArea.select();
        const successful = document.execCommand('copy');
        document.body.removeChild(tempTextArea);
        
        if (successful) {
          // 显示成功图标
          button.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"></path></svg>';
          button.classList.add('success');
        } else {
          throw new Error('复制操作未成功');
        }
      } else {
        // 使用现代clipboard API
        await navigator.clipboard.writeText(codeContent);
        // 显示成功图标
        button.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"></path></svg>';
        button.classList.add('success');
      }
      
      setTimeout(() => {
        // 恢复原始图标
        button.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>';
        button.classList.remove('success');
      }, 2000);
    } catch (err) {
      console.error('复制失败:', err);
      // 显示错误图标
      button.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>';
      button.classList.add('error');
      setTimeout(() => {
        // 恢复原始图标
        button.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>';
        button.classList.remove('error');
      }, 2000);
    }
  } else if (button.classList.contains('replace-button')) {
    // 检查是否在大纲编辑界面
    if (detailOutlineStore.isInOutlineWorkspace) {
      // 在大纲界面，直接编辑当前大纲
      await handleOutlineEdit(codeContent, 'replace')
    } else {
      // 普通编辑器模式，触发替换事件
      emit('replace-content', codeContent)
    }
  } else if (button.classList.contains('append-button')) {
    // 检查是否在大纲编辑界面
    if (detailOutlineStore.isInOutlineWorkspace) {
      // 在大纲界面，直接编辑当前大纲
      await handleOutlineEdit(codeContent, 'append')
    } else {
      // 普通编辑器模式，触发追加事件
      emit('append-content', codeContent)
    }
  }
}

// 处理大纲编辑
const handleOutlineEdit = async (content: string, mode: 'replace' | 'append') => {
  // 检查是否选择了大纲项目
  if (!detailOutlineStore.currentSelectedOutline) {
    message.warning('请先选择要编辑的大纲项目')
    return
  }

  try {
    // 获取当前大纲内容
    const currentContent = detailOutlineStore.currentEditingContent || ''
    
    let newContent = ''
    if (mode === 'replace') {
      // 替换模式：直接使用新内容
      newContent = content
    } else if (mode === 'append') {
      // 追加模式：在现有内容后追加
      newContent = currentContent + (currentContent ? '\n\n' : '') + content
    }
    
    // 使用 store 的编辑方法更新内容
    detailOutlineStore.updateEditingContent(newContent)
    
    // 触发编辑器刷新标志
    detailOutlineStore.triggerEditorRefresh()
    
    message.success(mode === 'replace' ? '已替换大纲内容' : '已追加到大纲')
  } catch (error) {
    console.error('编辑大纲失败:', error)
    message.error('编辑大纲失败')
  }
}

// 更新内容
const updateContent = (content: string) => {
  if (!contentRef.value) return
  
  // 处理思考标记
  const processedContent = processThinkingTags(content)
  
  // 获取父组件的role属性
  const isUserMessage = props.isUserMessage === true;
  
  // 渲染新内容，传递用户消息标志给renderer
  const renderedHtml = md.render(processedContent, { isUserMessage });
  
  if (isFirstRender) {
    // 首次渲染直接设置 innerHTML
    contentRef.value.innerHTML = renderedHtml
    isFirstRender = false
    
    // 绑定事件 (委托到父元素)
    contentRef.value.addEventListener('click', handleButtonClick)
  } else {
    // 创建临时元素
    const tempDiv = document.createElement('div')
    tempDiv.innerHTML = renderedHtml
    
    // 应用diff
    const diff = dd.diff(contentRef.value, tempDiv)
    dd.apply(contentRef.value, diff)
  }
  
  prevContent = content
}

// 引用折叠：已取消展开逻辑，无需处理点击事件

// 监听内容变化
watch(() => props.content, (newContent) => {
  if (newContent && newContent !== prevContent) {
    updateContent(newContent)
  }
}, { immediate: true })

// 组件挂载
onMounted(() => {
  if (props.content && contentRef.value && contentRef.value.innerHTML === '') {
    updateContent(props.content)
  }
})

// 组件卸载前移除事件监听
onBeforeUnmount(() => {
  contentRef.value?.removeEventListener('click', handleButtonClick)
})
</script>

<style>
@import './markdown.css';

/* 思考指示器样式 */
.thinking-indicator-container {
  display: inline-flex;
  align-items: center;
  margin: 4px 0;
  padding: 6px 12px;
  background-color: #f3f4f6;
  border-radius: 0.5rem;
  font-size: 0.9em;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
  width: 100%;
}

.dark .thinking-indicator-container {
  background-color: rgba(55, 65, 81, 0.5);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
}

.thinking-message {
  color: #6b7280;
  margin-right: 8px;
  font-size: 0.9em;
}

.dark .thinking-message {
  color: #9ca3af;
}

.thinking-dots {
  display: flex;
  align-items: center;
}

.thinking-dots span {
  display: inline-block;
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background-color: #6b7280;
  margin-right: 3px;
  animation: thinking-pulse 1.4s infinite ease-in-out;
}

.dark .thinking-dots span {
  background-color: #9ca3af;
}

.thinking-dots span:nth-child(2) {
  animation-delay: 0.2s;
}

.thinking-dots span:nth-child(3) {
  animation-delay: 0.4s;
  margin-right: 0;
}

@keyframes thinking-pulse {
  0%, 80%, 100% { 
    transform: scale(0.6);
    opacity: 0.4;
  }
  40% { 
    transform: scale(1);
    opacity: 1;
  }
}

/* 引用提示样式 */
.quote-indicator {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: #4b5563;
  font-size: 0.875rem;
  padding: 0.25rem 0;
  margin: 0.25rem 0;
}

.dark .quote-indicator {
  color: #9ca3af;
}
</style> 