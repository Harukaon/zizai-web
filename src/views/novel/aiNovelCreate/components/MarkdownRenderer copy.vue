<template>
  <div ref="contentRef"></div>
</template>

<script setup>
import { ref, watch, onMounted, onBeforeUnmount, defineProps, defineEmits } from 'vue';
import MarkdownIt from 'markdown-it';
import hljs from 'highlight.js';
import { DiffDOM } from 'diff-dom';
// 导入highlight.js的主题CSS
import 'highlight.js/styles/github.css'; 

const props = defineProps({
  content: {
    type: String,
    default: ''
  },
  isStreaming: {
    type: Boolean,
    default: false
  }
});

// 发送事件给父组件
const emit = defineEmits([
  'novel-selected', 
  'outline-selected', 
  'character-selected',
  'outline-content',  // 新增：传递大纲内容
  'character-content' // 新增：传递角色内容
]);

const contentRef = ref(null);
const dd = new DiffDOM();
let prevContent = '';
let isFirstRender = true;
// 当前激活的标签
const activeTab = ref('');
// 标记用户是否手动切换过选项卡
const userTabInteraction = ref(false);

// 检测未闭合的代码块
const hasUnclosedCodeBlocks = (content) => {
  if (!content) return false;
  
  // 计算代码块开始和结束数量
  const openingTokens = (content.match(/```\w*/g) || []).length;
  const closingTokens = (content.match(/```(?!\w)/g) || []).length;
  
  return openingTokens > closingTokens;
};

// 修复未闭合的代码块
const fixUnclosedCodeBlocks = (content) => {
  if (!content) return '';
  
  // 已经是平衡的，不需要修复
  if (!hasUnclosedCodeBlocks(content)) return content;
  
  // 尝试定位最后一个未闭合的代码块并关闭它
  let lines = content.split('\n');
  let isInCodeBlock = false;
  let fixedLines = [];
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    
    if (line.trim().startsWith('```') && !line.trim().startsWith('````')) {
      // 切换代码块状态
      isInCodeBlock = !isInCodeBlock;
    }
    
    fixedLines.push(line);
  }
  
  // 如果最终状态是在代码块内，添加闭合标记
  if (isInCodeBlock) {
    fixedLines.push('```');
  }
  
  return fixedLines.join('\n');
};

// 生成错误卡片HTML
const createErrorCard = (errorType) => {
  let title = '内容解析错误';
  let message = '解析内容时遇到错误，可能包含未闭合的代码块或无效内容';
  
  if (errorType === 'unclosed-code-block') {
    title = '未闭合的代码块';
    message = '检测到未闭合的代码块标记(```)，可能导致内容无法正确渲染';
  }
  
  return `
    <div class="error-card bg-red-50 dark:bg-red-900/30 p-4 rounded-lg border border-red-200 dark:border-red-800/50 my-4">
      <h3 class="text-red-700 dark:text-red-300 font-medium">${title}</h3>
      <p class="text-red-600 dark:text-red-400 mt-1">${message}</p>
    </div>
  `;
};

// 初始化MarkdownIt实例 - 移动到这里，确保在所有函数之前定义
const md = new MarkdownIt({
  html: true,
  linkify: true,
  typographer: true,
  breaks: true,        // Convert '\n' in paragraphs into <br>
  indent: true,        // 保留缩进
  listIndent: '  ',    // 两个空格的缩进
  highlight: function (str, lang) {
    // 如果是novel_name类型的代码块，使用自定义渲染
    if (lang === 'novel_name') {
      return parseNovelBlock(str);
    }
    
    // 如果是novel_outline类型的代码块，使用自定义渲染
    if (lang === 'novel_outline') {
      return parseNovelOutlineBlock(str);
    }
    
    // 如果是novel_character类型的代码块，使用自定义渲染
    if (lang === 'novel_character') {
      return parseNovelCharacterBlock(str);
    }
    
    if (lang && hljs.getLanguage(lang)) {
      try {
        // Return only the highlighted content, wrapped in <code>
        return '<code class="hljs language-' + lang + '">' + 
               hljs.highlight(str, { language: lang, ignoreIllegals: true }).value +
               '</code>';
      } catch (__) {}
    }
    // For unhighlighted code or if lang is not found, wrap in <code> and escape
    return '<code class="hljs">' + md.utils.escapeHtml(str) + '</code>';
  }
});

// Custom rule for code blocks to wrap them in <pre>
const defaultRenderFence = md.renderer.rules.fence || function(tokens, idx, options, env, self) {
  return self.renderToken(tokens, idx, options);
};

