<template>
  <div class="chart-wrapper">
    <div class="chart-header">
      <a-button 
        type="text" 
        class="fullscreen-btn" 
        @click="showFullscreen" 
        title="全屏查看"
      >
        <template #icon><FullscreenOutlined /></template>
      </a-button>
    </div>
    <div ref="chartRef" class="chart-container"></div>
    <div v-if="error" class="text-red-500 mt-2">{{ error }}</div>
    
    <!-- 全屏模态框 -->
    <a-modal
      v-model:open="fullscreenVisible"
      :footer="null"
      :closable="true"
      :mask-closable="true"
      width="90%"
      class="fullscreen-modal"
      @cancel="closeFullscreen"
    >
      <div class="fullscreen-content">
        <div ref="fullscreenChartRef" class="fullscreen-chart"></div>
      </div>
    </a-modal>
  </div>
</template>

<script setup>
import { ref, onMounted, watch, nextTick } from 'vue'
import mermaid from 'mermaid'
import svgPanZoom from 'svg-pan-zoom'
import { FullscreenOutlined } from '@ant-design/icons-vue'
import { Modal } from 'ant-design-vue'

const props = defineProps({
  // 图表内容 (mermaid 语法)
  content: {
    type: String,
    default: ''
  },
  // 图表类型
  type: {
    type: String,
    default: 'mermaid'
  },
  // 图表主题
  theme: {
    type: String,
    default: 'default'
  },
  // 是否启用控制按钮
  enableControls: {
    type: Boolean,
    default: true
  },
  // 是否自动适应大小
  autoFit: {
    type: Boolean,
    default: true
  },
  // 缩放灵敏度
  zoomSensitivity: {
    type: Number,
    default: 0.3
  },
  // 最小缩放比例
  minZoom: {
    type: Number,
    default: 0.1
  },
  // 最大缩放比例
  maxZoom: {
    type: Number,
    default: 10
  }
})

const emit = defineEmits(['rendered', 'error'])

const chartRef = ref(null)
const fullscreenChartRef = ref(null)
const error = ref(null)
const fullscreenVisible = ref(false)
let panZoomInstance = null
let fullscreenPanZoomInstance = null

// 初始化 Mermaid
const initMermaid = () => {
  try {
    mermaid.initialize({
      startOnLoad: false,
      theme: 'base',
      themeVariables: {
        // 基础颜色
        primaryColor: "#f8f5e6",        // 浅米色背景，温暖且适合阅读
        primaryTextColor: "#5d4037",    // 深棕色文本，提供良好对比度
        primaryBorderColor: "#8d6e63",  // 中棕色边框，温和不刺眼
        
        // 连线颜色与样式
        lineColor: "#795548",           // 棕色线条，与整体风格一致
        signalColor: "#795548",         // 信号/箭头线与线条颜色一致
        signalTextColor: "#5d4037",     // 箭头文本颜色与主文本一致
        
        // 节点颜色
        nodeBorder: "#8d6e63",          // 节点边框颜色
        mainBkg: "#f8f5e6",             // 主背景色
        
        // 注释颜色
        noteBkgColor: "#ffe0b2",        // 浅橙色注释背景
        noteBorderColor: "#ffb74d",     // 橙色注释边框
        noteTextColor: "#5d4037",       // 注释文本颜色
        
        // 标签颜色
        labelTextColor: "#5d4037",      // 标签文本颜色
        labelBoxBorderColor: "#a1887f", // 标签框边框颜色
        labelBoxBkgColor: "#efebe9",    // 标签框背景颜色
        
        // 循环颜色
        loopTextColor: "#6d4c41",       // 循环文本颜色
        
        // 字体设置
        fontFamily: "'Noto Serif', 'Times New Roman', serif", // 衬线字体，适合小说内容
        fontSize: "14px"                // 适中的字体大小
      },
      flowchart: {
        useMaxWidth: false,             // 允许图表使用全部可用宽度
        htmlLabels: true,               // 启用HTML标签以支持更丰富的文本格式
        curve: 'basis',                 // 使用平滑曲线连接节点
        rankSpacing: 80,                // 增加节点间距，使图表更清晰
        nodeSpacing: 50,                // 增加节点间距，避免拥挤
        padding: 15                     // 增加内边距，使文本更易读
      },
      securityLevel: 'loose',           // 允许更多交互功能
      // 设置日志级别为 'fatal'，只报告最严重的错误。有效值: 'fatal', 'error', 'warn', 'info', 'debug'
      logLevel: 'fatal'
    });
  } catch (err) {
    error.value = err.message || '图表初始化失败';
    emit('error', err);
  }
}

