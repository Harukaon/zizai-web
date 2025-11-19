import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { chapterAPI } from '@/api/chapter'
import { novelAPI } from '@/api/novel'
import { characterAPI } from '@/api/character'
import { message } from 'ant-design-vue'
import { debounce } from 'lodash-es'

export const useEditorStore = defineStore('editor', () => {
  // 状态定义
  const novel = ref(null)                  // 当前小说信息
  const novelId = ref(null)                // 当前小说ID
  const chapters = ref([])                 // 章节列表
  const currentChapter = ref(null)         // 当前选中的章节信息
  const currentChapterId = ref(null)       // 当前选中的章节ID
  const content = ref('')                  // 当前章节内容
  const draftContent = ref('')             // 草稿内容（待对比）
  // === Diff 模式：当草稿非空时处于diff视图 ===
  const isDiffMode = computed(() => !!(draftContent.value && draftContent.value.length))
  const loading = ref(false)               // 加载状态
  const saving = ref(false)                // 保存状态
  const autoSaveStatus = ref('')           // 自动保存状态提示
  const isSwitchingChapter = ref(false)    // 新增：章节切换状态锁
  const switchingToChapterId = ref(null)   // 新增：正在切换的目标章节ID
  const isLocalSaveOnly = ref(false)       // 是否仅本地保存（超出字数限制）
  const indexRefreshTimestamp = ref(0)      // 添加索引刷新时间戳，用于触发相关组件的watch
  const shouldFormatText = ref(false)       // 格式化文本触发状态
  const formatSettings = ref({
    indentType: 'fullWidth', // 'fullWidth' | 'halfWidth'
    lineSpacing: 'double',   // 'single' | 'double' 
    smartSplit: true         // 是否智能拆分长句
  })
  
  
  // 新增角色相关状态
  const characters = ref([])               // 角色列表
  const loadingCharacters = ref(false)     // 角色加载状态

  // 章节索引状态
  const chapterIndexMap = ref({}) // 存储每个章节的索引状态
  const loadingIndexStatus = ref(false) // 加载索引状态的加载标识

  // ========== 草稿待接受状态 ==========
  // 存储收到后端 draft_status 事件的章节集合：{ [chapterId]: timestamp }
  const chapterDraftStatusMap = ref({})

  const updateChapterDraftStatus = (payload) => {
    if (!payload || !payload.chapterId) return
    chapterDraftStatusMap.value[String(payload.chapterId)] = Date.now()

    // 若推送的章节正是当前正在编辑的章节，刷新 draftContent 以进入 diff 模式
    if (currentChapterId.value && String(currentChapterId.value) === String(payload.chapterId)) {
      chapterAPI.getDetail({
        novelId: novelId.value,
        chapterId: payload.chapterId
      }).then(res => {
        if (res.code === 200 && res.data) {
          draftContent.value = res.data.draftContent || ''
        }
      }).catch(err => console.error('刷新草稿内容失败', err))
    }
  }

  const clearChapterDraftStatus = (chapterId) => {
    if (!chapterId) return
    delete chapterDraftStatusMap.value[String(chapterId)]
  }

  const isDraftPending = (chapterId) => {
    return !!chapterDraftStatusMap.value[String(chapterId)]
  }

  // 常量定义
  const MAX_CONTENT_LENGTH = 15000        // 最大内容长度限制

  // 获取当前小说所有章节的索引状态
  const fetchAllChaptersIndexStatus = async () => {
    if (!novelId.value) return
    
    try {
      loadingIndexStatus.value = true
      const res = await chapterAPI.getNovelIndexStatus({
        novelId: novelId.value,
        pageNum: 1,
        pageSize: 100
      })
      
      if (res.code === 200 && res.data && res.data.records) {
        // 将数据转换为以chapterId为键的映射
        const newStatusMap = {}
        res.data.records.forEach(record => {
          // 确保chapterId是字符串类型
          newStatusMap[String(record.chapterId)] = record
        })
        
        // 更新状态映射
        chapterIndexMap.value = newStatusMap
      }
    } catch (error) {
      console.error('获取文章索引状态失败:', error)
    } finally {
      loadingIndexStatus.value = false
    }
  }

  // 生成统一的引用索引列表，包含章节和角色信息
  const referenceIndices = computed(() => {
    // 基础空结果
    if (!novelId.value) {
      return {
        chapterIndices: [],
        roleIndices: []
      }
    }
    
    // 章节索引，包含索引状态
    const chapterIndices = chapters.value.map(chapter => ({
      novelId: novelId.value,
      chapterId: chapter.chapterId,
      title: chapter.title,
      indexed: isChapterIndexed(String(chapter.chapterId))
    }))
    
    // 角色索引
    const roleIndices = characters.value.map(character => character.characterId)
    
    return {
      chapterIndices,
      roleIndices
    }
  })

  // 辅助函数：检查章节是否已被索引
  const isChapterIndexed = (chapterId) => {
    const status = chapterIndexMap.value[chapterId]
    return !!(status && status.processStatus === 'SUCCESS')
  }

  // 获取小说信息
  const fetchNovel = async (id) => {
    try {
      novelId.value = id                   // 设置当前小说ID
      const res = await novelAPI.getDetail(id)
      novel.value = res.data.novel
    } catch (error) {
      message.error('获取小说信息失败')
    }
  }

  // 获取章节列表
  const fetchChapters = async (id) => {
    try {
      loading.value = true
      const res = await chapterAPI.getList({
        novelId: id,
        pageNum: 1,
        pageSize: 99999                      // 暂时写死99999条
      })
      chapters.value = res.data.records

      // 根据 hasDraft 字段初始化草稿待处理映射
      chapterDraftStatusMap.value = {}
      res.data.records.forEach(rec => {
        if (rec.hasDraft) {
          chapterDraftStatusMap.value[String(rec.chapterId)] = Date.now()
        }
      })
    } catch (error) {
      message.error('获取文章列表失败')
    } finally {
      loading.value = false
    }
  }

  // 新增：获取角色列表
  const fetchCharacters = async (id) => {
    try {
      loadingCharacters.value = true
      const res = await characterAPI.getList(id || novelId.value)
      characters.value = res.data
    } catch (error) {
      message.error('获取角色列表失败')
      console.error('角色列表请求错误:', error)
    } finally {
      loadingCharacters.value = false
    }
  }

  // 创建新章节
  const createChapter = async (id) => {
    try {
      const res = await chapterAPI.create({
        novelId: id,
        title: '未命名作品'
      })
      await fetchChapters(id)              // 刷新章节列表
      await selectChapter(res.data)        // 选中新创建的章节
    } catch (error) {
      message.error('创建文章失败')
    }
  }

  // 选择章节
  const selectChapter = async (chapter) => {
    // 如果正在切换，或目标章节已是当前章节，则中止
    if (isSwitchingChapter.value) {
      console.warn('正在切换文章，请忽略此次操作')
      return
    }
    if (currentChapterId.value === chapter.chapterId) {
      return
    }

    isSwitchingChapter.value = true // 加锁
    switchingToChapterId.value = chapter.chapterId // 记录目标
    
    try {
      // 1. 如果有未保存内容，先保存当前章节
      if (content.value && currentChapter.value) {
        if (!isDiffMode.value) {
          await saveChapter()
        }
      }

      // 2. 关键：在所有异步的保存操作完成后，再更新当前章节的指向
      currentChapter.value = chapter
      currentChapterId.value = chapter.chapterId
      
      // 持久化选择
      localStorage.setItem(`selectedChapter_${novelId.value}`, chapter.chapterId);
      
      // 3. 加载新章节内容
      const localStorageKey = `novelChapter_${novelId.value}_${chapter.chapterId}`;
      const localContent = localStorage.getItem(localStorageKey);
      
      if (localContent !== null) {
      // 如果有本地存储内容，始终优先使用本地内容
        content.value = localContent;
        draftContent.value = '' // 本地有缓存时，草稿清空
        if (localContent.length > MAX_CONTENT_LENGTH) {
          isLocalSaveOnly.value = true;
          autoSaveStatus.value = '已从本地恢复';
        } else {
          isLocalSaveOnly.value = false;
          autoSaveStatus.value = '已从本地恢复，将同步到云端';
        }
      } else {
      // 如果没有本地存储内容，则获取云端内容
      isLocalSaveOnly.value = false;
        content.value = '' // 先清空内容，防止旧内容短暂显示
      const res = await chapterAPI.getDetail({
        novelId: novelId.value,
        chapterId: chapter.chapterId
      })
      content.value = (res.data && res.data.content) || ''
      draftContent.value = (res.data && res.data.draftContent) || ''
      }
    } catch (error) {
      message.error('获取文章内容失败')
      console.error(error)  // 添加错误日志
    } finally {
      isSwitchingChapter.value = false // 无论成功失败，最后都要解锁
      switchingToChapterId.value = null // 清除目标
    }
  }

  // 保存内容到本地存储
  const saveToLocalStorage = () => {
    if (!currentChapterId.value || !content.value) return false;
    
    try {
      const localStorageKey = `novelChapter_${novelId.value}_${currentChapterId.value}`;
      localStorage.setItem(localStorageKey, content.value);
      
      // 同时保存时间戳
      localStorage.setItem(`${localStorageKey}_timestamp`, new Date().toISOString());
      
      isLocalSaveOnly.value = true;
      autoSaveStatus.value = '已保存至本地';
      
      return true;
    } catch (error) {
      console.error('本地存储失败:', error);
      return false;
    }
  }

  // 保存章节内容
  const saveChapter = async () => {
    
    if (!currentChapter.value || !novel.value) return;

    // 检查内容长度是否超过限制
    if (content.value.length > MAX_CONTENT_LENGTH) {
      // 超过长度限制，只保存到本地
      return saveToLocalStorage();
    }

    try {
      saving.value = true
      await chapterAPI.save({
        novelId: novelId.value,
        chapterId: currentChapterId.value,
        content: content.value
      })
      autoSaveStatus.value = '已保存'
      isLocalSaveOnly.value = false
      
      // 保存成功后，清除本地存储
      const localStorageKey = `novelChapter_${novelId.value}_${currentChapterId.value}`;
      localStorage.removeItem(localStorageKey);
      localStorage.removeItem(`${localStorageKey}_timestamp`);
      
      return true;
    } catch (error) {
      console.error('保存失败:', error);
      // 如果API保存失败，尝试保存到本地
      return saveToLocalStorage();
    } finally {
      saving.value = false
    }
  }

  // 更新章节标题
  const updateChapterTitle = async () => {
    if (!currentChapter.value) return
    
    try {
      await chapterAPI.updateTitle({
        novelId: novelId.value,
        chapterId: currentChapterId.value,
        title: currentChapter.value.title
      })
      
      // 更新列表中的标题
      const index = chapters.value.findIndex(c => c.chapterId === currentChapterId.value)
      if (index !== -1) {
        chapters.value[index].title = currentChapter.value.title
      }
    } catch (error) {
      message.error('更新标题失败')
    }
  }

  // 删除章节
  const deleteChapter = async (chapter) => {
    try {
      await chapterAPI.delete({
        novelId: novelId.value,
        chapterId: chapter.chapterId
      })
      
      // 更新列表
      await fetchChapters(novelId.value)
      
      // 如果删除的是当前章节，清空编辑器
      if (currentChapterId.value === chapter.chapterId) {
        currentChapter.value = null
        currentChapterId.value = null
        content.value = ''
      }
      
      message.success('删除成功')
    } catch (error) {
      message.error('删除失败')
    }
  }

  // 清空编辑器状态
  const clearEditor = () => {
    novel.value = null
    novelId.value = null
    chapters.value = []
    currentChapter.value = null
    currentChapterId.value = null
    content.value = ''
    loading.value = false
    saving.value = false
    autoSaveStatus.value = ''
    // 清空角色列表
    characters.value = []
  }

  // 获取单个章节的索引状态
  const fetchChapterIndexStatus = async (chapterId) => {
    try {
      const res = await chapterAPI.getIndexStatus(chapterId)
      if (res.code === 200 && res.data) {
        // 更新单个章节的索引状态
        chapterIndexMap.value[chapterId] = res.data
      }
    } catch (error) {
      console.error('获取文章索引状态失败:', error)
    }
  }
  
  // 获取章节索引状态的样式类
  const getChapterIndexStatusClass = (chapterId) => {
    const status = chapterIndexMap.value[chapterId]
    if (!status || !status.processStatus) {
      return 'bg-red-500' // 未索引
    }
    
    switch (status.processStatus) {
      case 'PENDING':
        return 'bg-gray-500' // 待处理
      case 'PROCESSING':
        return 'bg-blue-500' // 处理中
      case 'SUCCESS':
        return 'bg-green-500' // 处理成功
      case 'FAILED':
      case 'ERROR':
        return 'bg-red-500' // 处理失败或错误
      default:
        return 'bg-red-500' // 默认为未索引
    }
  }
  
  // 获取章节索引状态的提示文本
  const getChapterIndexTooltip = (chapterId) => {
    const status = chapterIndexMap.value[chapterId]
    if (!status || !status.processStatus) {
      return '索引这个文章可以极大提高AI理解能力和写作效率'
    }
    
    switch (status.processStatus) {
      case 'PENDING':
        return '文章索引任务已提交，等待处理'
      case 'PROCESSING':
        return '文章索引处理中...'
      case 'SUCCESS':
        return '文章索引已完成，AI可充分理解此文章内容'
      case 'FAILED':
      case 'ERROR':
        return `索引失败: ${status.errorMessage || '未知错误'}`
      default:
        return '索引这个文章可以极大提高AI理解能力和写作效率'
    }
  }
  
  // 更新索引状态刷新方法，同时更新状态
  const refreshChapterIndexStatus = async () => {
    // 更新时间戳
    indexRefreshTimestamp.value = Date.now()
    // 同时刷新状态
    await fetchAllChaptersIndexStatus()
  }

  // 辅助函数：根据格式化设置给每行添加缩进
  const addIndentToLines = (text) => {
    if (!text) return text
    // 分割文本为行
    const lines = text.split('\n')
    // 根据格式化设置添加缩进，除非行为空
    const indentedLines = lines.map(line => {
      if (line.trim() === '') return line
      
      if (formatSettings.value.indentType === 'fullWidth') {
        return '　　' + line
      } else if (formatSettings.value.indentType === 'halfWidth') {
        return '  ' + line
      } else if (formatSettings.value.indentType === 'tab') {
        return '\t' + line
      } else {
        return line
      }
    })
    // 重新合并文本
    return indentedLines.join('\n')
  }

  // 替换编辑器内容
  const replaceContent = (newContent) => {
    if (currentChapter.value) {
      // 给每行添加缩进空格
      const indentedContent = addIndentToLines(newContent)
      
      // 直接更新content值，Tiptap通过v-model绑定会自动更新
        content.value = indentedContent
      
      // 更新保存状态
      autoSaveStatus.value = '内容已替换，请保存'
    } else {
      message.warning('请先选择一个文章')
    }
  }

  // 追加内容到编辑器
  const appendContent = (newContent) => {
    if (currentChapter.value) {
      // 给每行添加缩进空格
      const indentedContent = addIndentToLines(newContent)
        
        // 准备插入的内容，如果当前内容不为空，先添加换行符
        if (content.value && content.value.trim() !== '') {
          content.value += '\n' + indentedContent
        } else {
          content.value = indentedContent
        }
      
      // 更新保存状态
      autoSaveStatus.value = '内容已追加，请保存'
    } else {
      message.warning('请先选择一个文章')
    }
  }

  // 新增：接受草稿
  const acceptDraft = async () => {
    if (!currentChapterId.value || !novelId.value) {
      message.error('没有可接受的草稿')
      return
    }

    try {
      saving.value = true
      const res = await chapterAPI.acceptDraft({
        novelId: novelId.value,
        chapterId: currentChapterId.value
      })

      if (res.code === 200) {
        // 接受成功后，用草稿内容更新正文，并清空草稿
        content.value = draftContent.value
        draftContent.value = ''
        clearChapterDraftStatus(currentChapterId.value)
        autoSaveStatus.value = '修改已接受'
        message.success('修改已接受')
      } else {
        message.error(res.message || '接受修改失败')
      }
    } catch (error) {
      message.error('接受修改时发生错误')
      console.error('Accept draft error:', error)
    } finally {
      saving.value = false
    }
  }

  // 新增：拒绝草稿
  const rejectDraft = async () => {
    if (!currentChapterId.value || !novelId.value) {
      message.error('没有可拒绝的草稿')
      return
    }

    try {
      saving.value = true
      const res = await chapterAPI.rejectDraft({
        novelId: novelId.value,
        chapterId: currentChapterId.value
      })

      if (res.code === 200) {
        // 拒绝成功后，仅清空草稿
        draftContent.value = ''
        clearChapterDraftStatus(currentChapterId.value)
        autoSaveStatus.value = '修改已拒绝'
        message.success('修改已拒绝')
      } else {
        message.error(res.message || '拒绝修改失败')
      }
    } catch (error) {
      message.error('拒绝修改时发生错误')
      console.error('Reject draft error:', error)
    } finally {
      saving.value = false
    }
  }

  // 初始化格式化设置
  const initFormatSettings = () => {
    const saved = localStorage.getItem('novel_format_settings')
    if (saved) {
      try {
        formatSettings.value = { ...formatSettings.value, ...JSON.parse(saved) }
      } catch (e) {
        console.warn('格式化设置读取失败，使用默认设置')
      }
    }
  }

  // 保存格式化设置
  const saveFormatSettings = (settings) => {
    formatSettings.value = { ...formatSettings.value, ...settings }
    localStorage.setItem('novel_format_settings', JSON.stringify(formatSettings.value))
  }

  // 检查字符是否在引号内部
  const isInsideQuotes = (text, position) => {
    // 支持的引号类型：中文双引号""，英文双引号""，中文单引号''，英文单引号''
    const openQuotes = ['\u201C', '\u0022', '\u2018', '\u0027'] // "、"、'、'
    const closeQuotes = ['\u201D', '\u0022', '\u2019', '\u0027'] // "、"、'、'
    let insideQuote = false
    let currentQuoteType = -1
    
    for (let i = 0; i < position; i++) {
      const char = text[i]
      
      if (!insideQuote) {
        // 寻找开启引号
        const openIndex = openQuotes.indexOf(char)
        if (openIndex !== -1) {
          insideQuote = true
          currentQuoteType = openIndex
        }
      } else {
        // 寻找对应的关闭引号
        if (char === closeQuotes[currentQuoteType]) {
          insideQuote = false
          currentQuoteType = -1
        }
      }
    }
    
    return insideQuote
  }

  // 高级格式化文本函数
  const advancedFormatText = (text, settings = formatSettings.value) => {
    if (!text) return text
    
    let result = text
    
    // 1. 智能拆分长句（如果开启）- 按段落分别处理
    if (settings.smartSplit) {
      // 先按现有换行符分割成段落
      const paragraphs = result.split('\n')
      const processedParagraphs = []
      
      paragraphs.forEach(paragraph => {
        // 只对长度≥70字符的段落执行智能拆分
        if (paragraph.length >= 70) {
          // 找到连续的句号、感叹号、问号组合，避免在连续标点中间分割
          const punctuationRegex = /([。！？]+)/g
          let match
          const replacements = []
          
          while ((match = punctuationRegex.exec(paragraph)) !== null) {
            const startPosition = match.index
            const endPosition = match.index + match[0].length - 1 // 连续标点符号组的最后一个位置
            const punctuationGroup = match[1]
            
            // 检查这个标点符号组是否在引号内部（检查起始位置）
            if (!isInsideQuotes(paragraph, startPosition)) {
              // 检查连续标点符号组后面是否已经是换行或空白
              const nextChar = paragraph[endPosition + 1]
              if (nextChar && !nextChar.match(/\s/)) {
                replacements.push({
                  index: endPosition, // 在连续标点符号组的最后一个字符后添加换行
                  punctuationGroup: punctuationGroup
                })
              }
            }
          }
          
          // 从后往前替换，避免位置偏移
          let processedParagraph = paragraph
          for (let i = replacements.length - 1; i >= 0; i--) {
            const replacement = replacements[i]
            processedParagraph = processedParagraph.substring(0, replacement.index + 1) + '\n' + processedParagraph.substring(replacement.index + 1)
          }
          processedParagraphs.push(processedParagraph)
        } else {
          // 短段落不进行智能拆分，直接保留
          processedParagraphs.push(paragraph)
        }
      })
      
      // 重新合并段落
      result = processedParagraphs.join('\n')
    }
    
    // 2. 数据清洗：先统一为单换行格式
    // 将连续的空行合并为单个换行，提取有内容的段落
    const paragraphs = result
      .split(/\n+/) // 按多个换行符分割，自动去除连续空行
      .map(para => para.trim()) // 去除每段的首尾空白
      .filter(para => para.length > 0) // 过滤掉空段落
    
    // 3. 重新格式化每个段落
    const formattedParagraphs = paragraphs.map(paragraph => {
      // 去除现有的缩进（全角空格、制表符、普通空格）
      const cleanParagraph = paragraph.replace(/^[\u3000\t\s]+/, '')
      
      // 根据设置添加缩进
      if (settings.indentType === 'fullWidth') {
        return '　　' + cleanParagraph
      } else if (settings.indentType === 'halfWidth') {
        return '  ' + cleanParagraph
      } else if (settings.indentType === 'tab') {
        return '\t' + cleanParagraph
      } else {
        return cleanParagraph
      }
    })
    
    // 4. 根据行间距设置连接段落
    if (settings.lineSpacing === 'double') {
      // 双倍行距：段落间用两个换行符连接
      return formattedParagraphs.join('\n\n')
    } else {
      // 单倍行距：段落间用单个换行符连接
      return formattedParagraphs.join('\n')
    }
  }

  // 触发文本格式化
  const triggerFormatText = () => {
    shouldFormatText.value = true
  }

  // 重置格式化状态
  const setShouldFormatText = (value) => {
    shouldFormatText.value = value
  }

  // 更新单个章节的索引状态
  const updateChapterIndexStatus = (statusData) => {
    if (!statusData || !statusData.chapterId) return
    
    // 使用小写的chapterId作为键值以确保一致性
    const chapterId = String(statusData.chapterId)
    
    // 获取现有状态对象或创建新的
    const existingStatus = chapterIndexMap.value[chapterId] || {}
    
    // 更新状态对象
    chapterIndexMap.value[chapterId] = {
      ...existingStatus,
      chapterId: chapterId,
      novelId: statusData.novelId,
      processStatus: statusData.processStatus,
      errorMessage: statusData.message, // 使用message作为errorMessage
      updatedAt: Date.now() // 记录更新时间
    }
    
    // 触发刷新时间戳的更新，以便组件可以响应
    indexRefreshTimestamp.value = Date.now()
    
    console.log(`章节[${chapterId}]的索引状态已更新为: ${statusData.processStatus}`)
    
    // 如果有关联的小说页面显示消息
    if (novelId.value && statusData.novelId === novelId.value) {
      // 可选：根据状态显示消息
      const action = statusData.processStatus === 'SUCCESS' ? '已完成' : 
                    statusData.processStatus === 'PROCESSING' ? '正在处理' : 
                    statusData.processStatus === 'FAILED' ? '失败' : '状态已更新'
      // if(statusData.processStatus === 'FAILED'){章节索引状态已更新: 章节内容已更新，需要重新索引
      if(statusData.processStatus === 'NOT_INDEXED'){
        message.info(`章节索引${action}: ${statusData.message || ''}`)
      }
    }
  }

  // 检查章节是否有本地存储内容
  const hasLocalContent = (novelIdVal, chapterIdVal) => {
    if (!novelIdVal || !chapterIdVal) return false;
    
    const localStorageKey = `novelChapter_${novelIdVal}_${chapterIdVal}`;
    return !!localStorage.getItem(localStorageKey);
  }

  // 获取本地存储的内容
  const getLocalContent = (novelIdVal, chapterIdVal) => {
    if (!novelIdVal || !chapterIdVal) return null;
    
    const localStorageKey = `novelChapter_${novelIdVal}_${chapterIdVal}`;
    return localStorage.getItem(localStorageKey);
  }

  // 获取本地存储的时间戳
  const getLocalTimestamp = (novelIdVal, chapterIdVal) => {
    if (!novelIdVal || !chapterIdVal) return null;
    
    const localStorageKey = `novelChapter_${novelIdVal}_${chapterIdVal}_timestamp`;
    return localStorage.getItem(localStorageKey);
  }


  // 创建自动保存函数（返回一个debounce函数）
  const createAutoSave = (delay = 2000) => {
    return debounce(async () => {
      if (!currentChapterId.value || !content.value) return;
      if (isDiffMode.value) {
        // 不执行自动保存
        return
      }

      // 更新自动保存状态提示
      autoSaveStatus.value = '保存中...';
      
      // 调用保存方法（会自动处理字数超限等情况）
      await saveChapter();
    }, delay);
  }

  return {
    // 状态
    novel,
    novelId,
    chapters,
    currentChapter,
    currentChapterId,
    content,
    loading,
    saving,
    autoSaveStatus,
    isSwitchingChapter,    // 新增：导出切换状态
    switchingToChapterId,  // 新增：导出目标ID
    isLocalSaveOnly,       // 新增：导出是否仅本地保存的状态
    indexRefreshTimestamp, // 暴露时间戳
    draftContent,          // 新增：导出草稿内容
    isDiffMode,
    
    // 常量
    MAX_CONTENT_LENGTH,    // 新增：导出最大内容长度限制
    
    // 新增角色状态
    characters,
    loadingCharacters,

    // 方法
    fetchNovel,           // 获取小说信息
    fetchChapters,        // 获取章节列表
    fetchCharacters,      // 新增：获取角色列表
    createChapter,        // 创建新章节
    selectChapter,        // 选择章节
    saveChapter,          // 保存章节内容
    saveToLocalStorage,   // 新增：保存到本地存储
    hasLocalContent,      // 新增：检查是否有本地存储内容
    getLocalContent,      // 新增：获取本地存储内容
    getLocalTimestamp,    // 新增：获取本地存储时间戳
    createAutoSave,       // 新增：创建自动保存函数
    updateChapterTitle,   // 更新章节标题
    deleteChapter,        // 删除章节
    clearEditor,          // 清空编辑器状态
    refreshChapterIndexStatus, // 暴露刷新方法
    replaceContent,       // 新增：替换内容
    appendContent,        // 新增：追加内容
    acceptDraft,          // 新增：接受草稿
    rejectDraft,          // 新增：拒绝草稿

    // 只保留一个引用列表计算属性
    referenceIndices,

    // 添加索引状态相关属性和方法
    chapterIndexMap,
    loadingIndexStatus,
    fetchChapterIndexStatus,
    fetchAllChaptersIndexStatus,
    getChapterIndexStatusClass,
    getChapterIndexTooltip,
    isChapterIndexed,
    updateChapterIndexStatus,

    // 草稿状态
    chapterDraftStatusMap,
    updateChapterDraftStatus,
    clearChapterDraftStatus,
    isDraftPending,

    // 格式化相关
    shouldFormatText,
    formatSettings,
    initFormatSettings,
    saveFormatSettings,
    advancedFormatText,
    triggerFormatText,
    setShouldFormatText,

  }
}) 