md.renderer.rules.fence = (tokens, idx, options, env, self) => {
  const token = tokens[idx];
  const langName = token.info ? token.info.trim().split(/\s+/g)[0] : '';
  
  // 对novel_name类型进行特殊处理，直接返回解析结果，不包装在pre标签中
  if (langName === 'novel_name') {
    return md.options.highlight(token.content, langName);
  }
  
  // 对novel_outline类型进行特殊处理，直接返回解析结果，不包装在pre标签中
  if (langName === 'novel_outline') {
    return md.options.highlight(token.content, langName);
  }
  
  // 对novel_character类型进行特殊处理，直接返回解析结果，不包装在pre标签中
  if (langName === 'novel_character') {
    return md.options.highlight(token.content, langName);
  }
  
  const highlighted = md.options.highlight(token.content, langName) || md.utils.escapeHtml(token.content);
  
  if (highlighted.indexOf('<pre') === 0) {
    // if highlight function already returns <pre>, use it
    return highlighted;
  } 
  // else, wrap in <pre><code>, here we expect highlight to return just the <code> part or escaped html
  return  '<pre class="hljs">' + highlighted + '</pre>\n';
};

// 生成唯一ID
let novelCounter = 0;
// 调试节流变量：避免打印过多日志/事件
let lastOutlineEmitTime = 0;
let lastOutlineLogTime = 0;
let lastCharacterEmitTime = 0;
let lastCharacterLogTime = 0;
const generateNovelId = () => {
  return `novel-${Date.now()}-${novelCounter++}`;
};

