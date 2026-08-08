<template>
  <div class="map-view" :class="{ 'map-view--mobile': uiStore.isMobile }">
    <HeaderBar />

    <!-- Left sidebar -->
    <aside
      v-if="sidebarVisible"
      class="map-sidebar"
      :class="{ 'map-sidebar--collapsed': sidebarCollapsed }"
      @wheel.stop
    >
      <button class="sidebar-toggle" @click="sidebarCollapsed = !sidebarCollapsed"
        :title="sidebarCollapsed ? '展开侧栏' : '收起侧栏'">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
          <path v-if="sidebarCollapsed" d="M6 4l4 4-4 4" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>
          <path v-else d="M10 4l-4 4 4 4" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>
        </svg>
      </button>

      <template v-if="!sidebarCollapsed">
        <!-- LayerPanel: fully wired, replaces MapControls basemap/opacity duplication -->
        <LayerPanel
          :poi-visible="poiLayerVisible"
          :district-visible="district.visible.value"
          :clustering-enabled="poi.clusteringEnabled.value"
          :wms-visible="district.wmsVisible.value"
          :wms-error="district.wmsError.value"
          :loading="district.loading.value"
          @basemap-change="handleBasemapChange"
          @opacity-change="handleBasemapOpacity"
          @toggle-poi="togglePoiLayer"
          @toggle-district="district.toggleVisibility()"
          @toggle-clustering="toggleClustering"
          @toggle-wms="district.toggleWms()"
        />
        <DistrictFilterPanel
          :is-mobile="uiStore.isMobile"
          @zoom-to="handleDistrictZoomTo"
          @filter-change="handleDistrictFilterChange"
        />
        <MapLegend />
        <DrawToolbar
          :active-tool="drawAnalysis.activeTool.value"
          :radius-presets="RADIUS_PRESET_VALUES"
          :current-radius="bufferAnalysis.currentRadius.value"
          :buffer-active="bufferPickMode"
          :buffer-center-set="bufferCenterPicked"
          @start-buffer="handleStartBufferPick"
          @start-draw="(type: string) => drawAnalysis.startDraw(type as 'circle' | 'rectangle' | 'polygon')"
          @stop-draw="handleStopAllTools"
          @clear="handleClearDrawings"
          @set-radius="(r: number) => { bufferAnalysis.currentRadius.value = r; if (bufferCenterPicked) previewBufferCircle() }"
          @run-buffer="handleRunBufferFromPick"
        />
      </template>
    </aside>

    <!-- Mobile sidebar toggle -->
    <button
      v-if="uiStore.isMobile && !sidebarVisible"
      class="mobile-sidebar-btn"
      @click="sidebarVisible = true"
    >
      <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
        <rect x="2" y="3" width="16" height="2" rx="1"/>
        <rect x="2" y="9" width="16" height="2" rx="1"/>
        <rect x="2" y="15" width="16" height="2" rx="1"/>
      </svg>
    </button>

    <!-- Main map area -->
    <main class="map-main">
      <MapContainer>
        <!-- MapControls: zoom, coordinates, scale only -->
        <MapControls
          :sidebar-offset="uiStore.isMobile ? 12 : (sidebarVisible ? (sidebarCollapsed ? 60 : 312) : 12)"
        />

        <!-- FeatureOverlay for OL popup - rendered inside map slot; ref used by MapContainer -->
        <div ref="popupHostRef" class="popup-host-el">
          <FeatureOverlay
            v-if="poi.popupVisible.value && poi.popupData.value"
            :poi="{
              name: poi.popupData.value.name,
              categoryName: poi.popupData.value.categoryName,
              address: poi.popupData.value.address,
              lon: poi.popupData.value.lon,
              lat: poi.popupData.value.lat,
            }"
            @close="poi.closePopup()"
            @detail="handleOpenDetailFromPopup"
            @buffer="handleBufferFromPopup"
          />
        </div>

        <!-- Search panel -->
        <div class="search-overlay" :class="{ 'search-overlay--mobile': uiStore.isMobile }">
          <SearchPanel
            :keyword="search.keyword.value"
            :results="search.results.value"
            :is-searching="search.isSearching.value"
            :selected="search.selectedResult.value"
            :recent="search.recentSearches.value"
            :error="search.searchError.value"
            @search="(q: string) => search.search(q)"
            @select="(r: any) => handleSearchSelect(r)"
            @clear="search.clearSearch"
            @clear-recent="search.clearRecent"
          />
        </div>

        <!-- Buffer analysis result panel -->
        <BufferAnalysisPanel
          v-if="showBufferPanel"
          :center="bufferAnalysis.centerPoint.value"
          :radius="bufferAnalysis.currentRadius.value"
          :client-result="bufferAnalysis.turfResult.value"
          :server-result="bufferAnalysis.postgisResult.value"
          :comparison="bufferAnalysis.comparison.value"
          :is-analyzing="bufferAnalysis.isAnalyzing.value"
          @close="bufferAnalysis.clearAll()"
        />

        <!-- Draw analysis result panel -->
        <SpatialAnalysisPanel
          v-if="showDrawPanel"
          :client-result="drawAnalysis.turfResult.value"
          :server-result="drawAnalysis.postgisResult.value"
          :comparison="drawAnalysis.comparison.value"
          :is-analyzing="drawAnalysis.isAnalyzing.value"
          @close="handleCloseDrawPanel"
        />
      </MapContainer>
    </main>

    <!-- SidePanel: wired with v-model -->
    <SidePanel
      v-if="uiStore.sidePanelOpen"
      :model-value="uiStore.sidePanelOpen"
      :title="sidePanelTitle"
      @update:model-value="(v: boolean) => { if (!v) handleCloseDetail() }"
    >
      <template v-if="uiStore.activePanel === 'detail' && detailPoi">
        <DetailPanel
          :poi="detailPoi"
          @buffer="handleDetailBuffer"
        />
      </template>

      <template v-if="uiStore.activePanel === 'district' && districtInfo">
        <DistrictInfoPanel
          :key="districtInfo.code"
          :district-code="districtInfo.code"
          :district-name="districtInfo.name"
        />
      </template>
    </SidePanel>

    <!-- Export bar -->
    <div class="export-bar" v-if="!uiStore.isMobile">
      <ExportPanel
        :is-exporting="export_.isExporting.value"
        @export-csv="handleExportCSV"
        @export-geojson="handleExportGeoJSON"
      />
    </div>

    <!-- Map loading overlay -->
    <div v-if="!mapReady" class="map-loading-overlay">
      <div class="loading-spinner"></div>
      <p>加载地图中...</p>
    </div>

    <!-- Error toast -->
    <div v-if="globalError" class="error-toast" @click="globalError = null">
      <span>{{ globalError }}</span>
      <button>&times;</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, watch, shallowRef, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { toLonLat } from 'ol/proj'
