// ============================================================
// usePoiLayer.ts — POI vector layer management
//
// Manages a vector layer for point-of-interest features:
// - Cluster source at low zoom (<14), real points at high zoom (>=14)
// - Category-based styling with distinct colors and circle markers
// - Click handler showing an overlay popup
// - Bbox-based loading on map moveend
// - Category multi-select filtering (5 categories)
// - Highlight selected POI with larger style
// ============================================================

import { ref, shallowRef, watch, type Ref } from 'vue'
import { Feature, Overlay } from 'ol'
import VectorLayer from 'ol/layer/Vector'
import VectorSource from 'ol/source/Vector'
import Cluster from 'ol/source/Cluster'
import { Circle as CircleStyle, Fill, Stroke, Style, Text } from 'ol/style'
import Point from 'ol/geom/Point'
import { fromLonLat } from 'ol/proj'
import { useMapStore } from '@/stores/mapStore'
import { useUiStore } from '@/stores/uiStore'
import { poiApi } from '@/api/modules/pois'
import type { BBox, Poi, PoiCategory, PoiQueryParams } from '@/api/types'
import { sharedMap, sharedCurrentBbox } from './useMap'

// ---- Constants ----
const DEFAULT_ZOOM = 12
const CLUSTER_ZOOM_THRESHOLD = 14

// ---- Category colors (match the 5 categories from spec) ----
const CATEGORY_COLORS: Record<string, string> = {
  '教育': '#4A90D9',
  '医疗': '#E8553D',
  '商业': '#F39C12',
  '交通': '#8E44AD',
  '文旅': '#27AE60',
}

const DEFAULT_COLOR = '#3388ff'
const POI_RADIUS = 6
const POI_HIGHLIGHT_RADIUS = 10
const CLUSTER_BASE_RADIUS = 12

// ---- Style caches ----
const poiStyleCache = new Map<string, Style>()
const clusterStyleCache = new Map<number, Style>()

function getPoiStyle(color: string, radius: number = POI_RADIUS): Style {
  const key = `${color}-${radius}`
  let cached = poiStyleCache.get(key)
  if (!cached) {
    cached = new Style({
      image: new CircleStyle({
        radius,
        fill: new Fill({ color }),
        stroke: new Stroke({ color: '#ffffff', width: 2 }),
      }),
      zIndex: 1,
    })
    poiStyleCache.set(key, cached)
  }
  return cached
}

function getClusterStyle(count: number): Style {
  let cached = clusterStyleCache.get(count)
  if (!cached) {
    const radius = Math.min(24, CLUSTER_BASE_RADIUS + Math.log2(count + 1) * 2.5)
    cached = new Style({
      image: new CircleStyle({
        radius,
        fill: new Fill({ color: 'rgba(20, 71, 128, 0.84)' }),
        stroke: new Stroke({ color: '#ffffff', width: 3 }),
      }),
      text: new Text({
        text: count >= 1000 ? '999+' : String(count),
        font: 'bold 12px sans-serif',
        fill: new Fill({ color: '#ffffff' }),
        stroke: new Stroke({ color: 'rgba(8, 37, 72, 0.8)', width: 2 }),
      }),
      zIndex: 2,
    })
    clusterStyleCache.set(count, cached)
  }
  return cached
}

// ============================================================
// Category helper — resolve color from category ID or name
// ============================================================
function resolveColor(catId: number, catName?: string): string {
  // common mapping: category IDs 1-5
  const idColorMap: Record<number, string> = {
    1: CATEGORY_COLORS['教育'],
    2: CATEGORY_COLORS['医疗'],
    3: CATEGORY_COLORS['商业'],
    4: CATEGORY_COLORS['交通'],
    5: CATEGORY_COLORS['文旅'],
  }
  if (idColorMap[catId]) return idColorMap[catId]
  if (catName && CATEGORY_COLORS[catName]) return CATEGORY_COLORS[catName]
  return DEFAULT_COLOR
}

function resolveCategoryName(catId: number): string {
  const names: Record<number, string> = {
    1: '教育',
    2: '医疗',
    3: '商业',
    4: '交通',
    5: '文旅',
  }
  return names[catId] || '其他'
}

// ============================================================
// ============================================================
// Module-level singleton for shared POI layer state
// All callers (MapView, MapContainer, etc.) must call usePoiLayer()
// but they all share the same underlying sources and layer.
// ============================================================

let _singleton: ReturnType<typeof createPoiLayer> | null = null