// 自定义解析novel_name标记的函数
const parseNovelBlock = (content) => {
  // 解析novel_name代码块中的标题和描述
  // 保留完整标题，包括《》符号
  const titleMatch = content.match(/^#\s*(.*?)($|\n)/m);
  const descMatch = content.match(/^-\s*(.*?)($|\n)/m);
  
  const title = titleMatch ? titleMatch[1].trim() : '未命名小说';
  const description = descMatch ? descMatch[1].trim() : '暂无描述';
  
  // 如果描述超过100个字符则截断并添加省略号
  const truncatedDesc = description.length > 100 
    ? `${description.substring(0, 100)}...` 
    : description;
  
  // 生成唯一ID用于事件处理
  const novelId = generateNovelId();
  
  // 构建卡片HTML，整个卡片可点击，添加提示文本，支持暗色主题
  return `
    <div class="novel-card cursor-pointer bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 shadow-sm dark:shadow-md" data-novel-id="${novelId}" data-title="${encodeURIComponent(title)}" data-description="${encodeURIComponent(description)}">
      <h3 class="novel-card-title text-gray-800 dark:text-gray-200 border-indigo-500 dark:border-indigo-400">${title}</h3>
      <p class="novel-card-description text-gray-600 dark:text-gray-400" title="${description}">${truncatedDesc}</p>
      <div class="novel-card-hint">
        <span class="text-gray-500 dark:text-gray-400">点击卡片选择</span>
      </div>
    </div>
  `;
};

// 自定义解析novel_outline标记的函数
const parseNovelOutlineBlock = (content) => {
  // 检查内容是否完整（是否有结束标记）
  const isComplete = content.trim().endsWith('```') || !props.isStreaming;

  // 提取大纲内容（去掉代码块标记）
  const outlineContent = content.trim()
    .replace(/^```\s*novel_outline\s*/, '')
    .replace(/```\s*$/, '')
    .trim();
  
  // 节流：完整内容或距离上次发送 > 500ms 时才向父组件发送，避免过多事件
  const now = Date.now();
  if (outlineContent && (isComplete || now - lastOutlineEmitTime > 500)) {
    emit('outline-content', outlineContent);
    // 调试日志（最多每秒一次）
    if (now - lastOutlineLogTime > 1000) {
      lastOutlineLogTime = now;
    }
    lastOutlineEmitTime = now;
  }
  
  // 最小化占位卡片，根据完成状态显示不同样式
  return `<div class="novel-card bg-gray-100 dark:bg-gray-700 p-3 rounded-lg flex items-center justify-between">
    <h3 class="novel-card-title text-gray-800 dark:text-gray-200 m-0">小说大纲</h3>
    ${!isComplete ? 
      `<div class="loading-spinner w-5 h-5 border-2 border-t-transparent border-blue-500 dark:border-blue-400 rounded-full animate-spin"></div>` : 
      ''}
  </div>`;
};

// 自定义解析novel_character标记的函数
const parseNovelCharacterBlock = (content) => {
  const isComplete = content.trim().endsWith('```') || !props.isStreaming;
  
  const characterContent = content.trim()
    .replace(/^```\s*novel_character\s*/, '')
    .replace(/```\s*$/, '')
    .trim();

  if (characterContent) {
    let parsableString = characterContent;

    // 在流式传输中，我们尝试解析部分完整的JSON
    if (props.isStreaming && !isComplete) {
      if (parsableString.startsWith('[')) {
        const lastBraceIndex = parsableString.lastIndexOf('}');
        if (lastBraceIndex > -1) {
          // 截取到最后一个完整对象
          let tempString = parsableString.substring(0, lastBraceIndex + 1);
          // 移除可能存在的尾部逗号
          if (tempString.trim().endsWith(',')) {
            tempString = tempString.trim().slice(0, -1);
          }
          // 尝试闭合数组
          parsableString = tempString + ']';
        } else {
          // 还没有完整的对象
          parsableString = '';
        }
      } else {
        // 连数组的开头都不是，无法解析
        parsableString = '';
      }
    }

    if (parsableString) {
      try {
        const characterData = JSON.parse(parsableString);
        
        // 节流：完整内容或距离上次发送 > 800ms 时才向父组件发送
        const now = Date.now();
        if (Array.isArray(characterData) && characterData.length > 0 && (isComplete || now - lastCharacterEmitTime > 800)) {
           emit('character-content', characterData);
           lastCharacterEmitTime = now;
        }
      } catch (e) {
        // 如果在流式传输中解析失败，这是正常情况，不抛出错误
        /* 解析失败时静默处理，避免在控制台抛出错误 */
      }
    }
  }

  // 渲染占位卡片
  return `<div class="novel-card bg-gray-100 dark:bg-gray-700 p-3 rounded-lg flex items-center justify-between">
    <h3 class="novel-card-title text-gray-800 dark:text-gray-200 m-0">角色</h3>
    ${!isComplete ? 
      `<div class="loading-spinner w-5 h-5 border-2 border-t-transparent border-blue-500 dark:border-blue-400 rounded-full animate-spin"></div>` : 
      ''}
  </div>`;
};

// 处理小说选择事件
const handleNovelSelection = (event) => {
  // 检查是否点击了卡片或卡片内元素
  const card = event.target.closest('.novel-card');
  if (!card) return;
  
  // 获取小说数据
  const novelId = card.getAttribute('data-novel-id');
  if (!novelId) return;
  
  // 如果在流式输出中，只允许查看不允许选择
  if (props.isStreaming) {
    console.log('流式输出中，暂时无法选择小说');
    return;
  }
  
  // 提取小说信息
  const title = decodeURIComponent(card.getAttribute('data-title'));
  const description = decodeURIComponent(card.getAttribute('data-description'));
  
  // 移除所有卡片的选中状态
  document.querySelectorAll('.novel-card').forEach(c => {
    c.classList.remove('novel-card-selected');
  });
  
  // 添加当前卡片的选中状态
  card.classList.add('novel-card-selected');
  
  // 使用emit向父组件发送事件
  emit('novel-selected', { title, description });
};

// 处理大纲标签切换事件 - 允许在流式输出中切换标签
const handleOutlineTabs = (event) => {
  // 检查是否点击了标签按钮
  const tab = event.target.closest('.outline-tab');
  if (!tab) return;
  
  // 获取父元素（卡片）
  const card = tab.closest('.novel-outline-card');
  if (!card) return;
  
  // 获取目标标签ID
  const tabId = tab.getAttribute('data-tab');
  
  // 标记用户已手动交互
  userTabInteraction.value = true;
  
  // 保存当前激活的标签ID
  activeTab.value = tabId;
  
  // 移除所有标签的活跃状态
  card.querySelectorAll('.outline-tab').forEach(t => {
    t.classList.remove('active');
  });
  
  // 添加当前标签的活跃状态
  tab.classList.add('active');
  
  // 隐藏所有内容区域
  card.querySelectorAll('.outline-section').forEach(section => {
    section.style.display = 'none';
});

  // 显示对应的内容区域
  const targetSection = card.querySelector(`.${tabId}-section`);
  if (targetSection) {
    targetSection.style.display = 'block';
  }
};

// 处理大纲操作按钮点击事件
const handleOutlineActions = (event) => {
  // 检查是否点击了大纲操作按钮
  const actionBtn = event.target.closest('[data-action]');
  if (!actionBtn) return;
  
  const action = actionBtn.getAttribute('data-action');
  
  // 流式输出中禁止选择操作
  if (props.isStreaming && action === 'use-outline') {
    console.log('AI正在构建中，暂时无法选择大纲');
    return;
  }
  
  if (action === 'use-outline') {
    // 获取大纲卡片元素
    const outlineCard = actionBtn.closest('.novel-outline-card');
    
    // 移除所有大纲卡片的选中状态
    document.querySelectorAll('.novel-outline-card').forEach(card => {
      card.classList.remove('novel-outline-selected');
    });
    
    // 添加选中状态到当前大纲卡片
    if (outlineCard) {
      outlineCard.classList.add('novel-outline-selected');
    }
    
    // 触发outline-selected事件，表示这是使用该大纲的请求
    emit('outline-selected', { action: 'use-outline' });
  } 
};

// 处理角色操作事件
const handleCharacterActions = (event) => {
  // 检查是否点击了角色操作按钮
  const actionBtn = event.target.closest('[data-action]');
  if (!actionBtn) return;
  
  const action = actionBtn.getAttribute('data-action');
  
  // 流式输出中禁止选择操作
  if (props.isStreaming && action === 'use-all-characters') {
    console.log('AI正在构建中，暂时无法选择角色');
    return;
  }
  
  // 获取角色容器
  const characterContainer = actionBtn.closest('.novel-characters');
  if (!characterContainer) return;
  
  // 获取角色数据
  const characterBlockId = characterContainer.getAttribute('data-character-block-id');
  const characterJsonString = characterContainer.getAttribute('data-character-json');
  const characterCount = parseInt(characterContainer.getAttribute('data-character-count') || '0', 10);
  
  if (!characterJsonString) {
    console.error("角色数据未找到");
    return;
  }
  
  try {

    const characters = JSON.parse(decodeURIComponent(characterJsonString));
   
    if (characters.length === 0) {
      console.warn("解析出的角色列表为空");
      return;
    }
    
    if (action === 'use-all-characters') {
    
      // 高亮整个角色列表区域
      characterContainer.classList.add('characters-selected');
      
      // 如果有单个角色被选中，清除这些选中状态
      document.querySelectorAll('.character-card-selected').forEach(card => {
        card.classList.remove('character-card-selected');
      });
      
      // 触发角色选择事件，传递所有角色
      emit('character-selected', { 
        allCharacters: characters,
        timestamp: Date.now()
      });
    }
  } catch (error) {
    console.error('Failed to parse character data:', error);
  }
};

// 使用DiffDOM更新内容
const updateContent = (newContent) => {
  if (!contentRef.value) return;
  
  let contentToRender = newContent || '';
  let renderedHtml = '';
  
  // 检查是否有未闭合的代码块
  const hasUnclosed = hasUnclosedCodeBlocks(contentToRender);
  
  // 如果是历史记录或已完成的内容（非流式），且检测到未闭合代码块，显示错误卡片
  if (!props.isStreaming && hasUnclosed) {
    // 尝试修复内容
    const fixedContent = fixUnclosedCodeBlocks(contentToRender);
    
    // 渲染修复后的内容，但同时添加错误提示
    renderedHtml = md.render(fixedContent) + createErrorCard('unclosed-code-block');
  } else {
    // 正常渲染内容
    renderedHtml = md.render(contentToRender);
  }
  
  // 如果正在流式输出，添加禁用选择的样式
  if (props.isStreaming) {
    renderedHtml = `<div class="${props.isStreaming ? 'streaming-content' : ''}">${renderedHtml}</div>`;
  }
  
  if (isFirstRender) {
    // 首次渲染直接设置innerHTML
    contentRef.value.innerHTML = renderedHtml;
    isFirstRender = false;
    
    // 添加事件监听
    bindEvents();
  } else {
    // 使用DiffDOM进行增量更新
    // 创建临时容器
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = renderedHtml;
    
    // 计算差异并应用
    const diff = dd.diff(contentRef.value, tempDiv);
    dd.apply(contentRef.value, diff);
  }
};

// 绑定事件处理函数
const bindEvents = () => {
  if (!contentRef.value) return;
  
  // 移除旧事件处理程序
  contentRef.value.removeEventListener('click', handleNovelSelection);
  contentRef.value.removeEventListener('click', handleOutlineTabs);
  contentRef.value.removeEventListener('click', handleOutlineActions);
  contentRef.value.removeEventListener('click', handleCharacterActions);
  
  // 添加新的事件处理程序
  contentRef.value.addEventListener('click', handleNovelSelection);
  contentRef.value.addEventListener('click', handleOutlineTabs);
  contentRef.value.addEventListener('click', handleOutlineActions);
  contentRef.value.addEventListener('click', handleCharacterActions);
};

// 监听内容变化
watch(() => props.content, (newContent) => {
  if (newContent !== prevContent) {
    // 内容变化时重置为初始渲染状态
    if (prevContent === '') {
      isFirstRender = true;
      userTabInteraction.value = false;
    }
    
    updateContent(newContent);
    prevContent = newContent;
    
    // 只有在用户没有手动交互时才自动切换到最后一个选项卡
    if (!userTabInteraction.value) {
      // 延迟执行，确保DOM已更新
      setTimeout(() => {
        // 自动选择最后一个选项卡（如果存在大纲卡片）
        selectLastOutlineTab();
      }, 50);
    }
  }
}, { immediate: true });

// 选择大纲中的最后一个选项卡
const selectLastOutlineTab = () => {
  // 如果用户已经手动交互，则不自动切换
  if (userTabInteraction.value) return;
  
  if (!contentRef.value) return;
  
  // 获取所有大纲卡片
  const outlineCards = contentRef.value.querySelectorAll('.novel-outline-card');
  if (!outlineCards.length) return;
  
  // 处理每个大纲卡片
  outlineCards.forEach(card => {
    // 获取该卡片中所有的选项卡按钮
    const tabs = card.querySelectorAll('.outline-tab');
    if (!tabs.length) return;
    
    // 获取最后一个选项卡
    const lastTab = tabs[tabs.length - 1];
    
    // 触发点击最后一个选项卡
    if (lastTab) {
      // 移除所有选项卡的激活状态
      tabs.forEach(tab => tab.classList.remove('active'));
      
      // 添加激活状态到最后一个选项卡
      lastTab.classList.add('active');
      
      // 获取目标标签ID
      const tabId = lastTab.getAttribute('data-tab');
      
      // 保存当前激活的标签ID
      activeTab.value = tabId;
      
      // 隐藏所有内容区域
      card.querySelectorAll('.outline-section').forEach(section => {
        section.style.display = 'none';
      });
      
      // 显示对应的内容区域
      const targetSection = card.querySelector(`.${tabId}-section`);
      if (targetSection) {
        targetSection.style.display = 'block';
      }
    }
  });
};

onMounted(() => {
  if (props.content) {
    updateContent(props.content);
    // 添加延迟，确保DOM已渲染
    setTimeout(() => {
      // 只有在用户没有手动交互时才自动选择最后一个选项卡
      if (!userTabInteraction.value) {
        selectLastOutlineTab();
      }
    }, 100);
  }
});

// 组件卸载前清理事件监听器
onBeforeUnmount(() => {
  if (contentRef.value) {
    contentRef.value.removeEventListener('click', handleNovelSelection);
    contentRef.value.removeEventListener('click', handleOutlineTabs);
    contentRef.value.removeEventListener('click', handleOutlineActions);
    contentRef.value.removeEventListener('click', handleCharacterActions);
  }
});
</script>

<style>
/* Import a base markdown.css, assuming it will be created in the same directory */
@import '@/components/AI/chat/markdown.css';

/* 列表样式增强 - 关键样式移回全局范围 */
.markdown-body ul,
.markdown-body ol {
  padding-left: 2em;
  margin-bottom: 16px;
}

.markdown-body ul {
  list-style-type: disc;
}

.markdown-body ul ul {
  list-style-type: circle;
  margin-top: 0.25em;
}

.markdown-body ul ul ul {
  list-style-type: square;
  margin-top: 0.25em;
}

.markdown-body li {
  margin-bottom: 0.25em;
}

.markdown-body li + li {
  margin-top: 0.25em;
}

.markdown-body li > p {
  margin-top: 0.5em;
  margin-bottom: 0.5em;
}

.markdown-body li > ul, 
.markdown-body li > ol {
  margin-top: 0.25em;
  margin-bottom: 0.5em;
}

/* 小说卡片样式 */
.novel-card {
  margin: 1rem 0;
  border-radius: 0.75rem;
  overflow: hidden;
  box-shadow: 0 2px 5px rgba(0, 0, 0, 0.05);
  background-color: #ffffff;
  border: 1px solid #f0f0f0;
  padding: 1.25rem;
  transition: all 0.2s ease;
  max-width: 95%;
  position: relative;
}

/* 暗色模式下的小说卡片样式 */
.dark .novel-card {
  background-color: #1e293b; /* 深蓝灰色背景 */
  border-color: #334155;
  box-shadow: 0 2px 5px rgba(0, 0, 0, 0.2);
}

.novel-card:hover {
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.08);
  transform: translateY(-1px);
  border-color: #e0e0e0;
}

