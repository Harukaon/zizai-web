<template>
  <div class="h-screen w-full flex flex-col bg-gray-50">
    <!-- 顶部工具栏 -->
    <div class="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
      <div class="flex items-center gap-4">
        <h1 class="text-xl font-semibold text-gray-800">小说大纲画板</h1>
        <div class="text-sm text-gray-500">拖拽节点构建你的故事结构</div>
      </div>
      
      <div class="flex items-center gap-3">
        <a-button @click="addChapterNode" type="primary" size="small">
          <template #icon><Icon icon="tabler:plus" /></template>
          添加章节
        </a-button>
        <a-button @click="addCharacterNode" size="small">
          <template #icon><Icon icon="tabler:user-plus" /></template>
          添加角色
        </a-button>
        <a-button @click="saveGraph" size="small">
          <template #icon><Icon icon="tabler:device-floppy" /></template>
          保存
        </a-button>
        <a-button @click="loadGraph" size="small">
          <template #icon><Icon icon="tabler:folder-open" /></template>
          加载
        </a-button>
        <a-button @click="clearGraph" danger size="small">
          <template #icon><Icon icon="tabler:trash" /></template>
          清空
        </a-button>
      </div>
    </div>

    <!-- Vue Flow 画布 -->
    <div class="flex-1 relative">
      <VueFlow 
        v-model:nodes="nodes" 
        v-model:edges="edges" 
        :fit-view-on-init="true"
        :nodes-draggable="true"
        :nodes-connectable="true"
        :edges-updatable="true"
        @nodes-change="onNodesChange"
        @edges-change="onEdgesChange"
        @connect="onConnect"
        @node-click="onNodeClick"
        @edge-click="onEdgeClick"
        class="vue-flow-container"
      >
        <!-- 自定义节点模板 -->
        <template #node-chapter="{ data, id }">
          <div class="chapter-node bg-blue-500 text-white rounded-lg p-4 shadow-lg min-w-40">
            <div class="flex items-center justify-between mb-2">
              <Icon icon="tabler:book" class="w-5 h-5" />
              <a-button @click.stop="deleteNode(id)" type="text" size="small" danger>
                <template #icon><Icon icon="tabler:x" class="w-3 h-3" /></template>
              </a-button>
            </div>
            <div class="font-medium">{{ data.title }}</div>
            <div class="text-xs opacity-80 mt-1" v-if="data.description">{{ data.description }}</div>
            <div class="text-xs opacity-60 mt-2" v-if="data.wordCount">字数: {{ data.wordCount }}</div>
          </div>
        </template>

        <template #node-character="{ data, id }">
          <div class="character-node bg-green-500 text-white rounded-lg p-4 shadow-lg min-w-40">
            <div class="flex items-center justify-between mb-2">
              <Icon icon="tabler:user" class="w-5 h-5" />
              <a-button @click.stop="deleteNode(id)" type="text" size="small" danger>
                <template #icon><Icon icon="tabler:x" class="w-3 h-3" /></template>
              </a-button>
            </div>
            <div class="font-medium">{{ data.name }}</div>
            <div class="text-xs opacity-80 mt-1" v-if="data.role">{{ data.role }}</div>
            <div class="text-xs opacity-60 mt-2" v-if="data.relationship">关系: {{ data.relationship }}</div>
          </div>
        </template>

        <!-- 迷你地图 -->
        <MiniMap :height="120" :width="200" position="bottom-right" />
        
        <!-- 控制面板 -->
        <Controls :show-zoom="true" :show-fit-view="true" :show-interactive="true" />
        
        <!-- 背景 -->
        <Background pattern="dots" :gap="20" />
      </VueFlow>
    </div>

    <!-- 节点编辑对话框 -->
    <a-modal 
      v-model:open="editModalVisible" 
      :title="editingNode?.type === 'chapter' ? '编辑章节' : '编辑角色'"
      @ok="updateNode"
      width="500px"
    >
      <div v-if="editingNode?.type === 'chapter'" class="space-y-4">
        <div>
          <label class="block text-sm font-medium mb-1">章节标题</label>
          <a-input v-model:value="editForm.title" placeholder="输入章节标题" />
        </div>
        <div>
          <label class="block text-sm font-medium mb-1">章节描述</label>
          <a-textarea v-model:value="editForm.description" :rows="3" placeholder="输入章节描述" />
        </div>
        <div>
          <label class="block text-sm font-medium mb-1">预计字数</label>
          <a-input-number v-model:value="editForm.wordCount" placeholder="0" style="width: 100%" />
        </div>
      </div>
      
      <div v-if="editingNode?.type === 'character'" class="space-y-4">
        <div>
          <label class="block text-sm font-medium mb-1">角色姓名</label>
          <a-input v-model:value="editForm.name" placeholder="输入角色姓名" />
        </div>
        <div>
          <label class="block text-sm font-medium mb-1">角色设定</label>
          <a-input v-model:value="editForm.role" placeholder="主角/配角/反派等" />
        </div>
        <div>
          <label class="block text-sm font-medium mb-1">人物关系</label>
          <a-input v-model:value="editForm.relationship" placeholder="与主角的关系" />
        </div>
      </div>
    </a-modal>
  </div>
</template>

