<template>
  <div class="feature-overlay" ref="overlayEl" :class="{ 'feature-overlay--left': alignLeft }">
    <div class="overlay-content">
      <button class="overlay-close" @click="$emit('close')" title="关闭">✕</button>

      <h4 class="overlay-name">{{ poi?.name || '未知' }}</h4>

      <span
        v-if="poi?.categoryName"
        class="category-badge"
        :style="{ background: categoryColor }"
      >
        {{ poi.categoryName }}
      </span>

      <div class="overlay-address" v-if="poi?.address">
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.2">
          <path d="M10.5 5c0 3.5-4.5 6.5-4.5 6.5S1.5 8.5 1.5 5a4.5 4.5 0 0 1 9 0z"/>
          <circle cx="6" cy="5" r="1.5"/>
        </svg>
        {{ poi.address }}
      </div>

      <div class="overlay-actions">
        <button class="action-btn action-btn--detail" @click="$emit('detail')">
          查看详情
        </button>
        <button class="action-btn action-btn--buffer" @click="$emit('buffer', poi)">
          以此为中心分析
        </button>
      </div>
    </div>

    <div class="overlay-arrow"></div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'

const CATEGORY_COLORS: Record<string, string> = {
  '教育': '#4A90D9',
  '医疗': '#E8553D',
  '商业': '#F39C12',
  '交通': '#8E44AD',
  '文旅': '#27AE60',
}

const props = defineProps<{
  poi?: {
    name?: string
    categoryName?: string
    address?: string
    lon?: number
    lat?: number
  }
  poiId?: number
}>()

defineEmits<{
  close: []
  detail: []
  buffer: [poi: any]
}>()

const alignLeft = ref(false)
const overlayEl = ref<HTMLDivElement>()

const categoryColor = computed(() => {
  const name = props.poi?.categoryName || ''
  return CATEGORY_COLORS[name] || '#3388ff'
})

// Auto-adjust position when near the right edge
function checkPosition() {
  if (!overlayEl.value) return
  const rect = overlayEl.value.getBoundingClientRect()
  if (rect.right > window.innerWidth) {
    alignLeft.value = true
  } else if (rect.left < 0) {
    alignLeft.value = false
  }
}

onMounted(() => {
  checkPosition()
  window.addEventListener('resize', checkPosition)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', checkPosition)
})
</script>

<style scoped>
.feature-overlay {
  position: absolute;
  bottom: -8px;
  left: 50%;
  transform: translate(-50%, 100%);
  z-index: 500;
  min-width: 200px;
  max-width: 280px;
}

.feature-overlay--left {
  left: auto;
  right: 0;
  transform: translate(0, 100%);
}

.overlay-content {
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
  padding: 12px;
  position: relative;
}

.overlay-close {
  position: absolute;
  top: 6px;
  right: 8px;
  background: none;
  border: none;
  font-size: 12px;
  color: #999;
  cursor: pointer;
  padding: 2px;
}

.overlay-close:hover {
  color: #333;
}

.overlay-name {
  margin: 0 0 6px;
  font-size: 14px;
  font-weight: 600;
  color: #0a1628;
  padding-right: 16px;
  line-height: 1.3;
}

.category-badge {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 10px;
  color: #fff;
  font-size: 11px;
  margin-bottom: 6px;
}

.overlay-address {
  display: flex;
  align-items: flex-start;
  gap: 4px;
  font-size: 12px;
  color: #666;
  line-height: 1.4;
  margin-bottom: 10px;
}

.overlay-address svg {
  margin-top: 2px;
  flex-shrink: 0;
  color: #999;
}

.overlay-actions {
  display: flex;
  gap: 6px;
}

.action-btn {
  padding: 5px 12px;
  border: 1px solid #d0d5dd;
  border-radius: 4px;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.15s;
  background: #fff;
  white-space: nowrap;
}

.action-btn:hover {
  border-color: #1a73e8;
  color: #1a73e8;
}

.action-btn--buffer {
  background: #1a73e8;
  color: #fff;
  border-color: #1a73e8;
}

.action-btn--buffer:hover {
  background: #1557b0;
  border-color: #1557b0;
}

.overlay-arrow {
  width: 12px;
  height: 12px;
  background: #fff;
  transform: translateY(-6px) rotate(45deg);
  margin: 0 auto;
  box-shadow: 0 0 6px rgba(0, 0, 0, 0.1);
}
</style>