.dark .novel-card:hover {
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.15);
  border-color: #475569;
}

.novel-card-title {
  margin: 0 0 0.75rem 0;
  font-size: 1.15rem;
  font-weight: 600;
  color: #444444;
  line-height: 1.3;
  border-left: 3px solid #8b5cf6;
  padding-left: 0.75rem;
}

.dark .novel-card-title {
  color: #e2e8f0; /* 浅灰色文本 */
  border-left-color: #a78bfa; /* 浅紫色边框 */
}

.novel-card-description {
  margin: 0;
  color: #666666;
  font-size: 0.95rem;
  line-height: 1.5;
  padding-left: 1rem;
}

.dark .novel-card-description {
  color: #cbd5e1; /* 浅灰色文本 */
}

/* 小说卡片提示文本 */
.novel-card-hint {
  margin-top: 1rem;
  text-align: center;
  font-size: 0.8rem;
  color: #9ca3af;
  font-style: italic;
}

.dark .novel-card-hint {
  color: #94a3b8; /* 浅灰蓝色文本 */
}

/* 选中状态动画 */
@keyframes pulse {
  0% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.01);
  }
  100% {
    transform: scale(1);
  }
}

.novel-card-selected {
  border-color: #10b981 !important;
  box-shadow: 0 0 0 1px #10b981, 0 4px 8px rgba(16, 185, 129, 0.2) !important;
  animation: pulse 0.5s ease;
}