import HeaderBar from '@/components/layout/HeaderBar.vue'
import MapContainer from '@/components/map/MapContainer.vue'
import MapControls from '@/components/map/MapControls.vue'
import LayerPanel from '@/components/map/LayerPanel.vue'
import MapLegend from '@/components/map/MapLegend.vue'
import DrawToolbar from '@/components/map/DrawToolbar.vue'
import SidePanel from '@/components/layout/SidePanel.vue'
import BufferAnalysisPanel from '@/components/analysis/BufferAnalysisPanel.vue'
import SpatialAnalysisPanel from '@/components/analysis/SpatialAnalysisPanel.vue'
import SearchPanel from '@/components/panels/SearchPanel.vue'
import DetailPanel from '@/components/panels/DetailPanel.vue'
import DistrictInfoPanel from '@/components/panels/DistrictInfoPanel.vue'
import DistrictFilterPanel from '@/components/panels/DistrictFilterPanel.vue'
import ExportPanel from '@/components/panels/ExportPanel.vue'
import FeatureOverlay from '@/components/map/FeatureOverlay.vue'

import { sharedMap, sharedMapReady, sharedCurrentBbox } from '@/composables/useMap'
import type { Basemap } from '@/stores/mapStore'
import { usePoiLayer } from '@/composables/usePoiLayer'
import { useDistrictLayer } from '@/composables/useDistrictLayer'
import { useBufferAnalysis } from '@/composables/useBufferAnalysis'
import { useDrawAnalysis } from '@/composables/useDrawAnalysis'
import { useSearch } from '@/composables/useSearch'
import { useExport } from '@/composables/useExport'
import { useMapStore } from '@/stores/mapStore'
import { useUiStore } from '@/stores/uiStore'
import type { Poi } from '@/api/types'

