<template>
  <div class="district-info-panel">
    <div class="info-body">
      <!-- Loading -->
      <div v-if="loading" class="info-status">加载统计数据...</div>

      <!-- Error -->
      <div v-else-if="error" class="info-status info-error">{{ error }}</div>

      <!-- Stats -->
      <template v-else>
        <div class="dist-stat-row">
          <span class="dist-stat-label">行政代码</span>
          <span class="dist-stat-value">{{ districtCode }}</span>
        </div>
        <div v-if="props.metadata?.boundaryScope" class="dist-stat-row">
          <span class="dist-stat-label">边界口径</span>
          <span class="dist-stat-value dist-meta">{{ boundaryScopeLabel }}</span>
        </div>
        <div v-if="props.metadata?.dataSource" class="dist-stat-row">
          <span class="dist-stat-label">数据来源</span>
          <span class="dist-stat-value dist-meta">{{ props.metadata.dataSource }}</span>
        </div>
        <div v-if="props.metadata?.referenceAreaKm2" class="dist-stat-row">
          <span class="dist-stat-label">参考面积</span>
          <span class="dist-stat-value dist-meta">{{ props.metadata.referenceAreaKm2 }} km²</span>
        </div>
        <div class="dist-stat-row">
          <span class="dist-stat-label">POI 总数</span>
          <span class="dist-stat-value">{{ totalPois }}</span>
        </div>

        <h5 v-if="categoryStats.length > 0" class="category-title">分类分布</h5>
        <div v-for="cat in categoryStats" :key="cat.categoryName" class="cat-row">
          <span class="cat-name">{{ cat.categoryName }}</span>
          <span class="cat-bar-wrap">
            <span
              class="cat-bar"
              :style="{ width: barPercent(cat.count), backgroundColor: cat.color }"
            ></span>
          </span>
          <span class="cat-count">{{ cat.count }}</span>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { statisticsApi } from '@/api/modules/statistics'

const props = defineProps<{
  districtCode: string
  districtName: string
  metadata?: {
    dataSource?: string
    boundaryScope?: string
    referenceAreaKm2?: number
  }
}>()

const loading = ref(true)
const error = ref<string | null>(null)
const totalPois = ref(0)
const categoryStats = ref<{ categoryName: string; count: number; color: string }[]>([])
let maxCount = 0

const CATEGORY_COLORS: Record<string, string> = {
  教育: '#4A90D9',
  医疗: '#E8553D',
  商业: '#F39C12',
  交通: '#8E44AD',
  文旅: '#27AE60',
}

const boundaryScopeLabel = computed(() => {
  const scope = props.metadata?.boundaryScope
  if (scope === 'development_zone_inclusive') {
    return 'OSM行政管理边界（汉南区含经开区管理范围）'
  }
  if (scope === 'standard_administrative_with_waters') {
    return '标准行政区划（含水域）'
  }
  return scope || '-'
})

function barPercent(count: number): string {
  if (!maxCount) return '0%'
  return ((count / maxCount) * 100).toFixed(1) + '%'
}

onMounted(async () => {
  try {
    // Fetch district stats from the density endpoint and filter by district
    const densityData = await statisticsApi.densityStats()
    const filtered = densityData.filter(
      (d: any) => String(d.districtId) === props.districtCode || d.districtName === props.districtName
    )
    if (filtered.length > 0) {
      categoryStats.value = filtered.map((d: any) => ({
        categoryName: d.categoryName || '其他',
        count: d.count || 0,
        color: d.categoryColor || CATEGORY_COLORS[d.categoryName] || '#7f8c8d',
      }))
      totalPois.value = filtered.reduce((s: number, d: any) => s + (d.count || 0), 0)
      maxCount = Math.max(...categoryStats.value.map(c => c.count), 1)
    } else {
      // Fallback: try district stats
      const distStats = await statisticsApi.districtStats()
      const match = distStats.find(
        (d: any) => String(d.districtId) === props.districtCode || d.districtName === props.districtName
      )
      if (match) {
        totalPois.value = match.count || 0
      }
    }
    loading.value = false
  } catch (err: unknown) {
    error.value = err instanceof Error ? err.message : '加载失败'
    loading.value = false
  }
})
</script>

<style scoped>
.district-info-panel { height: 100%; display: flex; flex-direction: column; }
.info-body { flex: 1; padding: 16px; overflow-y: auto; }
.info-status { font-size: 13px; color: #999; text-align: center; padding: 24px; }
.info-error { color: #e74c3c; background: #fdf0ef; border-radius: 4px; }

.dist-stat-row { display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px solid #f0f4f8; }
.dist-stat-label { font-size: 12px; color: #888; }
.dist-stat-value { font-size: 14px; font-weight: 600; color: #0a1628; }
.dist-meta { font-size: 11px; font-weight: 400; color: #888; max-width: 180px; word-wrap: break-word; }

.category-title { font-size: 12px; font-weight: 600; color: #666; margin: 14px 0 8px; text-transform: uppercase; }
.cat-row { display: flex; align-items: center; gap: 8px; margin-bottom: 4px; font-size: 12px; }
.cat-name { width: 36px; flex-shrink: 0; }
.cat-count { width: 28px; text-align: right; color: #666; flex-shrink: 0; }
.cat-bar-wrap { flex: 1; height: 6px; background: #eef2f7; border-radius: 3px; overflow: hidden; }
.cat-bar { display: block; height: 100%; border-radius: 3px; transition: width 0.3s; }
</style>