.novel-card-selected .novel-card-hint {
  color: #10b981;
  font-weight: 500;
}

.novel-card-selected .novel-card-hint span:after {
  content: " ✓";
}

/* 角色卡片选中样式 */
.character-card-selected {
  border-color: #10b981 !important;
  box-shadow: 0 0 0 1px #10b981, 0 4px 8px rgba(16, 185, 129, 0.2) !important;
  animation: pulse 0.5s ease;
}

.character-card-selected .character-header {
  background-color: #ecfdf5 !important;
}

.dark .character-card-selected .character-header {
  background-color: #064e3b !important;
}

.character-card-selected .character-action-btn {
  color: #10b981 !important;
  background-color: #d1fae5 !important;
  border-color: #a7f3d0 !important;
}

.dark .character-card-selected .character-action-btn {
  background-color: #065f46 !important;
  border-color: #047857 !important;
}

/* 整个角色列表选中样式 */
.characters-selected {
  border-color: #10b981 !important;
  box-shadow: 0 0 0 1px #10b981, 0 4px 8px rgba(16, 185, 129, 0.2) !important;
  animation: pulse 0.5s ease;
}

.characters-selected .characters-header {
  background-color: #ecfdf5 !important;
}

.dark .characters-selected .characters-header {
  background-color: #064e3b !important;
}

