<template>
  <div class="heatmap-chart-wrap">
    <div v-if="data.length === 0" class="empty-state">暂无密度数据</div>
    <div ref="chartEl" class="heatmap-chart" v-show="data.length > 0"></div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch, onBeforeUnmount, nextTick } from 'vue'
import * as echarts from 'echarts/core'
import { HeatmapChart as EHeatmap } from 'echarts/charts'
import {
  TooltipComponent,
  GridComponent,
  VisualMapComponent,
  ToolboxComponent,
} from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([EHeatmap, TooltipComponent, GridComponent, VisualMapComponent, ToolboxComponent, CanvasRenderer])

interface DensityCell {
  districtId: number
  districtName: string
  categoryId: number
  categoryName: string
  count: number
}

const props = defineProps<{
  data: DensityCell[]
}>()

const emit = defineEmits<{
  'cell-click': [cell: { categoryId: number; districtId: number }]
}>()

const chartEl = ref<HTMLDivElement>()
let chart: echarts.ECharts | null = null

function buildHeatmapData() {
  const districts = [...new Set(props.data.map(d => d.districtName))]
  const categories = [...new Set(props.data.map(d => d.categoryName))].filter(Boolean)
  const idx = new Map<string, number>()

  for (const d of props.data) {
    idx.set(`${d.districtName}_${d.categoryName}`, d.count)
  }

  const xAxisData = districts
  const yAxisData = categories.length > 0 ? categories : ['全部']

  const seriesData: (number | string)[][] = []
  let maxVal = 0

  xAxisData.forEach((dist, xi) => {
    yAxisData.forEach((cat, yi) => {
      const val = idx.get(`${dist}_${cat}`) ?? 0
      seriesData.push([xi, yi, val])
      if (val > maxVal) maxVal = val
    })
  })

  return { xAxisData, yAxisData, seriesData, maxVal }
}

function render() {
  if (!chartEl.value) return
  if (!chart) {
    chart = echarts.init(chartEl.value)
  }

  const { xAxisData, yAxisData, seriesData, maxVal } = buildHeatmapData()

  chart.setOption(
    {
      tooltip: {
        position: 'top',
        formatter: (params: any) => {
          const xi = params.value?.[0]
          const yi = params.value?.[1]
          const val = params.value?.[2] ?? 0
          const dist = xAxisData[xi] ?? ''
          const cat = yAxisData[yi] ?? ''
          return `${dist} · ${cat}<br/>POI 数量: <strong>${val}</strong>`
        },
      },
      grid: {
        left: 100,
        right: 60,
        top: 20,
        bottom: 60,
      },
      xAxis: {
        type: 'category',
        data: xAxisData,
        splitArea: { show: true },
        axisLabel: {
          rotate: 30,
          fontSize: 11,
          color: '#666',
        },
      },
      yAxis: {
        type: 'category',
        data: yAxisData,
        splitArea: { show: true },
        axisLabel: {
          fontSize: 12,
          color: '#333',
        },
      },
      visualMap: {
        min: 0,
        max: maxVal || 1,
        calculable: true,
        orient: 'horizontal',
        left: 'center',
        bottom: 0,
        inRange: {
          color: ['#e8f0fe', '#a8c8f0', '#4a90d9', '#1a56b0', '#0a2a5e'],
        },
        textStyle: { fontSize: 10 },
      },
      series: [
        {
          type: 'heatmap',
          data: seriesData,
          label: {
            show: true,
            fontSize: 10,
            color: (params: any) => {
              const val = params.value?.[2] ?? 0
              return val > maxVal * 0.6 ? '#fff' : '#333'
            },
          },
          emphasis: {
            itemStyle: {
              shadowBlur: 10,
              shadowColor: 'rgba(0, 0, 0, 0.3)',
            },
          },
        },
      ],
    },
    { notMerge: true },
  )

  // Click handler
  chart.off('click')
  chart.on('click', (params: any) => {
    const xi = params.value?.[0]
    const yi = params.value?.[1]
    if (xi === undefined || yi === undefined) return
    const distName = xAxisData[xi]
    const catName = yAxisData[yi]
    const d = props.data.find(
      d => d.districtName === distName && d.categoryName === catName,
    )
    if (d) {
      emit('cell-click', { categoryId: d.categoryId, districtId: d.districtId })
    }
  })
}

onMounted(() => {
  nextTick(render)
})

watch(
  () => props.data,
  () => nextTick(render),
  { deep: true },
)

let resizeObserver: ResizeObserver | null = null
onMounted(() => {
  if (chartEl.value) {
    resizeObserver = new ResizeObserver(() => chart?.resize())
    resizeObserver.observe(chartEl.value)
  }
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  chart?.dispose()
  chart = null
})
</script>

<style scoped>
.heatmap-chart-wrap {
  width: 100%;
  position: relative;
}

.heatmap-chart {
  width: 100%;
  height: 350px;
}

.empty-state {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 200px;
  color: #999;
  font-size: 13px;
}
</style>
