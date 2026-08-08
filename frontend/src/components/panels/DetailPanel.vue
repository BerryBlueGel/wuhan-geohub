<template>
  <div class="detail-panel">
    <div class="detail-body">
      <h3 class="poi-name">{{ poi.name }}</h3>

      <span class="category-badge" :style="{ background: poi.categoryColor || '#3388ff' }">
        {{ poi.categoryName || '未知分类' }}
      </span>

      <div class="detail-fields">
        <div class="field">
          <span class="field-label">地址</span>
          <span class="field-value">{{ poi.address || '未知' }}</span>
        </div>
        <div class="field">
          <span class="field-label">所属区县</span>
          <span class="field-value">{{ poi.districtName || '未知' }}</span>
        </div>
        <div class="field">
          <span class="field-label">数据来源</span>
          <span class="field-value">
            <span class="source-badge" :class="'source-' + (poi.source || 'unknown')">
              {{ poi.source === 'osm' ? 'OpenStreetMap' : poi.source === 'manual' ? '手动标注' : poi.source || '未知' }}
            </span>
          </span>
        </div>
        <div class="field">
          <span class="field-label">坐标</span>
          <span class="field-value mono">{{ poi.lon?.toFixed(4) }}, {{ poi.lat?.toFixed(4) }}</span>
        </div>
      </div>

      <button class="buffer-btn" @click="$emit('buffer', poi)">
        📍 设为分析中心
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Poi } from '@/api/types'

defineProps<{ poi: Poi }>()
defineEmits<{ buffer: [poi: Poi] }>()
</script>

<style scoped>
.detail-panel {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.detail-body {
  flex: 1;
  padding: 16px;
  overflow-y: auto;
}

.poi-name {
  font-size: 18px;
  font-weight: 600;
  color: var(--color-navy, #0a1628);
  margin: 0 0 8px;
}

.category-badge {
  display: inline-block;
  padding: 3px 10px;
  border-radius: 12px;
  color: #fff;
  font-size: 12px;
  margin-bottom: 16px;
}

.detail-fields {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.field-label {
  font-size: 11px;
  font-weight: 600;
  color: #999;
  text-transform: uppercase;
}

.field-value {
  font-size: 14px;
  color: #333;
}

.mono {
  font-family: 'Courier New', monospace;
  font-size: 13px;
}

.source-badge {
  display: inline-block;
  padding: 1px 8px;
  border-radius: 3px;
  font-size: 12px;
}

.source-osm { background: #e8f5e9; color: #2e7d32; }
.source-manual { background: #fff3e0; color: #e65100; }

.buffer-btn {
  margin-top: 20px;
  width: 100%;
  padding: 10px;
  border: none;
  border-radius: 6px;
  background: var(--color-water-blue, #1a73e8);
  color: #fff;
  font-size: 14px;
  cursor: pointer;
  transition: background 0.2s;
}

.buffer-btn:hover {
  background: #1557b0;
}
</style>