.characters-selected .character-action-btn[data-action="use-all-characters"] {
  color: #10b981 !important;
  background-color: #d1fae5 !important;
  border-color: #a7f3d0 !important;
}

.dark .characters-selected .character-action-btn[data-action="use-all-characters"] {
  background-color: #065f46 !important;
  border-color: #047857 !important;
}

/* 小说大纲卡片样式 */
.novel-outline-card {
  margin: 1.5rem 0;
  border-radius: 0.75rem;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  background-color: #ffffff;
  border: 1px solid #f0f0f0;
  max-width: 100%;
  position: relative;
  transition: all 0.2s ease;
}

/* 大纲卡片头部 */
.novel-outline-header {
  padding: 1rem 1.25rem;
  border-bottom: 1px solid #f0f0f0;
  background-color: #fafafa;
}

.novel-outline-title {
  margin: 0 0 0.75rem 0;
  font-size: 1.15rem;
  font-weight: 600;
  color: #444444;
  border-left: 3px solid #8b5cf6;
  padding-left: 0.75rem;
}

/* 大纲标签导航栏 */
.novel-outline-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.outline-tab {
  padding: 0.35rem 0.75rem;
  font-size: 0.85rem;
  font-weight: 500;
  color: #666666;
  background: #f5f5f5;
  border: 1px solid #e8e8e8;
  border-radius: 0.5rem;
  cursor: pointer;
  transition: all 0.2s ease;
}

.outline-tab:hover {
  background: #efefef;
  color: #555555;
}

.outline-tab.active {
  color: #8b5cf6;
  background: #f5f0ff;
  border-color: #d4c5fa;
}

/* 大纲内容区域 */
.novel-outline-content {
  padding: 1.25rem;
  overflow-y: auto;
  max-height: 400px;
}

.outline-section {
  animation: fadeIn 0.3s ease;
}

.outline-section h4 {
  margin-top: 1rem;
  margin-bottom: 0.5rem;
  font-size: 1.05rem;
  font-weight: 600;
  color: #333333;
}

