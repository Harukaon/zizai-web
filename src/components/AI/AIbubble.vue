<template>
    <Transition 
        enter-active-class="transition duration-300 ease-out"
        enter-from-class="opacity-0 transform translate-y-2"
        leave-active-class="transition duration-300 ease-in"
        leave-to-class="opacity-0 transform translate-y-2"
    >
        <div 
            v-if="shouldShow" 
            class="fixed bg-gradient-to-b min-h-[30px] max-h-[80vh] min-w-[40px] max-w-[80vh] from-gray-100 to-white rounded-2xl border border-gray-200/80 overflow-hidden z-50 shadow-[0_10px_40px_-15px_rgba(0,0,0,0.2)]"
            :style="{ left: `${store.position.x}px`, top: `${store.position.y}px` }"
            ref="bubbleRef"
        >
            <!-- 气泡尖角，只在非居中模式下显示 -->
            <div v-if="!centerMode" class="absolute -top-2 left-4 w-4 h-4 bg-gradient-to-tr from-gray-900 to-gray-800 rotate-45"></div>
            
            <!-- 标头部分 - 更紧凑的设计 -->
            <div 
                class="flex justify-between items-center px-4  bg-gradient-to-r from-gray-900 via-gray-800 to-gray-900 text-white cursor-move touch-none"
                @mousedown="startDrag"
                @touchstart="startDrag"
                ref="headerRef"
            >
                <div class="flex items-center gap-1.5 select-none">
                    <div class="w-4 h-4 rounded-full bg-gray-700 flex items-center justify-center">
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-2.5 w-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"></path>
                        </svg>
                    </div>
                    <span class="font-medium text-xs">WordCraft AI</span>
                </div>
                
                <button 
                    @click.stop="closeBubble"
                    @touchend.prevent="closeBubble"
                    class="text-gray-400 hover:text-white p-2 rounded-full hover:bg-gray-700 transition-colors touch-manipulation"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                        <path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd" />
                    </svg>
                </button>
            </div>
            
            <!-- 内容区域 - 动态组件 -->
            <div class="p-5">
                <component 
                    :is="currentComponent" 
                    v-if="currentComponent"
                    v-bind="componentProps"
                    @close="closeBubble"
                />
            </div>
        </div>
    </Transition>
</template>

<script setup>
import { ref, defineProps, defineEmits, onMounted, onBeforeUnmount, watch, computed, nextTick } from 'vue'
import { useAIBubbleStore } from '@/stores/aiBubbleStore'
import { getBubbleComponent } from './bubble-components'

const props = defineProps({
    modelValue: {
        type: Boolean,
        default: false
    },
    componentKey: {
        type: String,
        required: true
    },
    componentProps: {
        type: Object,
        default: () => ({})
    },
    buttonRef: {
        type: Object,
        required: true
    },
    centerMode: {
        type: Boolean,
        default: false
    }
})

const emit = defineEmits(['update:modelValue'])

const store = useAIBubbleStore()
const bubbleRef = ref(null)
const headerRef = ref(null)
const isDragging = ref(false)
const initialMousePos = ref({ x: 0, y: 0 })
const initialBubblePos = ref({ x: 0, y: 0 })

// 获取当前组件配置
const currentComponentConfig = computed(() => getBubbleComponent(props.componentKey))

// 当前显示的组件
const currentComponent = computed(() => currentComponentConfig.value?.component)

// 当前组件标题
const currentComponentTitle = computed(() => currentComponentConfig.value?.title || 'WordCraft AI')

// 为当前实例生成唯一ID
const instanceId = Symbol('bubble-instance')

// 计算当前实例是否应该显示
const shouldShow = computed(() => {
    return props.modelValue && store.isVisible && store.activeId === instanceId
})

// 计算初始位置
const calculateInitialPosition = () => {
    if (props.centerMode) {
        
        const viewportWidth = document.documentElement.clientWidth;
        const viewportHeight = document.documentElement.clientHeight;
        const bubble = bubbleRef.value;
        
        if (!bubble) return { x: viewportWidth / 2, y: viewportHeight / 2 };
        
        // 确保在获取尺寸前元素已渲染
        const bubbleWidth = bubble.offsetWidth;
        const bubbleHeight = bubble.offsetHeight;
        
        // 计算居中位置
        const x = (viewportWidth - bubbleWidth) / 2;
        const y = (viewportHeight - bubbleHeight) / 2;
        
        return { 
            x: Math.max(10, x),  // 保留10px左边距
            y: Math.max(10, y)   // 保留10px上边距
        };
    }
    
    // 原有的跟随按钮逻辑
    if (!props.buttonRef) return { x: 0, y: 0 };
    
    const buttonRect = props.buttonRef.getBoundingClientRect();
    const bubble = bubbleRef.value;
    
    if (!bubble) return { x: buttonRect.left, y: buttonRect.bottom + 10 };
    
    // 确保在获取尺寸前元素已渲染
    const bubbleWidth = bubble.offsetWidth;
    const bubbleHeight = bubble.offsetHeight;
    
    // 计算初始位置（基于视口）
    let x = buttonRect.left;
    let y = buttonRect.bottom + 10;
    
    // 右侧越界检查
    if (x + bubbleWidth > document.documentElement.clientWidth) {
        x = document.documentElement.clientWidth - bubbleWidth;
    }
    
    // 底部越界检查
    if (y + bubbleHeight > document.documentElement.clientHeight) {
        y = buttonRect.top - bubbleHeight - 10;
        // 如果上方空间也不够，强制顶部对齐
        if (y < 0) y = 10;
    }
    
    // 最终边界检查
    x = Math.max(10, x); // 保留10px左边距
    y = Math.max(10, y); // 保留10px上边距
    
    return { x, y };
}

