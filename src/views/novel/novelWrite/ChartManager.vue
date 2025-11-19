<template>
  <div class="h-full flex flex-col">
    <div class="flex items-center mb-4">
      <h2 class="text-base font-medium mr-2">图表</h2>
      <a-select v-model:value="selectedChartTypeId" placeholder="选择图类型" size="small" class="mr-2" style="width:150px">
        <a-select-option v-for="item in chartTypes" :key="item.chartTypeId" :value="item.chartTypeId">
          {{ item.chartTypeName }}
        </a-select-option>
      </a-select>
      <a-button
        type="primary"
        size="small"
        @click="createChart"
        :loading="creating"
        :disabled="creating || (currentChart && currentChart.status === 1) || !selectedChartTypeId"
      >
        <template v-if="creating">
          <Icon icon="eos-icons:loading" class="mr-1" />
          生成中...
        </template>
        <template v-else-if="currentChart && currentChart.status === 1">
          生成中...
        </template>
        <template v-else>
          {{ currentChart && currentChart.status === 2 ? '重新生成' : '生成' }}
        </template>
      </a-button>
    </div>

    <!-- 图表显示区域 -->
    <div class="flex-1 overflow-hidden border border-gray-200 dark:border-gray-700 rounded-md p-4">
      <a-spin :spinning="loading">
        <div v-if="currentChart" class="mb-4">
          <div class="text-sm text-gray-500 mb-2">{{ currentChartTypeName }}</div>
          
          <!-- 图表状态 -->
          <div class="mb-2">
            <a-tag v-if="currentChart.status===2" color="success">已生成</a-tag>
            <a-tag v-else-if="currentChart.status===1" color="warning">生成中</a-tag>
            <a-tag v-else color="error">生成失败</a-tag>
          </div>
          
          <!-- 图表渲染 -->
          <div v-if="currentChart.syntaxType==='mermaid' && currentChart.content" 
               class="chart-container bg-white dark:bg-gray-800 p-4 rounded-md">
            <MermaidChart 
              :content="currentChart.content"
              :theme="chartTheme"
              @error="handleChartError"
              @rendered="handleChartRendered"
            />
          </div>
          <div v-else class="text-center text-gray-400 py-8">
            {{ currentChart.status === 1 ? '图表生成中，请稍候...' : '暂无图表内容' }}
          </div>
        </div>
        <div v-else class="text-center text-gray-400 py-8">
          请选择图表类型并点击生成按钮
        </div>
      </a-spin>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed, watch, onUnmounted } from 'vue'
import { chartAPI } from '@/api/chart'
import { message } from 'ant-design-vue'
import { useEditorStore } from '@/stores/editorStore'
import MermaidChart from '@/components/MermaidChart.vue'
import { Icon } from '@iconify/vue'

// 接收父组件传递的参数
const props = defineProps({
  active: Boolean
})

const editorStore = useEditorStore()
const novelId = computed(() => editorStore.novelId)

const chartTypes = ref([])
const chartDetail = ref(null)
const selectedChartTypeId = ref(null)
const loading = ref(false)
const creating = ref(false)
const chartTheme = ref('default')

// 新增：图表生成状态管理
const isGenerating = ref(false)
const generationStartTime = ref(null)
const progressTimer = ref(null)
const maxGenerationTime = 120000 // 2分钟超时

// 当前选中的图表
const currentChart = computed(() => chartDetail.value)

// 当前选中图表类型名称
const currentChartTypeName = computed(() => {
  if (!selectedChartTypeId.value) return '';
  const type = chartTypes.value.find(t => t.chartTypeId === selectedChartTypeId.value);
  return type ? type.chartTypeName : '';
})

// 按钮文字计算
const getButtonText = computed(() => {
  if (creating.value) {
    return '提交中...'
  }
  if (isGenerating.value) {
    const elapsed = generationStartTime.value ?
      Math.floor((Date.now() - generationStartTime.value) / 1000) : 0
    return `生成中... ${elapsed}s`
  }
  return '生成'
})

// 处理图表渲染错误
const handleChartError = (error) => {
  console.error('图表渲染错误:', error);
}