function createPoiLayer() {
  const mapStore = useMapStore()
  const uiStore = useUiStore()

  // ---- Sources ----
  const rawSource = shallowRef<VectorSource>(new VectorSource())
  const clusterSource = shallowRef<Cluster>(
    new Cluster({
      distance: 45,
      minDistance: 25,
      source: rawSource.value,
    }),
  )

  // ---- The layer (by default use the cluster source) ----
  const poiLayer = shallowRef<VectorLayer<Cluster | VectorSource>>(
    new VectorLayer({
      source: clusterSource.value,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      style: (function (feature: any): Style {
        const features = feature.get('features')
        if (features && Array.isArray(features) && features.length > 1) {
          return getClusterStyle(features.length)
        }
        const sourceFeature = features && Array.isArray(features) && features.length === 1
          ? features[0]
          : feature
        const color = sourceFeature.get('_poiColor') || DEFAULT_COLOR
        const isSelected = sourceFeature.get('_poiSelected') === true
        return getPoiStyle(color as string, isSelected ? POI_HIGHLIGHT_RADIUS : POI_RADIUS)
      }) as any,
      properties: { name: 'poi-layer' },
      minZoom: 8,
      maxZoom: 20,
    }),
  )

  // ---- Reactive state ----
  const loading = ref(false)
  const error = ref<string | null>(null)
  const allFeatures = shallowRef<Feature[]>([])
  const selectedFeatureId = ref<number | string | null>(null)
  const clusteringEnabled = ref(true) // user-persisted clustering preference

  // ---- Overlay popup ----
  const popupOverlay = shallowRef<Overlay>(
    new Overlay({
      autoPan: { animation: { duration: 250 } },
      positioning: 'bottom-center',
      offset: [0, -14],
    }),
  )
  const popupVisible = ref(false)
  const popupData = ref<{
    name: string
    categoryName: string
    address: string
    lon: number
    lat: number
  } | null>(null)
  const popupPosition = ref<[number, number] | undefined>(undefined)

  // ============================================================
  // Convert a POI into an OL Feature
  // ============================================================
  function poiToFeature(poi: Poi): Feature {
    const feature = new Feature({
      geometry: new Point(fromLonLat([poi.lon, poi.lat])),
    })
    feature.setId(poi.id)
    feature.set('_poiId', poi.id)
    feature.set('_poiName', poi.name)
    feature.set('_poiCategoryId', poi.categoryId)
    feature.set('_poiCategoryName', poi.categoryName || resolveCategoryName(poi.categoryId))
    feature.set('_poiColor', resolveColor(poi.categoryId, poi.categoryName))
    feature.set('_poiAddress', poi.address || '')
    feature.set('_poiLon', poi.lon)
    feature.set('_poiLat', poi.lat)
    feature.set('_poiDistrictName', poi.districtName || '')
    feature.set('_poiSelected', false)
    return feature
  }

  // ============================================================
  // Load POIs by bbox from the backend
  // ============================================================
  async function loadPois(bbox: BBox): Promise<void> {
    const map = sharedMap.value
    if (!map) return

    const zoom = map.getView().getZoom() ?? DEFAULT_ZOOM
    const [minLon, minLat, maxLon, maxLat] = bbox

    // Build query params with category filter from store
    const catIds = mapStore.selectedCategoryIds
    loading.value = true
    error.value = null

    try {
      // Use the bbox endpoint plus optional category parameters
      let pois: Poi[]
      const bboxParam = `${minLon},${minLat},${maxLon},${maxLat}`

      if (catIds.size > 0) {
        // With category filter — use query endpoint
        const queryParams: PoiQueryParams = {
          bbox: bboxParam,
          categories: Array.from(catIds).join(','),
          page: 1,
          size: zoom < CLUSTER_ZOOM_THRESHOLD ? 200 : 100,
        }
        const result = await poiApi.query(queryParams)
        pois = result.records || []
      } else {
        // No filter — use bbox endpoint directly
        pois = await poiApi.bbox(minLon, minLat, maxLon, maxLat)
      }

      // If categories are selected, filter client-side
      let filtered = pois
      if (catIds.size > 0) {
        filtered = pois.filter((p) => catIds.has(p.categoryId))
      }

      // Clear previous features
      rawSource.value.clear()

      const features = filtered.map(poiToFeature)
      rawSource.value.addFeatures(features)
      allFeatures.value = features

      // Toggle clustering based on zoom
      toggleClustering(zoom)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '未知错误'
      error.value = `POI 加载失败: ${msg}`
      console.error('[usePoiLayer] loadPois failed:', err)
    } finally {
      loading.value = false
    }
  }

  /**
   * Reload POIs from the current map bbox.
   */
  async function reloadPois(): Promise<void> {
    const bbox = sharedCurrentBbox.value
    if (!bbox) return
    await loadPois(bbox)
  }

  // ============================================================
  // Clustering toggle — respects user preference
  // ============================================================
  function toggleClustering(zoom: number): void {
    if (!clusteringEnabled.value) {
      poiLayer.value.setSource(rawSource.value)
      return
    }
    if (zoom < CLUSTER_ZOOM_THRESHOLD) {
      poiLayer.value.setSource(clusterSource.value)
      clusterSource.value.refresh()
    } else {
      poiLayer.value.setSource(rawSource.value)
    }
    poiLayer.value.changed()
  }

  function setClusteringEnabled(enabled: boolean): void {
    clusteringEnabled.value = enabled
    const zoom = sharedMap.value?.getView().getZoom() ?? 12
    toggleClustering(zoom)
  }

  // ============================================================
  // Click handler — show popup via OL Overlay
  // ============================================================
  function handlePoiClick(feature: Feature, coordinate: [number, number]): void {
    // Handle cluster: if wrapped, the caller already unwrapped single-feature clusters
    // Multi-feature clusters are handled by the caller (zoom-in)
    const features = feature.get('features')
    if (features && Array.isArray(features) && features.length > 1) {
      return
    }

    popupData.value = {
      name: feature.get('_poiName') || '',
      categoryName: feature.get('_poiCategoryName') || '',
      address: feature.get('_poiAddress') || '',
      lon: feature.get('_poiLon') || 0,
      lat: feature.get('_poiLat') || 0,
    }
    popupPosition.value = coordinate
    popupOverlay.value.setPosition(coordinate)
    popupVisible.value = true

    // Store the POI id so the store can be queried for full details
    const poiId = feature.get('_poiId') as number
    mapStore.selectPoi({
      id: poiId,
      name: feature.get('_poiName'),
      categoryId: feature.get('_poiCategoryId'),
      categoryName: feature.get('_poiCategoryName'),
      address: feature.get('_poiAddress'),
      lon: feature.get('_poiLon'),
      lat: feature.get('_poiLat'),
      districtName: feature.get('_poiDistrictName'),
    })
  }

  function closePopup(): void {
    popupVisible.value = false
    popupData.value = null
    popupPosition.value = undefined
    popupOverlay.value.setPosition(undefined)
  }

  // ============================================================
  // Selection / highlight
  // ============================================================
  function highlightPoi(featureId: number | string | null): void {
    // Reset previous selection
    if (selectedFeatureId.value !== null) {
      const prev = findFeatureById(selectedFeatureId.value)
      if (prev) {
        prev.set('_poiSelected', false)
        prev.changed()
      }
    }

    selectedFeatureId.value = featureId

    if (featureId !== null) {
      const feat = findFeatureById(featureId)
      if (feat) {
        feat.set('_poiSelected', true)
        feat.changed()
      }
    }
  }

  function findFeatureById(id: number | string): Feature | undefined {
    return rawSource.value.getFeatureById(id) || undefined
  }

  // ============================================================
  // Category filtering
  // ============================================================
  function applyCategoryFilter(): void {
    const catIds = mapStore.selectedCategoryIds

    for (const feat of allFeatures.value) {
      const catId = feat.get('_poiCategoryId') as number
      if (catIds.size === 0 || catIds.has(catId)) {
        // Show — if not shown, add back
        if (!rawSource.value.hasFeature(feat)) {
          rawSource.value.addFeature(feat)
        }
      } else {
        // Hide — remove from source
        if (rawSource.value.hasFeature(feat)) {
          rawSource.value.removeFeature(feat)
        }
      }
    }

    // Refresh cluster
    clusterSource.value.refresh()
  }

  // ============================================================
  // Load categories from backend
  // ============================================================
  async function loadCategories(): Promise<void> {
    try {
      const cats = await poiApi.listCategories()
      mapStore.setCategories(cats)
    } catch (err) {
      console.error('[usePoiLayer] loadCategories failed:', err)
    }
  }

  // ============================================================
  // Watchers — react to store changes
  // ============================================================

  // When category filter changes, re-apply
  watch(
    () => mapStore.selectedCategoryIds,
    () => {
      applyCategoryFilter()
    },
    { deep: true },
  )

  // ============================================================
  // Exported API
  // ============================================================

  return {
    // reactive state
    poiLayer,
    rawSource,
    clusterSource,
    loading,
    error,
    allFeatures,
    selectedFeatureId,
    popupOverlay,
    popupVisible,
    popupData,
    popupPosition,
    // actions
    poiToFeature,
    loadPois,
    reloadPois,
    toggleClustering,
    setClusteringEnabled,
    clusteringEnabled,
    handlePoiClick,
    closePopup,
    highlightPoi,
    findFeatureById,
    applyCategoryFilter,
    loadCategories,
  }
}

// ============================================================
// Exported singleton accessor
// ============================================================
export function usePoiLayer() {
  if (!_singleton) {
    _singleton = createPoiLayer()
  }
  return _singleton
}

// Re-export for convenience
export { CATEGORY_COLORS, resolveColor, resolveCategoryName }