.outline-section ul {
  padding-left: 1.25rem;
  margin: 0.5rem 0;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(5px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* 暗色模式卡片样式 */
.dark .novel-outline-card {
  background-color: #252525;
  border-color: #333333;
  box-shadow: 0 2px 5px rgba(0, 0, 0, 0.2);
}

.dark .novel-outline-header {
  background-color: #2a2a2a;
  border-bottom-color: #333333;
}

.dark .novel-outline-title {
  color: #e0e0e0;
  border-left-color: #9333ea;
}

.dark .outline-tab {
  background: #333333;
  border-color: #444444;
  color: #b0b0b0;
}

.dark .outline-tab:hover {
  background: #3a3a3a;
  color: #d0d0d0;
}

.dark .outline-tab.active {
  color: #c4b5fd;
  background: #3b3151;
  border-color: #6d4aaa;
}

.dark .outline-section h4 {
  color: #d0d0d0;
}

.dark .novel-card-selected {
  border-color: #059669 !important;
  box-shadow: 0 0 0 1px #059669, 0 4px 8px rgba(5, 150, 105, 0.2) !important;
}

.dark .novel-card-selected .novel-card-hint {
  color: #10b981;
}

/* 暗色模式按钮样式 */
.dark .novel-select-btn {
  background-color: #7c3aed;
}

.dark .novel-select-btn:hover {
  background-color: #6d28d9;
}

/* 信息按钮激活样式 */
.novel-info-active {
  background-color: #10b981 !important; /* 绿色背景 */
  color: white !important;
  border-color: #059669 !important;
  animation: pulse 0.5s ease;
}

.novel-info-active span {
  color: white !important;
}

/* 角色卡片样式 */
.novel-characters {
  margin: 1.5rem 0;
  border-radius: 0.75rem;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  background-color: #ffffff;
  border: 1px solid #f0f0f0;
  max-width: 100%;
  position: relative;
  height: 600px; /* 固定总高度 */
  display: flex;
  flex-direction: column;
}

.characters-header {
  padding: 1rem 1.25rem;
  border-bottom: 1px solid #f0f0f0;
  background-color: #fafafa;
}

.dark .characters-header {
  background-color: #1e293b; /* 深蓝灰色背景 */
  border-bottom-color: #334155;
}

.characters-title {
  font-size: 1.15rem;
  font-weight: 600;
  color: #444444;
  border-left: 3px solid #8b5cf6;
  padding-left: 0.75rem;
}

.dark .characters-title {
  color: #e2e8f0; /* 浅灰色文本 */
  border-left-color: #a78bfa; /* 浅紫色边框 */
}

.characters-container {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 1rem;
  overflow-y: auto; /* 让内容区域滚动 */
  max-height: 500px;
}

.character-card {
  border-radius: 0.5rem;
  border: 1px solid #f0f0f0;
  overflow: hidden;
  background-color: #ffffff;
  transition: all 0.2s ease;
  flex-shrink: 0; /* 防止卡片被压缩 */
}

.character-card:hover {
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.08);
  transform: translateY(-1px);
}

.character-header {
  padding: 0.75rem;
  background-color: #f5f0ff;
  border-bottom: 1px solid #f0f0f0;
}

.character-name {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
  color: #8b5cf6;
}

.character-attributes {
  padding: 0.75rem;
}

.character-attribute {
  margin-bottom: 0.5rem;
  display: grid;
  grid-template-columns: 80px 1fr;
  gap: 0.5rem;
}

.attribute-key {
  font-weight: 600;
  color: #4b5563;
  font-size: 0.85rem;
}

.attribute-value {
  color: #1f2937;
  font-size: 0.85rem;
  line-height: 1.4;
}

.error-message {
  padding: 1rem;
  color: #ef4444;
  border: 1px solid #fca5a5;
  border-radius: 0.5rem;
  background-color: #fee2e2;
  margin: 1rem 0;
}

/* 加载提示样式 */
.loading-message {
  padding: 1.5rem;
  color: #666;
  border: 1px solid #e5e7eb;
  border-radius: 0.5rem;
  background-color: #f9fafb;
  margin: 1rem 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
}

.loading-text {
  font-size: 0.95rem;
  color: #6b7280;
  text-align: center;
}

.loading-spinner {
  width: 24px;
  height: 24px;
  border: 3px solid #e5e7eb;
  border-top-color: #8b5cf6;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

/* 暗色模式角色卡片样式 */
.dark .novel-characters {
  background-color: #252525;
  border-color: #333333;
  box-shadow: 0 2px 5px rgba(0, 0, 0, 0.2);
}

.dark .characters-title {
  background-color: #2a2a2a;
  border-bottom-color: #333333;
  color: #e0e0e0;
  border-left-color: #9333ea;
}

.dark .character-card {
  border-color: #333333;
  background-color: #252525;
}

.dark .character-header {
  background-color: #3b3151;
  border-bottom-color: #333333;
}

.dark .character-name {
  color: #c4b5fd;
}

.dark .attribute-key {
  color: #9ca3af;
}

.dark .attribute-value {
  color: #d1d5db;
}

.dark .error-message {
  color: #f87171;
  border-color: #7f1d1d;
  background-color: #451a1a;
}

/* 暗色模式加载提示样式 */
.dark .loading-message {
  background-color: #1f2937;
  border-color: #374151;
  color: #9ca3af;
}

.dark .loading-text {
  color: #9ca3af;
}

.dark .loading-spinner {
  border-color: #374151;
  border-top-color: #8b5cf6;
}

/* 大纲操作按钮 */
.outline-action-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 6px;
  background-color: #f5f5f5;
  border: 1px solid #e0e0e0;
  cursor: pointer;
  color: #666;
  transition: all 0.2s ease;
}

.outline-action-btn:hover {
  background-color: #e8e8e8;
  color: #333;
}

.dark .outline-action-btn {
  background-color: #333;
  border-color: #444;
  color: #aaa;
}

.dark .outline-action-btn:hover {
  background-color: #3a3a3a;
  color: #ddd;
}

/* 角色操作按钮 */
.character-action-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 6px;
  background-color: #f5f5f5;
  border: 1px solid #e0e0e0;
  cursor: pointer;
  color: #666;
  transition: all 0.2s ease;
}

.character-action-btn:hover {
  background-color: #e8e8e8;
  color: #333;
}

.dark .character-action-btn {
  background-color: #333;
  border-color: #444;
  color: #aaa;
}

.dark .character-action-btn:hover {
  background-color: #3a3a3a;
  color: #ddd;
}

/* 角色选择按钮样式 */
.character-select-btn {
  padding: 3px 8px;
  font-size: 0.85rem;
  font-weight: 500;
  color: #666666;
  background: #f5f5f5;
  border: 1px solid #e0e0e0;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.character-select-btn:hover {
  background-color: #e8e8e8;
  color: #333333;
}

.dark .character-select-btn {
  background-color: #333333;
  border-color: #444444;
  color: #aaaaaa;
}

.dark .character-select-btn:hover {
  background-color: #3a3a3a;
  color: #dddddd;
}

/* 大纲选择按钮样式 */
.outline-select-btn {
  padding: 3px 8px;
  font-size: 0.85rem;
  font-weight: 500;
  color: #666666;
  background: #f5f5f5;
  border: 1px solid #e0e0e0;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.outline-select-btn:hover {
  background-color: #e8e8e8;
  color: #333333;
}

.dark .outline-select-btn {
  background-color: #333333;
  border-color: #444444;
  color: #aaaaaa;
}

.dark .outline-select-btn:hover {
  background-color: #3a3a3a;
  color: #dddddd;
}

/* 整个角色列表选中样式 */
.characters-selected .character-select-btn {
  background-color: #10b981 !important;
  color: white !important;
  border-color: #059669 !important;
}

.dark .characters-selected .character-select-btn {
  background-color: #065f46 !important;
  border-color: #047857 !important;
}