// 更新气泡位置的函数
const updateBubblePosition = (x, y) => {
    if (!bubbleRef.value) return;
    
    const viewportWidth = document.documentElement.clientWidth;
    const viewportHeight = document.documentElement.clientHeight;
    const bubbleRect = bubbleRef.value.getBoundingClientRect();
    
    // 计算边界时考虑完整的视口尺寸
    const maxX = viewportWidth - bubbleRect.width;
    const maxY = viewportHeight - bubbleRect.height;
    
    // 确保位置在视口内
    const boundedX = Math.max(0, Math.min(x, maxX));
    const boundedY = Math.max(0, Math.min(y, maxY));
    
    store.updatePosition(boundedX, boundedY);
}

// 监听 modelValue 变化
watch(() => props.modelValue, (newVal) => {
    if (newVal) {
        store.showBubble(instanceId);
        // 在下一个 tick 计算初始位置
        nextTick(() => {
            const initialPos = calculateInitialPosition();
            store.updatePosition(initialPos.x, initialPos.y);
        });
    } else {
        store.hideBubble(instanceId);
    }
})

const closeBubble = () => {
    emit('update:modelValue', false)
}

// 获取事件的坐标
const getEventCoordinates = (event) => {
    if (event.touches && event.touches[0]) {
        // 触摸事件
        return {
            x: event.touches[0].clientX,
            y: event.touches[0].clientY
        }
    }
    // 鼠标事件
    return {
        x: event.clientX,
        y: event.clientY
    }
}

const startDrag = (event) => {
    // 如果点击的是关闭按钮或其子元素，不启动拖动
    if (event.target.closest('button')) {
        return
    }

    // 确保点击的是标题栏
    if (headerRef.value && (event.target === headerRef.value || headerRef.value.contains(event.target))) {
        isDragging.value = true
        
        const coords = getEventCoordinates(event)
        
        // 记录初始位置
        initialMousePos.value = {
            x: coords.x,
            y: coords.y
        }
        
        // 记录初始气泡位置
        initialBubblePos.value = {
            x: store.position.x,
            y: store.position.y
        }
        
        // 防止文本被选中和默认行为
        event.preventDefault()
    }
}

const onMove = (event) => {
    if (isDragging.value) {
        const coords = getEventCoordinates(event)
        
        // 计算移动距离
        const deltaX = coords.x - initialMousePos.value.x
        const deltaY = coords.y - initialMousePos.value.y
        
        updateBubblePosition(
            initialBubblePos.value.x + deltaX,
            initialBubblePos.value.y + deltaY
        )
    }
}

const stopDrag = () => {
    isDragging.value = false
}

// 监听关闭事件
const onBubbleClose = (event) => {
    if (event.detail.closedId === instanceId) {
        emit('update:modelValue', false)
    }
}

// 添加窗口大小改变的监听
const onWindowResize = () => {
    if (bubbleRef.value && shouldShow.value) {
        updateBubblePosition(store.position.x, store.position.y);
    }
}

// 添加和移除全局事件监听器
onMounted(() => {
    // 鼠标事件
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', stopDrag)
    // 触摸事件
    window.addEventListener('touchmove', onMove, { passive: false })
    window.addEventListener('touchend', stopDrag)
    window.addEventListener('touchcancel', stopDrag)
    // 气泡关闭事件
    window.addEventListener('bubble-close', onBubbleClose)
    window.addEventListener('resize', onWindowResize)
})

onBeforeUnmount(() => {
    // 移除鼠标事件
    window.removeEventListener('mousemove', onMove)
    window.removeEventListener('mouseup', stopDrag)
    // 移除触摸事件
    window.removeEventListener('touchmove', onMove)
    window.removeEventListener('touchend', stopDrag)
    window.removeEventListener('touchcancel', stopDrag)
    // 移除气泡关闭事件
    window.removeEventListener('bubble-close', onBubbleClose)
    window.removeEventListener('resize', onWindowResize)
    store.hideBubble(instanceId)
})
</script>
  