const mapStore = useMapStore()
const uiStore = useUiStore()
const route = useRoute()

const poi = usePoiLayer()
const district = useDistrictLayer()

const loadedPois = shallowRef<{ lon: number; lat: number; categoryId: number; categoryName: string; id: number }[]>([])

const bufferAnalysis = useBufferAnalysis(() => loadedPois.value)
const drawAnalysis = useDrawAnalysis(() => loadedPois.value)
const search = useSearch()
const export_ = useExport()

// ---- Buffer center-pick mode (separate from drawAnalysis) ----
const bufferPickMode = ref(false)
const bufferCenterPicked = ref(false)

// ---- Local UI state ----
const sidebarVisible = ref(true)
const sidebarCollapsed = ref(false)
const mapReady = ref(false)
const popupHostRef = ref<HTMLDivElement | null>(null)
const detailPoi = ref<Poi | null>(null)
const districtInfo = ref<{ code: string; name: string } | null>(null)
const globalError = ref<string | null>(null)
const poiLayerVisible = ref(true)

const sidePanelTitle = computed(() => {
  if (uiStore.activePanel === 'district') {
    return districtInfo.value?.name || '区县信息'
  }
  return undefined
})

// ---- Radius presets ----
const RADIUS_PRESET_VALUES = [500, 1000, 2000, 3000, 5000]

// ---- Panel visibility ----
const showBufferPanel = computed(() =>
  bufferAnalysis.postgisResult.value !== null ||
  (bufferAnalysis.turfResult.value !== null && bufferAnalysis.centerPoint.value !== null)
)

const showDrawPanel = computed(() =>
  drawAnalysis.postgisResult.value !== null ||
  drawAnalysis.turfResult.value !== null
)

// ---- Basemap switching (wired from LayerPanel) ----
function handleBasemapChange(bm: Basemap) {
  const map = sharedMap.value
  if (!map) return
  const isTianditu = bm === 'tianditu-vec' || bm === 'tianditu-img'
  for (const layer of map.getAllLayers()) {
    const id = layer.get('id')
    if (id === 'osm' || id === 'tianditu-vec' || id === 'tianditu-img') {
      layer.setVisible(id === bm)
    } else if (id === 'tianditu-cva') {
      layer.setVisible(isTianditu)
    }
  }
  mapStore.setBasemap(bm)
}

function handleBasemapOpacity(opacity: number) {
  const map = sharedMap.value
  if (!map) return
  for (const layer of map.getAllLayers()) {
    const id = layer.get('id')
    if (id === mapStore.basemap) {
      layer.setOpacity(opacity)
      break
    }
  }
}

// ---- Layer toggles ----
function togglePoiLayer() {
  poiLayerVisible.value = !poiLayerVisible.value
  poi.poiLayer.value.setVisible(poiLayerVisible.value)
}

function toggleClustering() {
  poi.setClusteringEnabled(!poi.clusteringEnabled.value)
}

// ---- District filter handlers ----
function handleDistrictZoomTo(adcode: string) {
  district.zoomToDistrict(adcode)
}

