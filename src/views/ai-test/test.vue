<template>
  <AIButton component-key="basics" :center-mode="false" />
  <div class="w-[460px] h-[500px]">
    <chat />
  </div>
</template>

<script setup>
import chat from '@/components/AI/chat/chat.vue'
import { ref } from 'vue'
const dialogVisible = ref(false)
const handleClose = () => {
  dialogVisible.value = false
}
</script>

<style scoped>
</style>