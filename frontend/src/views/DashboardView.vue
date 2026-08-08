<template>
  <div class="dashboard-view">
    <HeaderBar />

    <main class="dashboard-content">
      <!-- Loading state -->
      <div v-if="loading" class="loading-state">
        <div class="loading-spinner"></div>
        <p>正在加载统计数据...</p>
      </div>

      <!-- Error state -->
      <div v-else-if="error" class="error-state">
        <div class="error-icon">!</div>
        <h3>数据加载失败</h3>
        <p>{{ error }}</p>
        <button class="retry-btn" @click="loadData">重试</button>
      </div>

      <!-- Loaded state -->
      <template v-else>
        <!-- Row 1: Stat cards -->
        <section class="stat-cards">
          <div class="stat-card">
            <div class="stat-icon stat-icon--pois">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
                <circle cx="12" cy="10" r="3"/>
              </svg>
            </div>
            <div class="stat-body">
              <span class="stat-label">POI 总数</span>
              <span class="stat-value">{{ formattedTotalPois }}</span>
            </div>
          </div>

          <div class="stat-card">
            <div class="stat-icon stat-icon--categories">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="3" width="7" height="7" rx="1"/>
                <rect x="14" y="3" width="7" height="7" rx="1"/>
                <rect x="3" y="14" width="7" height="7" rx="1"/>
                <rect x="14" y="14" width="7" height="7" rx="1"/>
              </svg>
            </div>
            <div class="stat-body">
              <span class="stat-label">分类数</span>
              <span class="stat-value">{{ summary.totalCategories }}</span>
            </div>
          </div>

          <div class="stat-card">
            <div class="stat-icon stat-icon--districts">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polygon points="12 2 22 8.5 22 15.5 12 22 2 15.5 2 8.5"/>
                <line x1="12" y1="22" x2="12" y2="2"/>
                <line x1="2" y1="8.5" x2="12" y2="15.5"/>
                <line x1="22" y1="8.5" x2="12" y2="15.5"/>
              </svg>
            </div>
            <div class="stat-body">
              <span class="stat-label">区县数</span>
              <span class="stat-value">{{ summary.totalDistricts }}</span>
            </div>
          </div>
        </section>

        <!-- Row 2: Pie chart + Bar chart -->
        <div class="charts-row">
          <section class="chart-panel chart-panel--pie">
            <h3 class="chart-title">POI 分类分布</h3>
            <div v-if="categoryChartData.length === 0" class="chart-empty">
              <p>暂无分类数据</p>
            </div>
            <PieChart
              v-else
              :data="categoryChartData"
              @category-click="handleCategoryClick"
            />
          </section>

          <section class="chart-panel chart-panel--bar">
            <h3 class="chart-title">各区县 POI 数量</h3>
            <div v-if="districtChartData.length === 0" class="chart-empty">
              <p>暂无区县数据</p>
            </div>
            <BarChart
              v-else
              :data="districtChartData"
              @district-click="handleDistrictClick"
            />
          </section>
        </div>

        <!-- Row 3: Heatmap -->
        <section class="chart-panel chart-panel--heatmap">
          <h3 class="chart-title">分类 × 区县 资源密度热力图</h3>
          <div v-if="densityStats.length === 0" class="chart-empty">
            <p>暂无密度数据</p>
          </div>
          <HeatmapChart
            v-else
            :data="densityStats"
            @cell-click="handleDensityClick"
          />
        </section>
      </template>
    </main>

    <footer class="dashboard-footer">
      <span>&copy; 2026 Wuhan GeoHub</span>
      <span class="footer-divider">|</span>
      <span>数据来源：OpenStreetMap 贡献者，遵循 ODbL 许可</span>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import HeaderBar from '@/components/layout/HeaderBar.vue'
import PieChart from '@/components/charts/PieChart.vue'
import BarChart from '@/components/charts/BarChart.vue'
import HeatmapChart from '@/components/charts/HeatmapChart.vue'
import { statisticsApi } from '@/api/modules/statistics'
import type { CategoryStat, DistrictStat, DensityStat } from '@/api/types'

const router = useRouter()

const loading = ref(true)
const error = ref<string | null>(null)

const summary = ref({
  totalPois: 0,
  totalCategories: 0,
  totalDistricts: 0,
})

const categoryStats = ref<CategoryStat[]>([])
const districtStats = ref<DistrictStat[]>([])
const densityStats = ref<DensityStat[]>([])

const formattedTotalPois = computed(() => {
  const n = summary.value.totalPois
  if (n >= 10000) return (n / 10000).toFixed(1) + ' 万'
  return n.toLocaleString()
})

// Transform backend data for chart components
const categoryChartData = computed(() =>
  categoryStats.value.map(c => ({
    categoryName: c.categoryName,
    count: c.count,
    categoryColor: c.categoryColor,
    categoryId: c.categoryId,
  }))
)