/* 大纲选中状态样式 */
.novel-outline-selected {
  border-color: #10b981 !important;
  box-shadow: 0 0 0 1px #10b981, 0 4px 8px rgba(16, 185, 129, 0.2) !important;
  animation: pulse 0.5s ease;
}

.novel-outline-selected .novel-outline-header {
  background-color: #ecfdf5 !important;
}

.novel-outline-selected .outline-select-btn {
  background-color: #10b981 !important;
  color: white !important;
  border-color: #059669 !important;
}

.dark .novel-outline-selected {
  border-color: #059669 !important;
  box-shadow: 0 0 0 1px #059669, 0 4px 8px rgba(5, 150, 105, 0.2) !important;
}

.dark .novel-outline-selected .novel-outline-header {
  background-color: #064e3b !important;
}

.dark .novel-outline-selected .outline-select-btn {
  background-color: #065f46 !important;
  border-color: #047857 !important;
  color: white !important;
}

/* 流式输出状态的样式 */
.streaming-content .novel-card,
.streaming-content .novel-outline-card,
.streaming-content .novel-characters {
  position: relative;
}

/* 删除"AI正在努力构建中..."提示 */
/* .streaming-content .novel-card::after,
.streaming-content .novel-outline-card::after,
.streaming-content .novel-characters::after {
  content: "AI正在努力构建中...";
  position: absolute;
  top: 0;
  right: 0;
  background-color: rgba(59, 130, 246, 0.7);
  color: white;
  padding: 4px 10px;
  border-radius: 0 0.75rem 0 0.75rem;
  font-size: 12px;
  font-weight: 500;
  z-index: 10;
  box-shadow: 0 1px 3px rgba(0,0,0,0.1);
} */

/* 仅禁用选择按钮的点击 */
.streaming-content .outline-select-btn,
.streaming-content .character-select-btn,
.streaming-content .novel-card-hint {
  opacity: 0.6;
  cursor: not-allowed;
}

/* 暗黑模式下的调整 */
.dark .streaming-content .novel-card::after,
.dark .streaming-content .novel-outline-card::after,
.dark .streaming-content .novel-characters::after {
  background-color: rgba(79, 70, 229, 0.7); /* 深色模式下的深蓝色 */
  box-shadow: 0 1px 3px rgba(0,0,0,0.3);
}

/* 禁用按钮时的鼠标悬停提示 */
.streaming-content .outline-select-btn:hover::before,
.streaming-content .character-select-btn:hover::before,
.streaming-content .novel-card:hover::before {
  content: "AI正在构建中，请稍后再试";
  position: absolute;
  bottom: 120%;
  left: 50%;
  transform: translateX(-50%);
  white-space: nowrap;
  background-color: rgba(0, 0, 0, 0.7);
  color: white;
  padding: 5px 10px;
  border-radius: 4px;
  font-size: 12px;
  z-index: 20;
  pointer-events: none;
}

/* 添加小箭头 */
.streaming-content .outline-select-btn:hover::after,
.streaming-content .character-select-btn:hover::after,
.streaming-content .novel-card:hover::after {
  content: "";
  position: absolute;
  top: -8px;
  left: 50%;
  transform: translateX(-50%);
  border-left: 6px solid transparent;
  border-right: 6px solid transparent;
  border-top: 6px solid rgba(0, 0, 0, 0.7);
  z-index: 21;
  pointer-events: none;
}
</style>

<style scoped>
/* 代码块基本样式 */
:deep(.markdown-body .hljs) {
  display: block;
  overflow-x: auto;
  padding: 1em;
  border-radius: 0.5em;
  font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
  font-size: 0.9em;
  line-height: 1.6;
}

:deep(.markdown-body pre.hljs) {
  margin: 1em 0;
  background-color: #f8f8f8;
  border: 1px solid #e8e8e8;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
  position: relative;
}

:deep(.markdown-body pre) {
  background-color: #f8f8f8 !important;
  border-radius: 6px;
  padding: 16px;
  overflow: auto;
}

:deep(.markdown-body code) {
  font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
}

/* 代码块语言标签 */
:deep(.markdown-body pre.hljs::before) {
  content: attr(data-lang);
  font-size: 0.75em;
  position: absolute;
  top: 0.5em;
  right: 1em;
  color: #999;
  background-color: #f8f8f8;
  padding: 0.2em 0.5em;
  border-radius: 0.3em;
}

/* 暗色模式覆盖 */
:deep(.dark .markdown-body pre.hljs) {
  background-color: #1a1a1a !important;
  border-color: #444;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
}

:deep(.dark .markdown-body pre code) {
  color: #e0e0e0 !important;
}

:deep(.dark .markdown-body pre) {
  background-color: #1a1a1a !important;
}

:deep(.dark .markdown-body pre.hljs::before) {
  background-color: #1a1a1a;
  color: #aaa;
}

:deep(.dark .markdown-body code:not(pre code)) {
  background-color: #2d2d2d;
  color: #e0e0e0;
}

/* 暗色模式下使用自定义的highlight.js主题覆盖 */
:deep(.dark .hljs) {
  display: block;
  overflow-x: auto;
  color: #abb2bf;
  background: #282c34;
}
</style>