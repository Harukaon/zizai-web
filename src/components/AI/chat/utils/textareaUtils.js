import $ from 'jquery'
import 'jquery.caret'

/**
 * 获取textarea元素
 * @returns {HTMLTextAreaElement} 文本输入区域元素
 */
export const getTextarea = () => {
  try {
    // 优先使用预先缓存的真实 textarea 元素
    if (window._realTextarea instanceof HTMLTextAreaElement) {
      console.log('使用预先缓存的真实 textarea 元素');
      return window._realTextarea;
    }
    
    // 使用全局注册的 textareaRef
    const textareaRef = window._textareaRef;
    if (!textareaRef?.value) {
      console.warn('找不到 textareaRef 或 textareaRef.value 为空');
      
      // 尝试所有可能的选择器
      const selectors = [
        '.chat-textarea textarea',
        'textarea.chat-textarea',
        '.ant-input-textarea textarea',
        '.ant-textarea',
        'textarea'
      ];
      
      // 尝试通过所有可能的选择器查找
      for (const selector of selectors) {
        const domTextarea = document.querySelector(selector);
        if (domTextarea) {
          console.log(`通过选择器 ${selector} 找到 textarea:`, domTextarea);
          // 缓存这个元素供后续使用
          window._realTextarea = domTextarea;
          return domTextarea;
        }
      }
      
      console.error('所有选择器都无法找到 textarea 元素');
      return null;
    }
    
    // 如果有 textareaRef，通过缓存的引用获取
    console.log('textareaRef.value 类型:', textareaRef.value?.constructor?.name || typeof textareaRef.value);
    
    // 灵活处理不同类型的组件引用
    let potentialTextarea = null;
    
    // Ant Design Vue 特殊处理
    if (textareaRef.value?.input) {
      potentialTextarea = textareaRef.value.input;
      console.log('从 input 属性找到 textarea');
    } else if (textareaRef.value?.resizableTextArea?.textArea) {
      potentialTextarea = textareaRef.value.resizableTextArea.textArea;
      console.log('从 resizableTextArea.textArea 属性找到 textarea');
    } else if (textareaRef.value?.textarea) {
      potentialTextarea = textareaRef.value.textarea;
      console.log('从 textarea 属性找到 textarea');
    } else if (textareaRef.value?.$el) {
      // 处理 Vue 组件的 $el
      if (textareaRef.value.$el instanceof HTMLTextAreaElement) {
        potentialTextarea = textareaRef.value.$el;
        console.log('$el 本身就是 textarea 元素');
      } else {
        // 尝试从 $el 中查找
        potentialTextarea = textareaRef.value.$el.querySelector('textarea');
        console.log('从 $el 中查找到 textarea:', !!potentialTextarea);
      }
    } else if (textareaRef.value instanceof HTMLTextAreaElement) {
      // 直接是 DOM 元素
      potentialTextarea = textareaRef.value;
      console.log('textareaRef.value 直接是 textarea 元素');
    }
    
    // 如果找到了元素，缓存并返回
    if (potentialTextarea instanceof HTMLTextAreaElement) {
      window._realTextarea = potentialTextarea;
      return potentialTextarea;
    }
    
    // 如果还是找不到，再次通过 DOM 查找
    console.warn('从引用中找不到 textarea，尝试通过DOM查找');
    const domTextarea = document.querySelector('.chat-textarea textarea') || 
                      document.querySelector('.ant-input-textarea textarea') || 
                      document.querySelector('textarea');
    
    if (domTextarea) {
      window._realTextarea = domTextarea;
      console.log('最终通过 DOM 查找到 textarea 元素');
      return domTextarea;
    }
    
    console.error('无法找到任何 textarea 元素');
    return null;
  } catch (error) {
    console.error('获取 textarea 元素出错:', error);
    return null;
  }
}

/**
 * 获取jQuery包装的textarea元素
 * @returns {jQuery} jQuery包装的元素
 */
export const getJQueryTextarea = () => {
  const textarea = getTextarea();
  if (!textarea) {
    console.warn('未找到textarea元素');
    return null;
  }
  // 使用jQuery包装元素
  const $textarea = $(textarea);
  console.log('获取jQuery包装的textarea:', $textarea.length > 0);
  return $textarea;
}