// 处理图表渲染完成
const handleChartRendered = () => {
  console.log('图表渲染完成');
}

// 启动进度查询定时器
const startProgressPolling = () => {
  stopProgressPolling() // 先停止可能存在的定时器

  generationStartTime.value = Date.now()
  isGenerating.value = true

  console.log('开始图表生成进度轮询')

  // 立即查询一次
  checkGenerationProgress()

  // 每3秒查询一次进度
  progressTimer.value = setInterval(() => {
    checkGenerationProgress()
  }, 3000)

  // 设置超时处理
  setTimeout(() => {
    if (isGenerating.value) {
      stopProgressPolling()
      message.error('图表生成超时，请重试')
    }
  }, maxGenerationTime)
}

// 停止进度查询定时器
const stopProgressPolling = () => {
  if (progressTimer.value) {
    clearInterval(progressTimer.value)
    progressTimer.value = null
    console.log('停止图表生成进度轮询')
  }
  isGenerating.value = false
  generationStartTime.value = null
}

// 检查图表生成进度
const checkGenerationProgress = async () => {
  if (!novelId.value || !selectedChartTypeId.value) return

  try {
    const { data } = await chartAPI.getChartDetailByType(novelId.value, selectedChartTypeId.value)

    if (data) {
      chartDetail.value = data

      // 检查生成状态
      if (data.status === 2) {
        // 生成完成
        stopProgressPolling()
        message.success('图表生成完成！')
      } else if (data.status !== 1) {
        // 生成失败
        stopProgressPolling()
        message.error('图表生成失败，请重试')
      }
      // status === 1 时继续轮询
    }
  } catch (error) {
    console.error('查询图表生成进度失败:', error)
    // 不停止轮询，继续尝试
  }
}

// 加载图表类型
const loadChartTypes = async () => {
  try {
    const { data } = await chartAPI.getChartTypes();
    chartTypes.value = data || [];
    
    if (chartTypes.value.length > 0 && !selectedChartTypeId.value) {
      selectedChartTypeId.value = chartTypes.value[0].chartTypeId;
    }
  } catch (error) {
    message.error('获取图表类型失败');
  }
}

// 加载指定类型的图表详情
const loadChartDetail = async () => {
  if (!novelId.value || !selectedChartTypeId.value) return
  loading.value = true
  try {
    const { data } = await chartAPI.getChartDetailByType(novelId.value, selectedChartTypeId.value)
    chartDetail.value = data || null
  } catch (e) {
    chartDetail.value = null
  } finally {
    loading.value = false
  }
}

// 创建/重新生成图表（优化版：防重复提交 + 进度查询）
const createChart = async () => {
  // 防重复提交检查
  if (creating.value || isGenerating.value) {
    message.warning('图表正在生成中，请稍候...')
    return
  }

  if (!novelId.value) {
    message.warning('缺少小说ID参数')
    return
  }

  if (!selectedChartTypeId.value) {
    message.warning('请选择图表类型')
    return
  }

  creating.value = true
  try {
    console.log('开始创建图表...')
    await chartAPI.createChart(novelId.value, selectedChartTypeId.value)

    message.success('图表创建请求已提交，正在生成中...')

    // 创建成功后立即开始进度查询
    startProgressPolling()

  } catch (error) {
    console.error('创建图表失败:', error)
    message.error('生成失败: ' + (error.message || '未知错误'))
  } finally {
    creating.value = false
  }
}

// 监听 active 属性变化，当组件激活时刷新数据
watch(() => props.active, (v) => {
  if(v) {
    loadChartDetail()
  } else {
    // 组件不活跃时停止进度查询
    stopProgressPolling()
  }
})

// 监听选中的图表类型变化
watch(selectedChartTypeId, () => {
  // 切换图表类型时，停止当前的进度查询
  stopProgressPolling()
  loadChartDetail()
})

// 组件挂载时初始化
onMounted(() => {
  loadChartTypes()
  if(props.active) loadChartDetail()
})

// 组件卸载时清理定时器
onUnmounted(() => {
  stopProgressPolling()
})
</script>

<style scoped>
.chart-container {
  height: calc(100vh - 200px);
  position: relative;
}
</style>