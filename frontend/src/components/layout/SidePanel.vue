<template>
  <div class="side-panel" :class="{ 'side-panel--open': modelValue }">
    <div class="side-panel-inner">
      <div class="panel-header">
        <h3 class="panel-heading">{{ panelTitle }}</h3>
        <button class="panel-close-btn" @click="close" title="关闭面板">✕</button>
      </div>
      <div class="panel-body">
        <slot />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useUiStore } from '@/stores/uiStore'

const props = defineProps<{
  modelValue?: boolean
  title?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()

const uiStore = useUiStore()

const panelTitle = computed(() => {
  if (props.title) return props.title

  switch (uiStore.activePanel) {
    case 'detail': return 'POI 详情'
    case 'search': return '搜索'
    case 'analysis': return '空间分析'
    default: return '信息面板'
  }
})

function close() {
  emit('update:modelValue', false)
  uiStore.closePanel()
}
</script>

<style scoped>
.side-panel {
  position: absolute;
  top: 56px;
  right: 0;
  width: 360px;
  max-height: calc(100vh - 56px);
  background: #fff;
  box-shadow: -4px 0 16px rgba(0, 0, 0, 0.08);
  z-index: 90;
  transform: translateX(100%);
  transition: transform 0.3s ease;
  overflow: hidden;
  display: flex;
}

.side-panel--open {
  transform: translateX(0);
}

.side-panel-inner {
  width: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 16px;
  border-bottom: 1px solid #eef2f7;
  flex-shrink: 0;
}

.panel-heading {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: #0a1628;
}

.panel-close-btn {
  background: none;
  border: none;
  font-size: 14px;
  cursor: pointer;
  color: #999;
  padding: 2px;
  line-height: 1;
}

.panel-close-btn:hover {
  color: #333;
}

.panel-body {
  flex: 1;
  overflow-y: auto;
}

@media (max-width: 768px) {
  .side-panel {
    position: fixed;
    top: auto;
    bottom: 0;
    left: 0;
    right: 0;
    width: 100%;
    max-height: 60vh;
    transform: translateY(100%);
    border-radius: 16px 16px 0 0;
    box-shadow: 0 -4px 20px rgba(0, 0, 0, 0.12);
  }

  .side-panel--open {
    transform: translateY(0);
  }
}
</style>
