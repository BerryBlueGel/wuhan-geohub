<template>
  <div class="map-controls" :style="{ left: `${sidebarOffset}px` }">
    <!-- Zoom controls -->
    <div class="zoom-controls">
      <button class="ctrl-btn" title="放大" @click="handleZoomIn" :disabled="isZoomingIn">
        <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
          <path d="M10 4v12M4 10h12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        </svg>
      </button>
      <button class="ctrl-btn" title="缩小" @click="handleZoomOut" :disabled="isZoomingOut">
        <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
          <path d="M4 10h12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        </svg>
      </button>
    </div>

    <!-- Reset view -->
    <button class="ctrl-btn ctrl-reset" title="重置视角" @click="handleResetView">
      <svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor">
        <path d="M10 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16zm0 2a6 6 0 1 1 0 12 6 6 0 0 1 0-12z" fill="currentColor"/>
        <circle cx="10" cy="10" r="2.5" fill="currentColor"/>
      </svg>
      武汉中心
    </button>

    <!-- Coordinates display -->
    <div class="coords-display" v-if="coordinates">
      <div class="coord-item"><span class="coord-label">经度</span><span class="coord-value">{{ coordinates.lon.toFixed(4) }}</span></div>
      <div class="coord-item"><span class="coord-label">纬度</span><span class="coord-value">{{ coordinates.lat.toFixed(4) }}</span></div>
      <div class="coord-item"><span class="coord-label">缩放</span><span class="coord-value">{{ zoomLevel }}</span></div>
    </div>
    <div v-else class="coords-display coords-empty">
      <span class="coord-label">移动鼠标查看坐标</span>
    </div>

    <!-- Scale bar -->
    <div class="scale-bar-container">
      <div class="scale-bar" ref="scaleBarRef">
        <div class="scale-line"></div>
        <div class="scale-text">{{ scaleText }}</div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onBeforeUnmount } from 'vue'
import type Map from 'ol/Map'
import { fromLonLat, toLonLat } from 'ol/proj'
import { sharedMap } from '@/composables/useMap'

withDefaults(defineProps<{ sidebarOffset?: number }>(), {
  sidebarOffset: 12,
})

const coordinates = ref<{ lon: number; lat: number } | null>(null)
const zoomLevel = ref(12)
const scaleText = ref('2 km')
const isZoomingIn = ref(false)
const isZoomingOut = ref(false)
const scaleBarRef = ref<HTMLDivElement | null>(null)
const WUHAN_CENTER = fromLonLat([114.3054, 30.5931])

let boundMap: Map | null = null

function handleZoomIn() {
  const view = sharedMap.value?.getView()
  const z = view?.getZoom()
  if (!view || z === undefined) return
  isZoomingIn.value = true
  view.animate({ zoom: z + 1, duration: 250 })
  setTimeout(() => {
    zoomLevel.value = Math.round(view.getZoom() ?? 12)
    isZoomingIn.value = false
  }, 300)
}

function handleZoomOut() {
  const view = sharedMap.value?.getView()
  const z = view?.getZoom()
  if (!view || z === undefined) return
  isZoomingOut.value = true
  view.animate({ zoom: z - 1, duration: 250 })
  setTimeout(() => {
    zoomLevel.value = Math.round(view.getZoom() ?? 12)
    isZoomingOut.value = false
  }, 300)
}

function handleResetView() {
  sharedMap.value?.getView().animate({ center: WUHAN_CENTER, zoom: 12, duration: 500 })
  zoomLevel.value = 12
}

function updateCoords(e: { coordinate: number[] }) {
  const [lon, lat] = toLonLat(e.coordinate)
  coordinates.value = { lon, lat }
}

function getNiceNumber(value: number): number {
  const exp = Math.floor(Math.log10(value))
  const frac = value / Math.pow(10, exp)
  const nice = frac <= 1.5 ? 1 : frac <= 3 ? 2 : frac <= 7 ? 5 : 10
  return nice * Math.pow(10, exp)
}

function updateScale() {
  const view = sharedMap.value?.getView()
  const resolution = view?.getResolution() ?? 0
  if (!view || resolution === 0) return
  zoomLevel.value = Math.round(view.getZoom() ?? 12)
  const maxWidth = 120
  const mpu = view.getProjection().getMetersPerUnit() ?? 1
  const nice = getNiceNumber(maxWidth * resolution * mpu)
  const pxLen = nice / (resolution * mpu)
  scaleText.value = nice >= 1000 ? `${nice / 1000} km` : `${nice} m`
  const line = scaleBarRef.value?.querySelector('.scale-line') as HTMLElement | null
  if (line) line.style.width = `${pxLen}px`
}

function bindMap(map: Map) {
  boundMap = map
  map.on('pointermove', updateCoords)
  map.on('moveend', updateScale)
  map.getView().on('change:resolution', updateScale)
  updateScale()
}

function unbindMap(map: Map) {
  map.un('pointermove', updateCoords)
  map.un('moveend', updateScale)
  map.getView().un('change:resolution', updateScale)
  if (boundMap === map) boundMap = null
}

const stopWatchingMap = watch(
  sharedMap,
  (next, previous) => {
    if (previous) unbindMap(previous)
    if (next) bindMap(next)
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  stopWatchingMap()
  if (boundMap) unbindMap(boundMap)
})
</script>

<style scoped>
.map-controls { position: absolute; top: 12px; display: flex; flex-direction: column; gap: 8px; z-index: 210; pointer-events: none; transition: left 0.25s ease; }
.map-controls > * { pointer-events: auto; }
.zoom-controls { display: flex; flex-direction: column; background: #fff; border-radius: 8px; box-shadow: 0 2px 12px rgba(0,0,0,0.12); overflow: hidden; }
.zoom-controls .ctrl-btn { border: none; background: #fff; color: #1a2a4a; padding: 8px; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: background 0.15s; }
.zoom-controls .ctrl-btn:hover:not(:disabled) { background: #eef2f7; }
.zoom-controls .ctrl-btn:disabled { opacity: 0.4; cursor: default; }
.zoom-controls .ctrl-btn:first-child { border-bottom: 1px solid #e8ecf0; }
.ctrl-reset { display: flex; align-items: center; gap: 6px; background: #fff; border: none; border-radius: 8px; box-shadow: 0 2px 12px rgba(0,0,0,0.12); padding: 8px 12px; font-size: 12px; color: #1a2a4a; cursor: pointer; transition: background 0.15s; }
.ctrl-reset:hover { background: #eef2f7; }
.coords-display { background: rgba(255,255,255,0.92); border-radius: 6px; padding: 6px 10px; font-size: 11px; display: flex; gap: 12px; box-shadow: 0 1px 6px rgba(0,0,0,0.08); }
.coords-empty { color: #8a9bb5; }
.coord-item { display: flex; gap: 4px; }
.coord-label { color: #5a6c8a; }
.coord-value { color: #1a2a4a; font-weight: 600; }
.scale-bar-container { align-self: flex-start; background: rgba(255,255,255,0.92); border-radius: 6px; padding: 5px 8px; box-shadow: 0 1px 6px rgba(0,0,0,0.08); }
.scale-bar { display: flex; flex-direction: column; align-items: center; }
.scale-line { height: 3px; background: #1a2a4a; border-left: 2px solid #1a2a4a; border-right: 2px solid #1a2a4a; min-width: 40px; max-width: 120px; }
.scale-text { font-size: 10px; color: #1a2a4a; margin-top: 2px; text-shadow: 0 0 3px rgba(255,255,255,0.8); }
</style>
