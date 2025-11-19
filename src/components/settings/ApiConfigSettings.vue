<template>
  <div class="api-config-settings">
    <a-card title="自定义 API 配置" :bordered="false">
      <p class="description">
        配置您自己的 API 地址和密钥。此配置仅保存在本地浏览器，不会上传到服务器。
      </p>
      
      <a-form :model="formState" :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }">
        <a-form-item label="API 地址">
          <a-input 
            v-model:value="formState.apiUrl" 
            placeholder="例如: https://yunwu.ai/v1/chat/completions"
            :disabled="!formState.enabled"
          />
          <div class="hint">完整的 API 地址（包含 /v1/chat/completions 或 /v1/messages）</div>
        </a-form-item>
        
        <a-form-item label="API Key">
          <a-input-password 
            v-model:value="formState.apiKey" 
            placeholder="sk-xxxxxxxxxxxxx"
            :disabled="!formState.enabled"
          />
          <div class="hint">您的 API 密钥</div>
        </a-form-item>
        
        <a-form-item label="启用自定义配置">
          <a-switch v-model:checked="formState.enabled" @change="handleToggle" />
          <div class="hint">
            {{ formState.enabled ? '已启用：使用自定义配置' : '已禁用：使用系统默认配置' }}
          </div>
        </a-form-item>
        
        <a-form-item :wrapper-col="{ offset: 6, span: 18 }">
          <a-space>
            <a-button type="primary" @click="handleSave" :loading="saving">
              保存配置
            </a-button>
            <a-button @click="handleClear">
              清除配置
            </a-button>
            <a-button @click="handleTest" :loading="testing">
              测试连接
            </a-button>
          </a-space>
        </a-form-item>
      </a-form>
      
      <a-alert
        v-if="testResult"
        :message="testResult.success ? '连接成功' : '连接失败'"
        :description="testResult.message"
        :type="testResult.success ? 'success' : 'error'"
        show-icon
        closable
        @close="testResult = null"
        style="margin-top: 16px"
      />
    </a-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import { 
  getCustomApiConfig, 
  saveCustomApiConfig, 
  clearCustomApiConfig,
  hasCustomApiConfig 
} from '@/utils/apiConfig'

const formState = reactive({
  apiUrl: '',
  apiKey: '',
  enabled: false
})

const saving = ref(false)
const testing = ref(false)
const testResult = ref(null)

// 加载已保存的配置
onMounted(() => {
  const config = getCustomApiConfig()
  if (config) {
    formState.apiUrl = config.apiUrl || ''
    formState.apiKey = config.apiKey || ''
    formState.enabled = hasCustomApiConfig()
  }
})

// 切换启用/禁用
const handleToggle = (enabled) => {
  if (!enabled) {
    // 禁用时清除配置
    handleClear()
  }
}

// 保存配置
const handleSave = () => {
  if (formState.enabled) {
    if (!formState.apiUrl || !formState.apiKey) {
      message.warning('请填写完整的 API 地址和密钥')
      return
    }
    
    // 验证 URL 格式
    try {
      new URL(formState.apiUrl)
    } catch (e) {
      message.error('API 地址格式不正确，请输入完整的 URL（如: https://yunwu.ai/v1/chat/completions）')
      return
    }
    
    // 验证 URL 是否包含必要的路径
    const url = formState.apiUrl.toLowerCase()
    if (!url.includes('/chat/completions') && !url.includes('/messages')) {
      message.warning('建议使用完整的 API 地址（如: /v1/chat/completions 或 /v1/messages）')
    }
  }
  
  saving.value = true
  try {
    if (formState.enabled) {
      saveCustomApiConfig(formState.apiUrl, formState.apiKey)
      message.success('配置已保存')
    } else {
      clearCustomApiConfig()
      message.success('配置已清除')
    }
  } catch (error) {
    message.error('保存失败：' + error.message)
  } finally {
    saving.value = false
  }
}

// 清除配置
const handleClear = () => {
  clearCustomApiConfig()
  formState.apiUrl = ''
  formState.apiKey = ''
  formState.enabled = false
  testResult.value = null
  message.success('配置已清除')
}

// 从完整 API 地址提取基础 URL
const extractBaseUrl = (fullUrl) => {
  try {
    // 移除 /v1/chat/completions, /v1/messages 等后缀
    const url = fullUrl.trim()
    const patterns = [
      '/v1/chat/completions',
      '/v1/messages',
      '/chat/completions',
      '/messages'
    ]
    
    let baseUrl = url
    for (const pattern of patterns) {
      if (baseUrl.endsWith(pattern)) {
        baseUrl = baseUrl.slice(0, -pattern.length)
        break
      }
    }
    
    // 确保没有尾部斜杠
    return baseUrl.replace(/\/+$/, '')
  } catch (error) {
    return fullUrl
  }
}

// 测试连接
const handleTest = async () => {
  if (!formState.apiUrl || !formState.apiKey) {
    message.warning('请先填写完整的 API 配置')
    return
  }
  
  testing.value = true
  testResult.value = null
  
  try {
    // 从完整地址中提取基础 URL，然后拼接 /v1/models 来测试
    const baseUrl = extractBaseUrl(formState.apiUrl)
    const testUrl = `${baseUrl}/v1/models`
    
    const response = await fetch(testUrl, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${formState.apiKey}`,
        'Content-Type': 'application/json'
      },
      signal: AbortSignal.timeout(10000) // 10秒超时
    })
    
    if (response.ok) {
      const data = await response.json()
      testResult.value = {
        success: true,
        message: `连接成功！检测到 ${data.data?.length || 0} 个可用模型`
      }
    } else {
      testResult.value = {
        success: false,
        message: `连接失败：${response.status} ${response.statusText}`
      }
    }
  } catch (error) {
    // 处理常见错误
    let errorMsg = '无法连接到 API'
    if (error.name === 'TypeError' && error.message.includes('Failed to fetch')) {
      errorMsg = '网络错误或跨域问题，请检查 API 地址是否正确'
    } else if (error.name === 'TimeoutError') {
      errorMsg = '连接超时，请检查网络或 API 地址'
    } else {
      errorMsg = error.message || '未知错误'
    }
    
    testResult.value = {
      success: false,
      message: errorMsg
    }
  } finally {
    testing.value = false
  }
}
</script>

<style scoped>
.api-config-settings {
  max-width: 800px;
  margin: 0 auto;
  padding: 24px;
}

.api-config-settings .description {
  color: #666;
  margin-bottom: 24px;
  line-height: 1.6;
}

.api-config-settings .hint {
  font-size: 12px;
  color: #999;
  margin-top: 4px;
}
</style>