const districtChartData = computed(() =>
  districtStats.value.map(d => ({
    districtName: d.districtName,
    count: d.count,
    districtId: d.districtId,
  }))
)

async function loadData() {
  loading.value = true
  error.value = null

  try {
    const [catRes, distRes, densRes] = await Promise.all([
      statisticsApi.categoryStats(),
      statisticsApi.districtStats(),
      statisticsApi.densityStats().catch(() => [] as DensityStat[]),
    ])

    const totalPois = distRes.reduce((sum: number, d: DistrictStat) => sum + d.count, 0)
    summary.value = {
      totalPois,
      totalCategories: catRes.length,
      totalDistricts: distRes.length,
    }

    categoryStats.value = Array.isArray(catRes) ? catRes : []
    districtStats.value = Array.isArray(distRes) ? distRes : []
    densityStats.value = Array.isArray(densRes) ? densRes : []

    loading.value = false
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : '网络连接异常，请检查后端服务是否运行'
    error.value = `数据加载失败: ${msg}`
    loading.value = false
    console.error('[DashboardView] Failed to load statistics:', err)
  }
}

function handleCategoryClick(categoryId: number) {
  router.push({ path: '/', query: { category: String(categoryId) } })
}

function handleDistrictClick(districtId: number) {
  router.push({ path: '/', query: { district: String(districtId) } })
}

function handleDensityClick(cell: { categoryId: number; districtId: number }) {
  router.push({
    path: '/',
    query: {
      category: String(cell.categoryId),
      district: String(cell.districtId),
    },
  })
}

onMounted(() => {
  loadData()
})
</script>

<style scoped>
.dashboard-view {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background: #f5f7fa;
}

.dashboard-content {
  flex: 1;
  padding: 24px;
  max-width: 1400px;
  margin: 0 auto;
  width: 100%;
  box-sizing: border-box;
}

.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 400px;
  gap: 16px;
  color: #5a6c8a;
  font-size: 14px;
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 3px solid #e0e4ea;
  border-top-color: #1a73e8;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.error-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 400px;
  gap: 12px;
  text-align: center;
}

.error-icon {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: #fdf0ef;
  color: #e74c3c;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  font-weight: 700;
}

.error-state h3 {
  margin: 0;
  font-size: 16px;
  color: #1a2a4a;
}

.error-state p {
  margin: 0;
  font-size: 13px;
  color: #666;
  max-width: 400px;
}

.retry-btn {
  margin-top: 8px;
  padding: 8px 24px;
  border: none;
  border-radius: 6px;
  background: #1a73e8;
  color: #fff;
  font-size: 13px;
  cursor: pointer;
  transition: background 0.2s;
}

.retry-btn:hover {
  background: #1557b0;
}

.stat-cards {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  margin-bottom: 24px;
}

.stat-card {
  background: #fff;
  border-radius: 10px;
  padding: 20px 24px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
  display: flex;
  align-items: center;
  gap: 16px;
  transition: box-shadow 0.2s, transform 0.2s;
}

.stat-card:hover {
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
  transform: translateY(-2px);
}

.stat-icon {
  width: 48px;
  height: 48px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.stat-icon--pois { background: #e8f0fe; color: #1a73e8; }
.stat-icon--categories { background: #fef3e2; color: #f39c12; }
.stat-icon--districts { background: #e8f5e9; color: #27ae60; }

.stat-body {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.stat-label {
  font-size: 12px;
  color: #888;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.stat-value {
  font-size: 28px;
  font-weight: 700;
  color: #0a1628;
  line-height: 1.2;
}

.charts-row {
  display: grid;
  grid-template-columns: 2fr 3fr;
  gap: 16px;
  margin-bottom: 16px;
}

.chart-panel {
  background: #fff;
  border-radius: 10px;
  padding: 20px 24px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
}

.chart-panel--heatmap {
  margin-bottom: 24px;
}

.chart-title {
  font-size: 15px;
  font-weight: 600;
  color: #0a1628;
  margin: 0 0 16px;
  padding-bottom: 10px;
  border-bottom: 2px solid #f0f4f8;
}

.chart-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 200px;
  color: #999;
  font-size: 13px;
}

.dashboard-footer {
  text-align: center;
  padding: 16px 24px;
  font-size: 12px;
  color: #999;
  background: #fff;
  border-top: 1px solid #eef2f7;
}

.footer-divider {
  margin: 0 8px;
}

@media (max-width: 1024px) {
  .charts-row {
    grid-template-columns: 1fr 1fr;
  }
}

@media (max-width: 768px) {
  .dashboard-content {
    padding: 16px;
  }
  .stat-cards {
    grid-template-columns: 1fr;
    gap: 10px;
  }
  .charts-row {
    grid-template-columns: 1fr;
  }
  .stat-value {
    font-size: 24px;
  }
}
</style>