function handleDistrictFilterChange(codes: string[]) {
  // If sync POI is on, trigger a POI reload with district filter
  if (mapStore.syncDistrictFilterToPoi) {
    const bbox = sharedCurrentBbox.value
    if (bbox) {
      poi.loadPois(bbox).then(() => syncLoadedPois())
    }
  }
}

// ---- Search: separate select from analyze ----
function handleSearchSelect(result: { name: string; address: string; lon: number; lat: number; confidence?: number }) {
  search.selectResult(result)
  // Don't auto-launch buffer analysis — the user may just want to locate
}

// ---- Detail panel: watch store to populate detailPoi when panel opens ----
watch(
  () => uiStore.activePanel,
  (panel) => {
    if (panel === 'detail' && mapStore.selectedPoi) {
      detailPoi.value = { ...mapStore.selectedPoi }
    }
  },
)

function handleOpenDetailFromPopup() {
  const mp = mapStore.selectedPoi
  if (mp) {
    detailPoi.value = { ...mp }
    poi.closePopup()
    uiStore.openPanel('detail')
  }
}

function handleBufferFromPopup(poiData: any) {
  const mp = mapStore.selectedPoi
  const lon = poiData?.lon ?? mp?.lon ?? 0
  const lat = poiData?.lat ?? mp?.lat ?? 0
  const name = poiData?.name ?? mp?.name ?? ''
  poi.closePopup()
  bufferAnalysis.runBuffer(lon, lat, bufferAnalysis.currentRadius.value, name)
}

function handleCloseDetail() {
  detailPoi.value = null
  districtInfo.value = null
  mapStore.selectPoi(null)
  uiStore.closePanel()
}

function handleDetailBuffer(poiData: any) {
  const p = poiData as Poi
  detailPoi.value = null
  uiStore.closePanel()
  if (p) bufferAnalysis.runBuffer(p.lon, p.lat, bufferAnalysis.currentRadius.value, p.name)
}

function handleCloseDrawPanel() {
  drawAnalysis.clearDrawings()
}

function handleClearDrawings() {
  drawAnalysis.stopDraw()
  drawAnalysis.clearDrawings()
  bufferPickMode.value = false
  bufferCenterPicked.value = false
  bufferAnalysis.clearAll()
}

// ---- Buffer pick mode (separate from drawAnalysis) ----
function handleStartBufferPick() {
  drawAnalysis.stopDraw()
  bufferPickMode.value = true
  bufferCenterPicked.value = false
  bufferAnalysis.clearResults()
}

function previewBufferCircle() {
  const cp = bufferAnalysis.centerPoint.value
  if (!cp) return
  bufferAnalysis.previewCircle(cp.lon, cp.lat, bufferAnalysis.currentRadius.value)
}

function handleStopAllTools() {
  drawAnalysis.stopDraw()
  bufferPickMode.value = false
  bufferCenterPicked.value = false
  bufferAnalysis.clearResults()
}

function handleRunBufferFromPick() {
  const cp = bufferAnalysis.centerPoint.value
  if (!cp) return
  bufferAnalysis.runBuffer(cp.lon, cp.lat, bufferAnalysis.currentRadius.value)
}

async function handleExportCSV() {
  await export_.exportCurrentViewport('csv')
}

async function handleExportGeoJSON() {
  await export_.exportCurrentViewport('geojson')
}