<script setup>
import { ref, nextTick } from 'vue'
import { VueFlow, useVueFlow } from '@vue-flow/core'
import { MiniMap } from '@vue-flow/minimap'
import { Controls } from '@vue-flow/controls'
import { Background } from '@vue-flow/background'
import { Icon } from '@iconify/vue'
import { message } from 'ant-design-vue'

// 样式导入
import '@vue-flow/core/dist/style.css'
import '@vue-flow/core/dist/theme-default.css'
import '@vue-flow/minimap/dist/style.css'
import '@vue-flow/controls/dist/style.css'

const { addNodes, addEdges, removeNodes, removeEdges, toObject, fromObject, getNodes, getEdges } = useVueFlow()

// 节点和边的数据
const nodes = ref([
  {
    id: '1',
    type: 'chapter',
    position: { x: 100, y: 100 },
    data: { 
      title: '第一章：开端',
      description: '故事的开始，介绍主角和背景',
      wordCount: 3000
    }
  },
  {
    id: '2', 
    type: 'character',
    position: { x: 400, y: 100 },
    data: {
      name: '李明',
      role: '主角',
      relationship: '故事核心人物'
    }
  }
])

const edges = ref([
  {
    id: 'e1-2',
    source: '1',
    target: '2',
    label: '主角登场',
    type: 'smoothstep'
  }
])

// 编辑相关
const editModalVisible = ref(false)
const editingNode = ref(null)
const editForm = ref({})

// 节点操作
let nodeIdCounter = 3

const addChapterNode = () => {
  const newNode = {
    id: `chapter_${nodeIdCounter++}`,
    type: 'chapter',
    position: { x: Math.random() * 400 + 100, y: Math.random() * 300 + 100 },
    data: {
      title: `第${nodeIdCounter-2}章`,
      description: '',
      wordCount: 0
    }
  }
  addNodes([newNode])
  message.success('章节节点已添加')
}

const addCharacterNode = () => {
  const newNode = {
    id: `character_${nodeIdCounter++}`,
    type: 'character',
    position: { x: Math.random() * 400 + 100, y: Math.random() * 300 + 100 },
    data: {
      name: '新角色',
      role: '',
      relationship: ''
    }
  }
  addNodes([newNode])
  message.success('角色节点已添加')
}

const deleteNode = (nodeId) => {
  removeNodes([nodeId])
  // 同时删除相关的边
  const edgesToRemove = getEdges().value.filter(edge => 
    edge.source === nodeId || edge.target === nodeId
  )
  if (edgesToRemove.length > 0) {
    removeEdges(edgesToRemove.map(edge => edge.id))
  }
  message.success('节点已删除')
}

// 节点点击编辑
const onNodeClick = ({ node }) => {
  editingNode.value = node
  editForm.value = { ...node.data }
  editModalVisible.value = true
}

// 更新节点
const updateNode = () => {
  if (!editingNode.value) return
  
  const updatedNodes = getNodes().value.map(node => {
    if (node.id === editingNode.value.id) {
      return {
        ...node,
        data: { ...editForm.value }
      }
    }
    return node
  })
  
  nodes.value = updatedNodes
  editModalVisible.value = false
  message.success('节点已更新')
}

// 边操作
const onConnect = (connection) => {
  const newEdge = {
    id: `e${connection.source}-${connection.target}`,
    source: connection.source,
    target: connection.target,
    label: '关联',
    type: 'smoothstep'
  }
  addEdges([newEdge])
}

const onEdgeClick = ({ edge }) => {
  // 可以在这里添加编辑边的逻辑
  console.log('Edge clicked:', edge)
}

// 数据变化监听
const onNodesChange = (changes) => {
  console.log('Nodes changed:', changes)
}

const onEdgesChange = (changes) => {
  console.log('Edges changed:', changes)
}

// 保存和加载
const saveGraph = () => {
  const graphData = toObject()
  localStorage.setItem('novel-outline-graph', JSON.stringify(graphData))
  message.success('大纲已保存到本地')
}

const loadGraph = () => {
  const savedData = localStorage.getItem('novel-outline-graph')
  if (savedData) {
    try {
      const graphData = JSON.parse(savedData)
      fromObject(graphData)
      message.success('大纲已加载')
    } catch (error) {
      message.error('加载失败，数据格式错误')
    }
  } else {
    message.info('没有找到保存的数据')
  }
}

const clearGraph = () => {
  nodes.value = []
  edges.value = []
  nodeIdCounter = 1
  message.success('画布已清空')
}
</script>

<style scoped>
.vue-flow-container {
  height: 100%;
}

.chapter-node {
  border: 2px solid #3b82f6;
}

.character-node {
  border: 2px solid #10b981;
}

.chapter-node:hover,
.character-node:hover {
  transform: scale(1.02);
  transition: transform 0.2s ease;
}

/* 自定义连接线样式 */
:deep(.vue-flow__edge) {
  stroke: #6b7280;
  stroke-width: 2px;
}

:deep(.vue-flow__edge.selected) {
  stroke: #3b82f6;
  stroke-width: 3px;
}

/* 背景网格样式 */
:deep(.vue-flow__background) {
  background-color: #f9fafb;
}

:deep(.vue-flow__background pattern circle) {
  fill: #e5e7eb;
}
</style>