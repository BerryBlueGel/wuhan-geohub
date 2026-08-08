<template>
  <div class="spatial-panel">
    <div class="panel-header">
      <h4>空间分析结果</h4>
      <button class="close-btn" @click="$emit('close')">✕</button>
    </div>

    <!-- No results yet -->
    <div v-if="!clientResult && !serverResult && !isAnalyzing" class="empty-state">
      <p>在地图上绘制范围以开始分析</p>
    </div>

    <!-- Results -->
    <template v-if="clientResult || serverResult">
      <table class="compare-table">
        <thead>
          <tr>
            <th>指标</th>
            <th>Turf.js (前端即时)</th>
            <th>PostGIS (后端精确)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>命中 POI 数</td>
            <td class="val-turf">{{ clientResult?.poiCount ?? '-' }}</td>
            <td class="val-postgis">{{ serverResult?.totalCount ?? '...' }}</td>
          </tr>
          <tr>
            <td>计算耗时</td>
            <td class="val-turf">{{ comparison?.clientTimeMs?.toFixed(1) ?? '-' }}ms</td>
            <td class="val-postgis">{{ comparison?.serverTimeMs?.toFixed(1) ?? '-' }}ms</td>
          </tr>
        </tbody>
      </table>

      <!-- Client-side category breakdown -->
      <div v-if="clientResult?.categoryBreakdown && clientResult.categoryBreakdown.length > 0" class="category-breakdown">
        <h5>分类分布 (Turf.js)</h5>
        <div class="stat-row" v-for="cat in clientResult.categoryBreakdown" :key="cat.categoryName">
          <span class="stat-name">{{ cat.categoryName }}</span>
          <span class="stat-bar-wrap">
            <span class="stat-bar" :style="{ width: barWidth(cat.count, clientResult.poiCount) }"></span>
          </span>
          <span class="stat-count">{{ cat.count }}</span>
        </div>
      </div>

      <!-- Server-side category breakdown -->
      <div v-if="serverResult?.categoryStats && Object.keys(serverResult.categoryStats).length > 0" class="category-breakdown">
        <h5>分类分布 (PostGIS)</h5>
        <div class="stat-row" v-for="(count, name) in serverResult.categoryStats" :key="name">
          <span class="stat-name">{{ name }}</span>
          <span class="stat-bar-wrap">
            <span class="stat-bar" :style="{ width: barWidth(count, serverResult.totalCount) }"></span>
          </span>
          <span class="stat-count">{{ count }}</span>
        </div>
      </div>

      <div v-if="comparison && comparison.clientCount !== comparison.serverCount" class="diff-note">
        <strong>差异说明：</strong>{{ comparison.diffExplanation }}
      </div>
    </template>

    <div v-if="isAnalyzing" class="loading">PostGIS 查询中...</div>
  </div>
</template>

<script setup lang="ts">
import type { ClientSpatialResult, ServerSpatialResult, SpatialComparison } from '@/api/types'

defineProps<{
  clientResult: ClientSpatialResult | null
  serverResult: ServerSpatialResult | null
  comparison: SpatialComparison | null
  isAnalyzing: boolean
}>()

defineEmits<{ close: [] }>()

function barWidth(count: number, total: number): string {
  if (!total) return '0%'
  return ((count / total) * 100).toFixed(1) + '%'
}
</script>

<style scoped>
.spatial-panel {
  position: absolute;
  right: 400px;
  top: 70px;
  width: 360px;
  max-height: 80vh;
  overflow-y: auto;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 4px 16px rgba(0,0,0,0.15);
  z-index: 200;
}

.panel-header { display: flex; justify-content: space-between; align-items: center; padding: 12px 16px; border-bottom: 1px solid #eef2f7; }
.panel-header h4 { margin: 0; font-size: 14px; color: var(--color-navy, #0a1628); }
.close-btn { background: none; border: none; font-size: 16px; cursor: pointer; color: #999; }

.empty-state { padding: 24px 16px; text-align: center; color: #999; font-size: 13px; }

.compare-table { width: 100%; border-collapse: collapse; margin: 10px 0; }
.compare-table th, .compare-table td { padding: 8px 16px; text-align: center; font-size: 13px; border-bottom: 1px solid #eef2f7; }
.compare-table th { font-weight: 600; color: #666; font-size: 11px; text-transform: uppercase; }

.val-turf { color: #f39c12; font-weight: 600; }
.val-postgis { color: #27ae60; font-weight: 600; }

.category-breakdown { padding: 10px 16px; }
.category-breakdown h5 { font-size: 12px; margin: 0 0 8px; color: #666; }

.stat-row { display: flex; align-items: center; gap: 8px; margin-bottom: 4px; font-size: 12px; }
.stat-name { width: 40px; }
.stat-count { width: 30px; text-align: right; color: #666; }
.stat-bar-wrap { flex: 1; height: 8px; background: #eef2f7; border-radius: 4px; overflow: hidden; }
.stat-bar { height: 100%; background: var(--color-water-blue, #1a73e8); border-radius: 4px; transition: width 0.3s; }

.diff-note { margin: 8px 16px 12px; padding: 10px; background: #fff3cd; border-radius: 4px; font-size: 12px; color: #856404; line-height: 1.6; }
.loading { padding: 12px 16px; text-align: center; color: var(--color-water-blue, #1a73e8); font-size: 13px; }

@media (max-width: 768px) {
  .spatial-panel { right: 10px; top: auto; bottom: 10px; width: calc(100vw - 20px); max-height: 50vh; }
}
</style>