// 初始化 SVG Pan Zoom
const initSvgPanZoom = () => {
  // 使用延时确保 SVG 已完全渲染并有正确的尺寸
  setTimeout(() => {
    if (!chartRef.value) return
    
    const svgElement = chartRef.value.querySelector('svg')
    if (!svgElement) return
    
    // 确保 SVG 有有效尺寸
    if (svgElement.getBoundingClientRect().width <= 0 || 
        svgElement.getBoundingClientRect().height <= 0) {
      console.warn('SVG 尺寸无效，无法初始化 Pan-Zoom')
      return
    }
    
    // 销毁旧实例
    if (panZoomInstance) {
      try {
        panZoomInstance.destroy()
      } catch (e) {
        console.error('销毁旧实例失败:', e)
      }
    }
    
    try {
      // 创建新实例
      panZoomInstance = svgPanZoom(svgElement, {
        zoomEnabled: true,
        controlIconsEnabled: props.enableControls,
        fit: false, // 先不自动适应，避免矩阵问题
        center: false, // 先不自动居中，避免矩阵问题
        minZoom: props.minZoom,
        maxZoom: props.maxZoom,
        zoomScaleSensitivity: props.zoomSensitivity,
        dblClickZoomEnabled: false // 禁用双击缩放，避免矩阵问题
      })
      
      // 安全地调整大小和位置
      try {
        panZoomInstance.resize()
        if (props.autoFit) {
          panZoomInstance.fit()
          panZoomInstance.center()
        }
      } catch (e) {
        console.warn('调整 SVG 大小失败:', e)
      }
    } catch (e) {
      console.error('初始化 SVG Pan-Zoom 失败:', e)
    }
  }, 300) // 给足够的时间让 SVG 完全渲染
}

// 渲染图表
const renderChart = async () => {
  if (!props.content || !chartRef.value) return
  
  error.value = null
  chartRef.value.innerHTML = '' // 先清空
  await nextTick()

  try {
    // 1. 先验证语法，这能捕获一部分错误
    await mermaid.parse(props.content)

    // 2. 渲染
    const id = `mermaid-${Date.now()}`
    const { svg } = await mermaid.render(id, props.content)

    // 3. 检查渲染结果是否为错误图
    // 有些语法错误 mermaid.parse 不会抛出异常，而是 render 一个错误信息的 SVG
    if (svg.includes('aria-roledescription="error"')) {
      throw new Error('Mermaid rendered an error SVG due to invalid syntax.')
    }
    
    // 确保 SVG 有正确的尺寸属性
    const parser = new DOMParser()
    const svgDoc = parser.parseFromString(svg, 'image/svg+xml')
    const svgElement = svgDoc.documentElement
    
    // 如果 SVG 没有明确的宽高，添加宽高属性
    if (!svgElement.hasAttribute('width') || !svgElement.hasAttribute('height')) {
      svgElement.setAttribute('width', '100%')
      svgElement.setAttribute('height', '100%')
      svgElement.setAttribute('viewBox', '0 0 1000 1000') // 添加默认 viewBox
    }
    
    // 将处理后的 SVG 字符串设置到容器中
    chartRef.value.innerHTML = new XMLSerializer().serializeToString(svgDoc)
    
    // 延迟初始化 SVG Pan Zoom，确保 DOM 已完全渲染
    setTimeout(() => {
      initSvgPanZoom()
      emit('rendered', true)
    }, 100)
  } catch (err) {
    console.error('图表渲染或解析失败:', err)
    const friendlyMessage = '出错啦，请重新生成哦'
    chartRef.value.innerHTML = `<div class="flex items-center justify-center h-full text-red-500 p-4">${friendlyMessage}</div>`
    emit('error', { ...err, message: friendlyMessage })
  }
}

// 重置缩放
const resetZoom = () => {
  if (panZoomInstance) {
    panZoomInstance.reset()
  }
}

// 显示全屏图表
const showFullscreen = async () => {
  fullscreenVisible.value = true
  
  // 等待模态框打开并渲染完成
  await nextTick()
  
  // 在全屏模式下渲染图表
  renderFullscreenChart()
}

// 关闭全屏图表
const closeFullscreen = () => {
  fullscreenVisible.value = false
  
  // 销毁全屏模式下的 SVG Pan Zoom 实例
  if (fullscreenPanZoomInstance) {
    try {
      fullscreenPanZoomInstance.destroy()
      fullscreenPanZoomInstance = null
    } catch (e) {
      console.error('销毁全屏 Pan-Zoom 实例失败:', e)
    }
  }
}