// ---- Map click: handle POI popup + cluster unboxing + district highlight ----
// Priority: POI hit → popup, district hit → highlight only, empty → close
function onMapClick(event: any) {
  // Buffer pick mode intercepts clicks
  if (bufferPickMode.value) {
    const [lon, lat] = toLonLat(event.coordinate)
    bufferAnalysis.setCenter(lon, lat)
    bufferCenterPicked.value = true
    bufferAnalysis.previewCircle(lon, lat, bufferAnalysis.currentRadius.value)
    return
  }

  const m = sharedMap.value
  if (!m) return
  try {
    // 1) Check for POI hits first (use layerFilter to only check poi-layer)
    const poiFeatures = m.getFeaturesAtPixel(event.pixel, {
      layerFilter: (layer) => layer.getProperties().name === 'poi-layer',
    }) as any[]

    if (poiFeatures && poiFeatures.length > 0) {
      for (const feat of poiFeatures) {
        const poiId = feat.get('_poiId')
        const clustered = feat.get('features')
        if (clustered && Array.isArray(clustered)) {
          if (clustered.length === 1) {
            const inner = clustered[0]
            const innerId = inner.get('_poiId')
            if (innerId != null) {
              poi.handlePoiClick(inner, event.coordinate)
              return
            }
          } else {
            const view = m.getView()
            view.animate({
              center: event.coordinate,
              zoom: (view.getZoom() ?? 12) + 2,
              duration: 400,
            })
            return
          }
        }
        if (poiId != null) {
          poi.handlePoiClick(feat, event.coordinate)
          return
        }
      }
    }

    // 2) No POI hit — check for district hit (show stats in side panel)
    const districtFeatures = m.getFeaturesAtPixel(event.pixel, {
      layerFilter: (layer) => layer.getProperties().name === 'district-layer',
    }) as any[]

    if (districtFeatures && districtFeatures.length > 0) {
      const feat = districtFeatures[0]
      // Skip invisible (filtered out) features
      if (!feat.get('_visible')) {
        poi.closePopup()
        district.clearHighlight()
        return
      }
      const code = feat.get('_districtCode') as string
      const name = feat.get('_districtName') as string
      if (code) {
        district.highlightDistrict(code)
        mapStore.selectPoi(null)
        // Show district info in the sidepanel as a 'district' panel
        detailPoi.value = null
        districtInfo.value = { code, name }
        uiStore.openPanel('district')
        return
      }
    }

    // 3) Clicked empty space — close popup, clear district highlight
    poi.closePopup()
    district.clearHighlight()
  } catch {
    poi.closePopup()
  }
}

// ---- Move end handler: reload POIs and sync loadedPois ----
function syncLoadedPois() {
  const features = poi.rawSource.value.getFeatures()
  loadedPois.value = features.map((f: any) => ({
    id: f.get('_poiId') as number,
    lon: f.get('_poiLon') as number,
    lat: f.get('_poiLat') as number,
    categoryId: f.get('_poiCategoryId') as number,
    categoryName: f.get('_poiCategoryName') as string || '其他',
  }))
}

let moveEndTimer: ReturnType<typeof setTimeout> | null = null
function onMapMoveEnd() {
  if (moveEndTimer) clearTimeout(moveEndTimer)
  moveEndTimer = setTimeout(async () => {
    const bbox = sharedCurrentBbox.value
    if (!bbox) return
    try {
      await poi.loadPois(bbox)
      syncLoadedPois()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'POI 加载失败'
      globalError.value = msg
    }
  }, 200)
}

// ---- Lifecycle ----
onMounted(async () => {
  const checkMap = () => {
    if (sharedMap.value && sharedMapReady.value) {
      mapReady.value = true
      setupMap()
    } else {
      setTimeout(checkMap, 100)
    }
  }
  checkMap()

  window.addEventListener('resize', () => {
    uiStore.setWindowSize(window.innerWidth, window.innerHeight)
  })
})

function applyRouteQuery() {
  const q = route.query
  const catIds = new Set<number>()

  if (q.category) {
    const raw = String(q.category)
    raw.split(',').forEach((s) => {
      const id = parseInt(s, 10)
      if (!isNaN(id) && id >= 1 && id <= 5) catIds.add(id)
    })
  }

  mapStore.selectedCategoryIds = catIds

  if (q.district) {
    const distId = parseInt(String(q.district), 10)
    if (!isNaN(distId)) {
      district.highlightDistrict(String(distId))
    }
  }
}

