<template>
  <div class="export-panel">
    <div class="export-buttons">
      <button
        class="export-btn export-btn--csv"
        :disabled="isExporting"
        @click="$emit('export-csv')"
        :title="'导出当前视野为 CSV'"
      >
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round">
          <path d="M7 1v10M3 8l4 5 4-5"/>
          <path d="M1 13h12"/>
        </svg>
        CSV
      </button>

      <button
        class="export-btn export-btn--geojson"
        :disabled="isExporting"
        @click="$emit('export-geojson')"
        :title="'导出当前视野为 GeoJSON'"
      >
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round">
          <path d="M7 1v10M3 8l4 5 4-5"/>
          <path d="M1 13h12"/>
        </svg>
        GeoJSON
      </button>
    </div>

    <!-- Exporting indicator -->
    <div v-if="isExporting" class="export-status">
      <div class="mini-spinner"></div>
      导出中...
    </div>

    <!-- Error -->
    <div v-if="error" class="export-status export-error" @click="clearError">
      {{ error }}
    </div>

    <!-- Count info -->
    <div v-if="exportCount != null" class="export-count">
      上次导出 {{ exportCount.toLocaleString() }} 条记录
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

defineProps<{
  isExporting: boolean
  error?: string | null
  exportCount?: number | null
}>()

const emit = defineEmits<{
  'export-csv': []
  'export-geojson': []
  'clear-error': []
}>()

function clearError() {
  emit('clear-error')
}
</script>

<style scoped>
.export-panel {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
}

.export-buttons {
  display: flex;
  gap: 6px;
}

.export-btn {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 6px 12px;
  border: 1px solid #d0d5dd;
  border-radius: 6px;
  background: #fff;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.15s;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
}

.export-btn:hover:not(:disabled) {
  border-color: #1a73e8;
  color: #1a73e8;
  box-shadow: 0 2px 6px rgba(26, 115, 232, 0.15);
}

.export-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.export-btn--csv { color: #27ae60; }
.export-btn--geojson { color: #1a73e8; }

.export-status {
  font-size: 11px;
  padding: 4px 10px;
  background: #f0f4f8;
  border-radius: 4px;
  color: #666;
  display: flex;
  align-items: center;
  gap: 6px;
}

.export-error {
  background: #fdf0ef;
  color: #e74c3c;
  cursor: pointer;
}

.mini-spinner {
  width: 10px;
  height: 10px;
  border: 2px solid #d0d5dd;
  border-top-color: #1a73e8;
  border-radius: 50%;
  animation: spin 0.6s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.export-count {
  font-size: 10px;
  color: #bbb;
}
</style>
