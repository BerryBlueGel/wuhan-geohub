<template>
  <div class="layer-panel">
    <h3 class="panel-title">图层管理</h3>

    <!-- Basemap selection -->
    <div class="layer-group">
      <label class="group-label">底图</label>
      <div class="radio-group">
        <label class="radio-item" v-for="bm in basemapOptions" :key="bm.id">
          <input
            type="radio"
            :value="bm.id"
            :checked="mapStore.basemap === bm.id"
            :disabled="bm.disabled"
            @change="handleBasemapChange(bm.id)"
          />
          <span :class="{ 'text-disabled': bm.disabled }">{{ bm.label }}</span>
          <span v-if="bm.disabled" class="hint">需要 Key</span>
        </label>
      </div>
    </div>

    <!-- Opacity -->
    <div class="layer-group">
      <label class="group-label">图层透明度</label>
      <div class="opacity-control">
        <input
          type="range"
          min="0"
          max="100"
          :value="opacityPercent"
          @input="handleOpacityChange"
        />
        <span class="opacity-value">{{ opacityPercent }}%</span>
      </div>
    </div>

    <!-- Layer toggles -->
    <div class="layer-group">
      <label class="group-label">叠加图层</label>
      <label class="toggle-item">
        <input type="checkbox" :checked="poiVisible" @change="$emit('toggle-poi')" />
        <span class="toggle-color" style="background: #1a73e8"></span>
        POI 点位
      </label>
      <label class="toggle-item">
        <input type="checkbox" :checked="districtVisible" @change="$emit('toggle-district')" />
        <span class="toggle-color" style="background: #3a6fa0"></span>
        区县边界
      </label>
      <label class="toggle-item">
        <input type="checkbox" :checked="clusteringEnabled" @change="$emit('toggle-clustering')" />
        POI 聚合
      </label>
      <label class="toggle-item">
        <input type="checkbox" :checked="wmsVisible" @change="$emit('toggle-wms')" />
        <span class="toggle-color" style="background: #8E44AD"></span>
        GeoServer WMS
        <span class="wms-badge">WMS</span>
      </label>
    </div>

    <!-- GeoServer status -->
    <div v-if="wmsError" class="status-msg status-error">
      {{ wmsError }}
    </div>

    <!-- Loading indicator -->
    <div v-if="loading" class="status-msg status-loading">
      图层加载中...
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useMapStore, type Basemap } from '@/stores/mapStore'

defineProps<{
  poiVisible?: boolean
  districtVisible?: boolean
  clusteringEnabled?: boolean
  wmsVisible?: boolean
  wmsError?: string | null
  loading?: boolean
}>()

const emit = defineEmits<{
  'basemap-change': [basemap: Basemap]
  'opacity-change': [opacity: number]
  'toggle-poi': []
  'toggle-district': []
  'toggle-clustering': []
  'toggle-wms': []
}>()

const mapStore = useMapStore()
const opacityPercent = ref(100)

const tiandituKey = (import.meta as any).env?.VITE_TIANDITU_KEY || ''

const basemapOptions = [
  { id: 'osm' as Basemap, label: 'OpenStreetMap', disabled: false },
  { id: 'tianditu-vec' as Basemap, label: '天地图矢量', disabled: !tiandituKey },
  { id: 'tianditu-img' as Basemap, label: '天地图影像', disabled: !tiandituKey },
]

function handleBasemapChange(bm: Basemap) {
  const opt = basemapOptions.find(o => o.id === bm)
  if (opt?.disabled) return
  emit('basemap-change', bm)
}

function handleOpacityChange(e: Event) {
  const val = parseInt((e.target as HTMLInputElement).value, 10)
  opacityPercent.value = val
  emit('opacity-change', val / 100)
}
</script>

<style scoped>
.layer-panel {
  background: #fff;
  border-radius: 6px;
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.panel-title {
  margin: 0;
  font-size: 13px;
  font-weight: 600;
  color: #0a1628;
  padding-bottom: 8px;
  border-bottom: 1px solid #eef2f7;
}

.layer-group { display: flex; flex-direction: column; gap: 4px; }
.group-label { font-size: 11px; font-weight: 600; color: #888; text-transform: uppercase; margin-bottom: 2px; }
.radio-group { display: flex; flex-direction: column; gap: 3px; }

.radio-item { display: flex; align-items: center; gap: 6px; font-size: 12px; color: #333; cursor: pointer; }
.radio-item input { cursor: pointer; }
.text-disabled { color: #bbb; }
.hint { font-size: 10px; color: #e74c3c; margin-left: auto; }

.opacity-control { display: flex; align-items: center; gap: 8px; }
.opacity-control input[type="range"] { flex: 1; height: 4px; cursor: pointer; }
.opacity-value { font-size: 11px; color: #888; min-width: 32px; text-align: right; }

.toggle-item { display: flex; align-items: center; gap: 6px; font-size: 12px; color: #333; cursor: pointer; padding: 3px 0; }
.toggle-item input { cursor: pointer; }
.toggle-color { display: inline-block; width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }
.wms-badge { font-size: 9px; padding: 1px 4px; background: #f0f4f8; color: #666; border-radius: 3px; margin-left: 2px; }

.status-msg { font-size: 11px; padding: 6px 8px; border-radius: 4px; }
.status-error { background: #fdf0ef; color: #e74c3c; }
.status-loading { background: #eef2f7; color: #5a6c8a; animation: pulse 1.5s ease infinite; }

@keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
</style>