// 渲染全屏图表
const renderFullscreenChart = async () => {
  if (!props.content || !fullscreenChartRef.value) return

  fullscreenChartRef.value.innerHTML = ''
  await nextTick()
  
  try {
    // 1. 先验证语法
    await mermaid.parse(props.content)

    // 2. 语法正确后再渲染
    const id = `mermaid-fullscreen-${Date.now()}`
    const { svg } = await mermaid.render(id, props.content)

    // 3. 检查渲染结果是否为错误图
    if (svg.includes('aria-roledescription="error"')) {
      throw new Error('Mermaid rendered an error SVG due to invalid syntax.')
    }
    
    // 确保 SVG 有正确的尺寸属性
    const parser = new DOMParser()
    const svgDoc = parser.parseFromString(svg, 'image/svg+xml')
    const svgElement = svgDoc.documentElement
    
    // 设置 SVG 属性以适应全屏
    svgElement.setAttribute('width', '100%')
    svgElement.setAttribute('height', '100%')
    if (!svgElement.hasAttribute('viewBox')) {
      svgElement.setAttribute('viewBox', '0 0 1000 1000')
    }
    
    // 将处理后的 SVG 字符串设置到容器中
    fullscreenChartRef.value.innerHTML = new XMLSerializer().serializeToString(svgDoc)
    
    // 延迟初始化全屏 SVG Pan Zoom
    setTimeout(() => {
      initFullscreenSvgPanZoom()
    }, 300)
  } catch (err) {
    console.error('全屏图表渲染或解析失败:', err)
    const friendlyMessage = '出错啦，请重新生成哦'
    fullscreenChartRef.value.innerHTML = `<div class="flex items-center justify-center h-full text-red-500 p-4">${friendlyMessage}</div>`
  }
}

// 初始化全屏 SVG Pan Zoom
const initFullscreenSvgPanZoom = () => {
  if (!fullscreenChartRef.value) return
  
  const svgElement = fullscreenChartRef.value.querySelector('svg')
  if (!svgElement) return
  
  // 确保 SVG 有有效尺寸
  if (svgElement.getBoundingClientRect().width <= 0 || 
      svgElement.getBoundingClientRect().height <= 0) {
    console.warn('全屏 SVG 尺寸无效，无法初始化 Pan-Zoom')
    return
  }
  
  // 销毁旧实例
  if (fullscreenPanZoomInstance) {
    try {
      fullscreenPanZoomInstance.destroy()
    } catch (e) {
      console.error('销毁全屏旧实例失败:', e)
    }
  }
  
  try {
    // 创建新实例，全屏模式下启用更多控制
    fullscreenPanZoomInstance = svgPanZoom(svgElement, {
      zoomEnabled: true,
      controlIconsEnabled: true,
      fit: true,
      center: true,
      minZoom: 0.1,
      maxZoom: 20,
      zoomScaleSensitivity: 0.3
    })
    
    // 安全地调整大小和位置
    try {
      fullscreenPanZoomInstance.resize()
      fullscreenPanZoomInstance.fit()
      fullscreenPanZoomInstance.center()
    } catch (e) {
      console.warn('调整全屏 SVG 大小失败:', e)
    }
  } catch (e) {
    console.error('初始化全屏 SVG Pan-Zoom 失败:', e)
  }
}

// 对外暴露方法
defineExpose({
  renderChart,
  resetZoom,
  showFullscreen
})

// 监听内容变化，重新渲染
watch(() => props.content, renderChart)

// 监听主题变化，重新初始化
watch(() => props.theme, () => {
  initMermaid()
  renderChart()
})

// 组件挂载时初始化
onMounted(() => {
  initMermaid()
  if (props.content) {
    renderChart()
  }
})
</script>

<style scoped>
.chart-wrapper {
  width: 100%;
  height: 100%;
  position: relative;
}

.chart-container {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  min-height: 300px; /* 确保有最小高度 */
}

.chart-container svg {
  max-width: 100%;
  max-height: 100%;
  min-width: 200px; /* 确保有最小宽度 */
  min-height: 200px; /* 确保有最小高度 */
}

.chart-header {
  position: absolute;
  top: 0;
  right: 0;
  z-index: 10;
  padding: 4px;
}

.fullscreen-btn {
  opacity: 0.6;
  transition: opacity 0.3s;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
}

.fullscreen-btn .anticon {
  font-size: 20px !important;
}

.fullscreen-btn:hover {
  opacity: 1;
}

.fullscreen-content {
  width: 100%;
  height: 80vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #fff;
}

.fullscreen-chart {
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.fullscreen-chart svg {
  max-width: 100%;
  max-height: 100%;
}

/* 覆盖 Modal 样式 */
:deep(.ant-modal-body) {
  padding: 12px;
  height: 80vh;
}

:deep(.ant-modal-content) {
  height: 100%;
}

:deep(.ant-modal) {
  top: 5vh;
}
</style> 