import { ref, nextTick } from 'vue'

/**
 * @提及功能组件
 * 处理输入框中的@符号触发的提及功能
 */
export function useMention(options = {}) { // 获取外部传入的参数
  const { 
    message, 
    selectedMentions,
    batchMentions,
    chatStore,
    editor,
    editorStore, // 添加 editorStore
    dynamicMenuData,
    getTextarea,
    getJQueryTextarea,
    checkUnindexedChapter,
    textareaRef,
    indexStore,
    filteredMenuItems,
    // 下面这些状态变量必须从 options 中获取，而不是重新创建
    popoverVisible,
    currentMention,
    lastAtPos,
    activeIndex,
    menuPath,
    popoverRef
  } = options
  
  // 分离出检查@提及的逻辑
  const checkAtMention = (pos, text) => {
    try {
      console.log('执行 checkAtMention，当前文本:', text, '光标位置:', pos);
      
      // 如果文本为空或光标位置无效，直接返回
      if (!text || pos === undefined || pos <= 0) {
        console.log('文本为空或光标位置无效');
        return;
      }
      
      // 在光标位置前查找最后一个@符号
      const atPos = text.lastIndexOf('@', pos - 1);
      console.log('查找到@符号位置:', atPos);
      
      // 判断@符号是否有效：
      // 1. @符号必须存在
      // 2. @符号之前是空格或换行符或在文本开头
      // 3. @符号之后到光标之间不能有空格
      const isValidAtSymbol = atPos !== -1 && 
                             (atPos === 0 || text[atPos-1] === ' ' || text[atPos-1] === '\n') && 
                             !text.substring(atPos + 1, pos).includes(' ');
      
      console.log('@符号是否有效:', isValidAtSymbol);
      
      if (isValidAtSymbol) {
        // 发现有效的 @ 符号
        const newMention = text.substring(atPos + 1, pos);
        currentMention.value = newMention;
        lastAtPos.value = atPos;
        menuPath.value = [];
        
        // 重置 activeIndex
        if (filteredMenuItems.value && filteredMenuItems.value.length > 0) {
          activeIndex.value = 0;
        }
        
        console.log('检测到@提及:', {
          atPos,
          currentMention: currentMention.value,
          lastAtPos: lastAtPos.value,
          menuItems: filteredMenuItems.value?.length || 0
        });
        
        // 显示弹出框
        popoverVisible.value = true;
        
        // 强化更新弹出框位置
        nextTick(() => {
          if (popoverRef.value && typeof popoverRef.value.updatePopper === 'function') {
            setTimeout(() => {
              try {
                popoverRef.value.updatePopper();
                console.log('更新弹出框位置成功');
              } catch (e) {
                console.error('更新弹出框位置失败:', e);
              }
            }, 50);
          }
        });
      } else if (popoverVisible.value) {
        // 如果当前没有有效的 @ 符号，但弹出框可见，则隐藏弹出框
        console.log('隐藏弹出框，因为无有效@提及');
        popoverVisible.value = false;
        currentMention.value = '';
        lastAtPos.value = -1;
      }
    } catch (error) {
      console.error('checkAtMention 函数发生错误:', error);
      // 出错时隐藏弹出框
      popoverVisible.value = false;
    }
  }
  
  // 处理文本框输入
  const handleInput = () => {
    try {
      // 输入的文本
      const text = message.value;
      if (!text) {
        // 文本为空时不需要检查
        hidePopover();
        return;
      }
      
      let pos = -1;
      
      // 尝试使用 jQuery 获取光标位置
      try {
        const $textarea = getJQueryTextarea();
        if ($textarea && typeof $textarea.caret === 'function') {
          pos = $textarea.caret('pos');
          console.log('使用 jQuery.caret 获取光标位置成功:', pos);
        }
      } catch (err) {
        console.warn('使用 jQuery 获取光标位置失败:', err);
      }
      
      // 如果还是无法获取光标位置，使用备用方案
      if (pos === -1) {
        // 当无法获取光标位置时，假设在文本结尾
        pos = text.length;
        console.log('使用文本长度作为光标位置:', pos);
      }
      
      console.log('当前输入状态:', { 
        pos, 
        textLength: text.length, 
        lastChar: pos > 0 ? text[pos-1] : '',
        // 增加显示最近输入的文本，便于调试
        recentText: pos > 10 ? text.substring(pos-10, pos) : text.substring(0, pos)
      });
      
      // 检查当前位置的前一个字符是否为@
      if (pos > 0 && text[pos-1] === '@') {
        console.log('检测到@符号输入');
        checkAtMention(pos, text);
      } else {
        // 检查是否是在已有的@提及中继续输入
        checkAtMention(pos, text);
      }
      
      // 确保有@符号并且有菜单项时，强制显示弹出框
      const hasValidAtMention = text.includes('@') && 
                             currentMention.value && 
                             filteredMenuItems.value && 
                             filteredMenuItems.value.length > 0;
                             
      if (hasValidAtMention && !popoverVisible.value) {
        console.log('强制显示弹出框');
        popoverVisible.value = true;
      }
    } catch (error) {
      console.error('处理输入时出错:', error);
      // 出错时确保弹出框隐藏
      hidePopover();
    }
  }
  
  // 定时检查@提及的引用状态
  const checkMentionState = (pos, text) => {
    try {
      if (pos > 0 && text) {
        checkAtMention(pos, text);
      }
    } catch (error) {
      console.error('定时检查@提及出错:', error);
    }
  }
  
  // 在提及输入完成后延迟检查
  const delayedCheckMention = (pos, text) => {
    setTimeout(() => checkMentionState(pos, text), 100);
  }
  
  // 返回上级菜单
  const goBack = () => {
    if (menuPath.value.length > 0) {
      menuPath.value.pop()
      activeIndex.value = 0
    }
  }
  
  // 隐藏弹出框
  const hidePopover = () => {
    popoverVisible.value = false
    currentMention.value = ''
    lastAtPos.value = -1
  }
  
  // 处理全局点击事件
  const handleGlobalClick = (e) => {
    // 判断点击是否在弹出框外部
    if (popoverVisible.value) {
      // 如果点击的是弹出框内部元素，不处理
      if (e.target.closest('.mention-popover')) {
        return
      }
      // 如果点击的不是输入框，则隐藏弹出框
      hidePopover()
    }
  }
  
  // 插入提及内容到文本
  const insertMention = (item) => {
    try {
      if (lastAtPos.value === -1) {
        console.warn('插入提及时无法找到@符号位置')
        return
      }
      
      console.log('开始插入提及:', item)
      
      const $textarea = getJQueryTextarea()
      if (!$textarea) {
        console.error('插入提及时无法找到文本区')
        return
      }
      
      const pos = $textarea.caret('pos')
      const textarea = getTextarea()
      const displayText = item.title || item.name
      
      console.log('插入提及数据:', {
        lastAtPos: lastAtPos.value,
        cursorPos: pos,
        displayText
      })
      
      // 添加到选中提及数组，增强章节的显示信息
      const mentionData = {
        id: item.id,
        text: displayText,
        type: item.data?.type || (item.id?.startsWith('chapter') ? 'chapter' : 'character'),
        originalItem: item,
        // 添加额外显示信息，帮助区分重名章节
        displayExtra: item.data?.type === 'chapter' && item.indexed === false ? '(未索引)' : ''
      }
      
      console.log('创建的提及数据:', mentionData)
      
      // 检查是否已存在相同的提及
      const existingIndex = selectedMentions.value.findIndex(m => 
        m.id === mentionData.id && m.type === mentionData.type
      )
      
      if (existingIndex === -1) {
        console.log('添加新提及到列表')
        selectedMentions.value.push(mentionData)
      } else {
        console.log('提及已存在于列表中')
      }
      
      // 更新输入框文本
      const newText = 
        message.value.substring(0, lastAtPos.value) + 
        '@' + displayText + ' ' + 
        message.value.substring(pos)
      
      console.log('更新输入框文本:', {
        oldLength: message.value.length,
        newLength: newText.length,
        startPos: lastAtPos.value
      })
      
      chatStore.setInputMessage(newText)
      
      // 设置光标位置到新插入的提及后面
      nextTick(() => {
        try {
          const newCursorPos = lastAtPos.value + displayText.length + 2 // @ + 文本 + 空格
          console.log('设置光标到新位置:', newCursorPos)
          
          $textarea.caret('pos', newCursorPos)
          textarea?.focus()
          
          // 隐藏弹出框
          hidePopover()
        } catch (e) {
          console.error('设置光标位置时出错:', e)
        }
      })
      
      // 检查未索引章节
      checkUnindexedChapter()
    } catch (error) {
      console.error('插入提及时出错:', error)
    }
  }
  
  // 选择菜单项
  const selectMenuItem = (item) => {
    try {
    
    // 处理批量引用
    if (item.data?.type === 'batch') {
      console.log('选择了批量引用项:', item.data.subtype)
      // 调用批量引用处理函数
      handleBatchReference(item)
      return
    }
    
    // 处理有子菜单的情况
    if (item.children && item.children.length > 0) {
      console.log('选择了包含子菜单的项:', item.title || item.name)
      menuPath.value.push({
        id: item.id,
        title: item.title || item.name
      })
      activeIndex.value = 0
      return
    }
    
    // 直接插入提及
    insertMention(item)
  } catch (error) {
    console.error('处理选择菜单项时出错:', error)
  }
}

// 处理批量引用
const handleBatchReference = (item) => {
  try {
    console.log('开始处理批量引用:', item)
    const { subtype, title } = item.data || {}
    
    if (!subtype || !title) {
      console.error('批量引用数据不完整:', item)
      hidePopover()
      return
    }
    
    // 检查是否已存在相同类型的批量引用
    const existingBatchIndex = batchMentions.value.findIndex(b => b.subtype === subtype)
    if (existingBatchIndex >= 0) {
      console.log('已存在相同类型的批量引用:', subtype)
      // 已存在，不重复添加
      hidePopover()
      return
    }
    
    // 收集要批量引用的项
    let items = []
    let count = 0
    
    if (subtype === 'chapters') {
      const chapters = editorStore?.referenceIndices?.chapterIndices || []
      count = chapters.length
      items = chapters.map(chapter => ({
        type: 'chapter',
        chapterId: chapter.chapterId,
        novelId: chapter.novelId,
        title: chapter.title
      }))
    } else if (subtype === 'characters') {
      const characters = editorStore?.characters || []
      count = characters.length
      items = characters.map(character => ({
        type: 'character',
        characterId: character.characterId,
        name: character.name
      }))
    }
    
    console.log('收集到批量引用项:', { count, subtype })
    
    // 添加批量引用
    if (count > 0) {
      batchMentions.value.push({
        subtype,
        title,
        count,
        items
      })
      
      // 移除已经单独添加的相关引用
      if (subtype === 'chapters') {
        selectedMentions.value = selectedMentions.value.filter(mention => mention.type !== 'chapter')
      } else if (subtype === 'characters') {
        selectedMentions.value = selectedMentions.value.filter(mention => mention.type !== 'character')
      }
    }
    
    hidePopover()
  } catch (error) {
    console.error('处理批量引用时出错:', error)
    hidePopover()
  }
}

// 滚动当前选中项到可视区域
  const scrollActiveItemIntoView = () => {
    nextTick(() => {
      const popperEl = popoverRef.value?.popperRef?.contentRef
      if (!popperEl) return
      
      const listEl = popperEl.querySelector('.mention-list')
      const activeItemEl = popperEl.querySelector('.menu-item.active')
      
      if (listEl && activeItemEl) {
        // 获取容器和当前选中项的位置信息
        const containerRect = listEl.getBoundingClientRect()
        const activeItemRect = activeItemEl.getBoundingClientRect()
        
        // 检查当前选中项是否在可视区域内
        const isInView = (
          activeItemRect.top >= containerRect.top &&
          activeItemRect.bottom <= containerRect.bottom
        )
        
        // 如果不在可视区域，则滚动到可见位置
        if (!isInView) {
          // 如果在可视区域上方，滚动到顶部
          if (activeItemRect.top < containerRect.top) {
            listEl.scrollTop -= (containerRect.top - activeItemRect.top + 5)
          } 
          // 如果在可视区域下方，滚动到底部
          else if (activeItemRect.bottom > containerRect.bottom) {
            listEl.scrollTop += (activeItemRect.bottom - containerRect.bottom + 5)
          }
        }
      }
    })
  }
  
  // 添加一个监听输入事件的处理程序
  const handleCompositionEnd = () => {
    // 输入法输入完成后，检查是否有@提及
    const textarea = getTextarea(textareaRef)
    if (!textarea) return
    
    const pos = textarea.selectionStart
    const text = message.value
    
    // 检查是否输入了@符号
    checkAtMention(pos, text)
  }
  
  // 监听键盘事件，特别处理@字符
  const handleKeydown = (e, props, emit, handleSend) => {
    // 支持Escape键取消编辑
    if (e.key === 'Escape' && props?.isEditing) {
      emit?.('cancel-edit')
      // 清空输入框消息
      chatStore.clearInputMessage()
      e.preventDefault()
      return
    }
    
    // 如果是enter且没有弹出框，则发送消息
    if (e.key === 'Enter' && !e.shiftKey && !popoverVisible.value) {
      handleSend()
      e.preventDefault()
      return
    }
    
    // 特别处理@字符输入 - 检测到@符号时强制结束输入状态
    if (e.key === '@' && indexStore.isMobile) {
      const textarea = getTextarea(textareaRef)
      if (textarea && textarea.isComposing) {
        // 在输入法状态时输入@，强制结束输入法状态
        textarea.blur()
        setTimeout(() => {
          textarea.focus()
        }, 10)
      }
    }
    
    // 如果弹出框不可见，不需要处理方向键和回车键
    if (!popoverVisible.value) return
    
    // 处理方向键和回车键
    switch (e.key) {
      case 'Escape':
        hidePopover()
        e.preventDefault()
        break
      case 'ArrowDown':
        if (filteredMenuItems.value.length > 0) {
          activeIndex.value = (activeIndex.value + 1) % filteredMenuItems.value.length
          scrollActiveItemIntoView()
          e.preventDefault()
        }
        break
      case 'ArrowUp':
        if (filteredMenuItems.value.length > 0) {
          activeIndex.value = (activeIndex.value - 1 + filteredMenuItems.value.length) % filteredMenuItems.value.length
          scrollActiveItemIntoView()
          e.preventDefault()
        }
        break
      case 'Enter':
        if (filteredMenuItems.value.length > 0) {
          const item = filteredMenuItems.value[activeIndex.value]
          selectMenuItem(item)
          e.preventDefault()
        } else {
          // 如果没有匹配项，按回车关闭弹窗
          hidePopover()
        }
        break
    }
  }
  
  // 处理菜单点击事件
  const handleMenuClick = (item) => {
    closePopover()
    
    // 根据点击的类型添加不同的提及
    if (item.type === 'character') {
      addCharacterMention(item.data)
    } else if (item.type === 'chapter') {
      addChapterMention(item.data)
    }
  }
  
  return {
    // 状态
    popoverVisible,
    currentMention,
    lastAtPos,
    activeIndex,
    menuPath,
    popoverRef,
    
    // 方法
    checkAtMention,
    handleInput,
    goBack,
    hidePopover,
    handleGlobalClick,
    insertMention,
    selectMenuItem,
    scrollActiveItemIntoView,
    handleCompositionEnd,
    handleKeydown,
    handleBatchReference // 添加批量引用处理函数
  }
}