function setupMap() {
  const m = sharedMap.value
  if (!m) return

  district.initialize()

  applyRouteQuery()

  watch(() => route.query, () => applyRouteQuery())

  m.addLayer(poi.poiLayer.value)
  m.addLayer(bufferAnalysis.highlightLayer.value)
  m.addLayer(drawAnalysis.drawLayer.value)
  m.addLayer(drawAnalysis.confirmedLayer.value)

  // Register popup overlay
  m.addOverlay(poi.popupOverlay.value)

  // Bind popup element directly to the popupHostRef div
  nextTick(() => {
    if (popupHostRef.value) {
      poi.popupOverlay.value.setElement(popupHostRef.value)
    }
  })

  m.on('singleclick', onMapClick)
  m.on('moveend', onMapMoveEnd)

  setTimeout(() => {
    const bbox = sharedCurrentBbox.value
    if (bbox) {
      poi.loadPois(bbox).then(() => syncLoadedPois())
    }
  }, 500)
}

onBeforeUnmount(() => {
  const m = sharedMap.value
  if (m) {
    m.un('singleclick', onMapClick)
    m.un('moveend', onMapMoveEnd)
  }
  if (moveEndTimer) clearTimeout(moveEndTimer)
  district.destroy()
})
</script>

<style scoped>
.map-view { display: flex; flex-direction: column; height: 100vh; width: 100vw; overflow: hidden; background: #0a1628; }

.map-sidebar {
  position: absolute; top: 56px; left: 0; z-index: 100; width: 300px; box-sizing: border-box;
  max-height: calc(100vh - 56px); overflow-y: auto; background: rgba(255,255,255,0.97);
  border-right: 1px solid #e0e4ea; padding: 10px; display: flex; flex-direction: column; gap: 8px;
  transition: width 0.25s ease; box-shadow: 2px 0 12px rgba(0,0,0,0.08);
}

.map-sidebar--collapsed { width: 40px; padding: 10px 8px; overflow-y: hidden; }

.sidebar-toggle {
  align-self: flex-end; background: none; border: 1px solid #d0d5dd; border-radius: 4px;
  padding: 2px 4px; cursor: pointer; color: #5a6c8a; display: flex; align-items: center;
  justify-content: center; flex-shrink: 0;
}
.sidebar-toggle:hover { background: #eef2f7; }

.mobile-sidebar-btn { position: absolute; top: 64px; left: 8px; z-index: 110; background: #fff; border: none; border-radius: 8px; padding: 8px 10px; box-shadow: 0 2px 8px rgba(0,0,0,0.15); cursor: pointer; color: #1a2a4a; }

.map-main { flex: 1; position: relative; overflow: hidden; }

.search-overlay { position: absolute; top: 12px; left: 50%; transform: translateX(-50%); z-index: 200; width: 400px; max-width: calc(100vw - 40px); }
.search-overlay--mobile { top: 8px; width: calc(100vw - 20px); }

.export-bar { position: absolute; bottom: 16px; right: 16px; z-index: 100; }

.map-loading-overlay { position: absolute; inset: 0; z-index: 9999; background: rgba(10,22,40,0.85); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 16px; color: #fff; font-size: 14px; }

.loading-spinner { width: 36px; height: 36px; border: 3px solid rgba(255,255,255,0.2); border-top-color: #fff; border-radius: 50%; animation: spin 0.8s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }

.error-toast { position: fixed; top: 68px; left: 50%; transform: translateX(-50%); z-index: 10000; background: #e74c3c; color: #fff; padding: 10px 20px; border-radius: 8px; font-size: 13px; display: flex; align-items: center; gap: 12px; box-shadow: 0 4px 16px rgba(231,76,60,0.3); cursor: pointer; max-width: 500px; }
.error-toast button { background: none; border: none; color: #fff; font-size: 18px; cursor: pointer; padding: 0; line-height: 1; }

@media (max-width: 768px) {
  .map-view--mobile .map-sidebar { width: 100%; max-height: 45vh; bottom: 0; top: auto; border-right: none; border-top: 1px solid #e0e4ea; border-radius: 16px 16px 0 0; box-shadow: 0 -4px 16px rgba(0,0,0,0.1); }
}
</style>
