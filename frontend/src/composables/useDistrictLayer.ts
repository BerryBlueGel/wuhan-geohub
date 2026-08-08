// ============================================================
// useDistrictLayer.ts — District boundary layer management
//
// Renders Wuhan's 13 administrative districts as a vector layer.
// - Attempts WMS from GeoServer; falls back to Spring Boot GeoJSON API
// - Click: highlight selected district, update store
// - Hover: show district name in a tooltip
// - Per-district fill colour from fixed adcode→colour map
// - District name labels with declutter at zoom≥9
// - Visibility filter from mapStore.selectedDistrictCodes
// ============================================================

import { ref, shallowRef, watch } from 'vue'
import type { FeatureLike } from 'ol/Feature'
import { Feature, Overlay } from 'ol'
import MapBrowserEvent from 'ol/MapBrowserEvent'
import VectorLayer from 'ol/layer/Vector'
import VectorSource from 'ol/source/Vector'
import TileLayer from 'ol/layer/Tile'
import TileWMS from 'ol/source/TileWMS'
import GeoJSON from 'ol/format/GeoJSON'
import { Style, Stroke, Fill, Text } from 'ol/style'
import Point from 'ol/geom/Point'
import type Geometry from 'ol/geom/Geometry'
import Polygon from 'ol/geom/Polygon'
import MultiPolygon from 'ol/geom/MultiPolygon'
import { useMapStore } from '@/stores/mapStore'
import { useUiStore } from '@/stores/uiStore'
import { sharedMap } from './useMap'
import type { District } from '@/api/types'
import http from '@/api/index'
import {
  getDistrictColor,
  districtFillColor,
  districtStrokeColor,
  WUHAN_13_DISTRICT_CODES,
} from '@/utils/colors'

// ---- Constants ----
const GEOSERVER_WMS_URL = (import.meta as any).env?.VITE_GEOSERVER_WMS_URL || '/geoserver/wuhan/wms'

// Base opacity/width values
const FILL_ALPHA_DEFAULT = 0.15
const FILL_ALPHA_HOVER = 0.25
const FILL_ALPHA_SELECTED = 0.32
const STROKE_WIDTH_DEFAULT = 1.8
const STROKE_WIDTH_HOVER = 2.5
const STROKE_WIDTH_SELECTED = 3

// ---- Style factory functions ----
function buildDistrictStyle(adcode: string, state: 'default' | 'hover' | 'selected'): Style {
  const alpha =
    state === 'selected' ? FILL_ALPHA_SELECTED :
    state === 'hover' ? FILL_ALPHA_HOVER :
    FILL_ALPHA_DEFAULT
  const width =
    state === 'selected' ? STROKE_WIDTH_SELECTED :
    state === 'hover' ? STROKE_WIDTH_HOVER :
    STROKE_WIDTH_DEFAULT

  return new Style({
    fill: new Fill({ color: districtFillColor(adcode, alpha) }),
    stroke: new Stroke({ color: districtStrokeColor(adcode), width }),
    zIndex: state === 'selected' ? 10 : state === 'hover' ? 5 : 1,
  })
}

// ---- Label style ----
function buildLabelStyle(adcode: string, districtName: string, isSelected: boolean): Style {
  return new Style({
    text: new Text({
      text: districtName,
      font: isSelected ? 'bold 13px sans-serif' : '12px sans-serif',
      fill: new Fill({ color: '#1a2a4a' }),
      stroke: new Stroke({ color: '#ffffff', width: 3 }),
      overflow: true,
    }),
    zIndex: 20,
  })
}

/**
 * Return a label point that is guaranteed to lie inside the district.
 * Wuhan district geometries are MultiPolygons, so calling getInteriorPoint()
 * directly falls back to an extent centre. For a MultiPolygon, OpenLayers
 * returns one interior point per polygon with the available horizontal width
 * in the third coordinate; the widest component is the best label anchor.
 */
function getDistrictLabelPoint(geometry: Geometry): Point | null {
  if (geometry instanceof Polygon) {
    return geometry.getInteriorPoint()
  }

  if (geometry instanceof MultiPolygon) {
    const coordinates = geometry.getInteriorPoints().getCoordinates()
    if (coordinates.length === 0) return null

    const best = coordinates.reduce((currentBest, coordinate) => {
      const bestWidth = Number(currentBest[2] ?? 0)
      const candidateWidth = Number(coordinate[2] ?? 0)
      return candidateWidth > bestWidth ? coordinate : currentBest
    })
    return new Point([best[0], best[1]])
  }

  return null
}

// ============================================================
// useDistrictLayer composable
// ============================================================
export function useDistrictLayer() {
  const mapStore = useMapStore()
  const uiStore = useUiStore()

  // ---- Sources & layers ----
  const geoJsonSource = shallowRef<VectorSource>(new VectorSource())
  const vectorLayer = shallowRef<VectorLayer<VectorSource>>(
    new VectorLayer({
      source: geoJsonSource.value,
      properties: { name: 'district-layer' },
      zIndex: 4,
      minZoom: 8,
      maxZoom: 20,
    }),
  )

  // Label layer — separate layer so declutter works independently
  const labelSource = shallowRef<VectorSource>(new VectorSource())
  const labelLayer = shallowRef<VectorLayer<VectorSource>>(
    new VectorLayer({
      source: labelSource.value,
      properties: { name: 'district-labels' },
      zIndex: 5,
      minZoom: 9,
      maxZoom: 20,
      declutter: true,
    }),
  )

  const wmsLayer = shallowRef<TileLayer<TileWMS> | null>(null)
  const wmsVisible = ref(false)
  const wmsError = ref<string | null>(null)

  // ---- Reactive state ----
  const visible = ref(true)
  const highlightedDistrictCode = ref<string | null>(null)
  const hoveredDistrictCode = ref<string | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)
  const usingFallback = ref(false)
  const districts = shallowRef<District[]>([])

  const geoJsonFormat = new GeoJSON()

  // ---- Feature cache for quick adcode→feature lookup ----
  const featureByAdcode = new Map<string, import('ol/Feature').default>()

  // ============================================================
  // Per-district style function (replaces global DISTRICT_STYLE)
  // ============================================================
  function featureStyleFn(feature: import('ol/Feature').default): Style {
    const adcode = feature.get('_districtCode') as string
    const state = feature.get('_styleState') as string || 'default'
    return buildDistrictStyle(adcode, state as 'default' | 'hover' | 'selected')
  }

  // ============================================================
  // Apply visibility based on store.selectedDistrictCodes
  // ============================================================
  function applyDistrictVisibility() {
    const selected = new Set(mapStore.selectedDistrictCodes)
    let clearedHover = false

    for (const [adcode, feature] of featureByAdcode.entries()) {
      if (selected.has(adcode)) {
        feature.set('_visible', true)
        // Reset style to default if not highlighted/hovered
        if (adcode !== highlightedDistrictCode.value && adcode !== hoveredDistrictCode.value) {
          feature.set('_styleState', 'default')
          feature.setStyle(buildDistrictStyle(adcode, 'default'))
        }
      } else {
        feature.set('_visible', false)
        feature.set('_styleState', 'default')
        feature.setStyle(new Style({})) // invisible — no fill, no stroke

        if (highlightedDistrictCode.value === adcode) {
          highlightedDistrictCode.value = null
        }
        if (hoveredDistrictCode.value === adcode) {
          hoveredDistrictCode.value = null
          clearedHover = true
        }
      }
    }

    if (clearedHover) {
      sharedMap.value?.getTargetElement().style.setProperty('cursor', '')
    }

    // Refresh source to trigger re-render
    geoJsonSource.value.changed()

    // Also update label visibility
    updateLabels()

    // Sync WMS filter if enabled
    syncWmsFilter()
  }

  // ============================================================
  // Labels — create textual label features using centroid
  // ============================================================
  function updateLabels() {
    labelSource.value.clear()
    const selected = new Set(mapStore.selectedDistrictCodes)

    for (const [adcode, feature] of featureByAdcode.entries()) {
      if (!selected.has(adcode)) continue

      const name = feature.get('_districtName') as string
      const isSel = adcode === highlightedDistrictCode.value

      // Use a true interior point; never fall back to the extent centre because
      // it can lie outside a complex or multi-part administrative boundary.
      const geometry = feature.getGeometry()
      if (!geometry) continue

      const interiorPoint = getDistrictLabelPoint(geometry)
      if (!interiorPoint) continue

      const labelFeature = new Feature({
        geometry: interiorPoint,
        _districtCode: adcode,
        _districtName: name,
      })
      labelFeature.setStyle(buildLabelStyle(adcode, name, isSel))
      labelSource.value.addFeature(labelFeature)
    }
  }

  // ============================================================
  // WMS layer attempt
  // ============================================================
  function createWmsLayer(): TileLayer<TileWMS> {
    const layer = new TileLayer({
      source: new TileWMS({
        url: GEOSERVER_WMS_URL,
        params: {
          LAYERS: 'wuhan:wuhan_districts',
          TILED: true,
          FORMAT: 'image/png',
          TRANSPARENT: true,
        },
        serverType: 'geoserver',
        transition: 200,
      }),
      visible: false,
      opacity: 0.8,
      zIndex: 2,
      properties: { name: 'district-wms' },
    })
    // Add tile load error listener
    const wmsSource = layer.getSource() as TileWMS
    if (wmsSource) {
      wmsSource.on('tileloaderror', () => {
        wmsError.value = 'GeoServer WMS 图层加载失败 — 请检查 GeoServer 是否运行'
        console.warn('[useDistrictLayer] WMS tile load error')
      })
      wmsSource.on('tileloadend', () => {
        // Clear error when tiles start loading successfully
        wmsError.value = null
      })
    }
    wmsLayer.value = layer
    return layer
  }

  // ============================================================
  // Sync WMS CQL_FILTER with selected district codes
  // ============================================================
  function syncWmsFilter() {
    if (!wmsLayer.value || !wmsVisible.value) return

    const wmsSource = wmsLayer.value.getSource() as TileWMS
    if (!wmsSource) return

    const selected = mapStore.selectedDistrictCodes
    if (selected.length === 0) {
      // Don't show WMS with empty filter — hide the WMS layer
      wmsLayer.value.setVisible(false)
      return
    }

    if (selected.length >= WUHAN_13_DISTRICT_CODES.length) {
      // All selected — remove CQL_FILTER
      const params = wmsSource.getParams()
      delete params.CQL_FILTER
      delete (params as any)._cb // cache buster
      wmsSource.updateParams(params)
      wmsSource.refresh()
      return
    }

    // Build CQL_FILTER with whitelist adcodes
    const adcodeList = selected.map(c => `'${c}'`).join(',')
    const cqlFilter = `adcode IN (${adcodeList})`

    const params = wmsSource.getParams()
    params.CQL_FILTER = cqlFilter
    // Add cache-busting param for GeoWebCache
    ;(params as any)._cb = Date.now()
    wmsSource.updateParams(params)
    wmsSource.refresh()
  }

  // ============================================================
  // Load districts as GeoJSON (primary or fallback)
  // ============================================================
  async function loadDistrictsGeoJSON(): Promise<void> {
    loading.value = true
    error.value = null

    try {
      // Fetch GeoJSON from Spring Boot endpoint
      const response = await http.get('/districts/geojson')
      const geojson = (response as any)?.data || response

      if (!geojson) {
        throw new Error('空的 GeoJSON 响应')
      }

      geoJsonSource.value.clear()
      featureByAdcode.clear()
      const features = geoJsonFormat.readFeatures(geojson, {
        dataProjection: 'EPSG:4326',
        featureProjection: 'EPSG:3857',
      })

      // Attach district metadata to each feature
      features.forEach((feat) => {
        const props = feat.getProperties()
        const code = props.adcode || props.code || ''
        const name = props.name || props.districtName || ''
        feat.set('_districtCode', String(code))
        feat.set('_districtName', String(name))
        feat.setId(String(code))
        feat.set('_styleState', 'default')
        feat.set('_visible', true)
        featureByAdcode.set(String(code), feat)
      })

      geoJsonSource.value.addFeatures(features)

      // Set the per-feature style function AFTER adding features
      vectorLayer.value.setStyle(
        (feature: FeatureLike) => {
          const feat = feature as import('ol/Feature').default
          return featureStyleFn(feat)
        },
      )

      // Apply initial visibility
      applyDistrictVisibility()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '未知错误'
      error.value = `区划数据加载失败: ${msg}`
      console.error('[useDistrictLayer] loadDistrictsGeoJSON failed:', err)
    } finally {
      loading.value = false
    }
  }

  /**
   * Initialise: try WMS, fall back to GeoJSON.
   */
  async function initialize(): Promise<void> {
    const map = sharedMap.value
    if (!map) {
      console.warn('[useDistrictLayer] Map not ready yet')
      return
    }

    usingFallback.value = true // start with fallback assumption

    // Create WMS layer — starts invisible, toggled by user
    const wms = createWmsLayer()
    // Add WMS to map
    map.addLayer(wms)

    // Always load GeoJSON (it provides the vector interactivity)
    await loadDistrictsGeoJSON()

    // Add vector layer to map
    map.addLayer(vectorLayer.value)
    // Add label layer
    map.addLayer(labelLayer.value)

    // Hover handler only — click is handled by MapView's unified singleclick
    ;(map as any).on('pointermove', onDistrictPointerMove)
  }

  // ============================================================
  // Click handler — highlight selected district
  // ============================================================
  function onDistrictClick(evt: MapBrowserEvent<PointerEvent>): void {
    const map = sharedMap.value
    if (!map) return

    const pixel = map.getPixelFromCoordinate(evt.coordinate)
    const features = map.getFeaturesAtPixel(pixel, {
      layerFilter: (layer) =>
        layer.getProperties().name === 'district-layer',
    })

    if (!features || features.length === 0) {
      clearHighlight()
      // Don't interfere with POI clicks on mobile
      return
    }

    // Take the first hit
    const feature = features[0] as import('ol/Feature').default
    const code = feature.get('_districtCode') as string
    const name = feature.get('_districtName') as string

    // Check if visible (filtered)
    if (!feature.get('_visible')) return

    highlightDistrict(code)

    // Update store
    mapStore.selectPoi(null) // deselect any POI

    // Open the side panel
    uiStore.openPanel('district')
  }

  // ============================================================
  // Pointer-move — hover tooltip
  // ============================================================
  function onDistrictPointerMove(evt: MapBrowserEvent<PointerEvent>): void {
    const map = sharedMap.value
    if (!map) return

    const pixel = map.getPixelFromCoordinate(evt.coordinate)
    const hit = map.hasFeatureAtPixel(pixel, {
      layerFilter: (layer) =>
        layer.getProperties().name === 'district-layer',
    })

    if (hit) {
      const features = map.getFeaturesAtPixel(pixel, {
        layerFilter: (layer) =>
          layer.getProperties().name === 'district-layer',
      })
      if (features && features.length > 0) {
        const feature = features[0] as import('ol/Feature').default
        const code = feature.get('_districtCode') as string
        // Only hover visible features
        if (!feature.get('_visible')) {
          // Move off invisible feature
          if (hoveredDistrictCode.value) {
            resetFeatureStyle(hoveredDistrictCode.value)
            hoveredDistrictCode.value = null
            map.getTargetElement().style.cursor = ''
          }
          return
        }
        if (code !== hoveredDistrictCode.value) {
          // Reset previous hover
          if (hoveredDistrictCode.value) {
            resetFeatureStyle(hoveredDistrictCode.value)
          }
          hoveredDistrictCode.value = code
          setFeatureStyleState(code, 'hover')
          map.getTargetElement().style.cursor = 'pointer'
        }
        return
      }
    }

    // Not over a district
    if (hoveredDistrictCode.value) {
      resetFeatureStyle(hoveredDistrictCode.value)
      hoveredDistrictCode.value = null
      map.getTargetElement().style.cursor = ''
    }
  }

  // ============================================================
  // Highlight & style helpers
  // ============================================================
  function highlightDistrict(code: string): void {
    const nextFeature = featureByAdcode.get(code)
    if (!nextFeature || !nextFeature.get('_visible')) return

    // Reset previous
    if (highlightedDistrictCode.value) {
      resetFeatureStyle(highlightedDistrictCode.value)
    }

    highlightedDistrictCode.value = code
    setFeatureStyleState(code, 'selected')
    updateLabels()
  }

  function clearHighlight(): void {
    if (highlightedDistrictCode.value) {
      resetFeatureStyle(highlightedDistrictCode.value)
      highlightedDistrictCode.value = null
      updateLabels()
    }
  }

  function setFeatureStyleState(code: string, state: 'default' | 'hover' | 'selected'): void {
    const feature = featureByAdcode.get(code)
    if (feature?.get('_visible')) {
      feature.set('_styleState', state)
      feature.setStyle(buildDistrictStyle(code, state))
    }
  }

  function resetFeatureStyle(code: string): void {
    const feature = featureByAdcode.get(code)
    if (feature) {
      feature.set('_styleState', 'default')
      feature.setStyle(
        feature.get('_visible')
          ? buildDistrictStyle(code, 'default')
          : new Style({}),
      )
    }
  }

  // ============================================================
  // Zoom to a single district
  // ============================================================
  function zoomToDistrict(adcode: string): void {
    const map = sharedMap.value
    if (!map) return

    const feature = featureByAdcode.get(adcode)
    if (!feature) return

    const geometry = feature.getGeometry()
    if (!geometry) return

    const extent = geometry.getExtent()
    map.getView().fit(extent, {
      padding: [50, 50, 50, 50],
      duration: 600,
      maxZoom: 14,
    })
  }

  /**
   * Fit to all visible districts' union extent.
   */
  function fitToAllDistricts(): void {
    const map = sharedMap.value
    if (!map) return

    const selected = new Set(mapStore.selectedDistrictCodes)
    let unionExtent: number[] | null = null

    for (const [adcode, feature] of featureByAdcode.entries()) {
      if (!selected.has(adcode)) continue
      const extent = feature.getGeometry()?.getExtent()
      if (!extent) continue
      if (!unionExtent) {
        unionExtent = extent.slice()
      } else {
        unionExtent[0] = Math.min(unionExtent[0], extent[0])
        unionExtent[1] = Math.min(unionExtent[1], extent[1])
        unionExtent[2] = Math.max(unionExtent[2], extent[2])
        unionExtent[3] = Math.max(unionExtent[3], extent[3])
      }
    }

    if (unionExtent) {
      map.getView().fit(unionExtent, {
        padding: [40, 40, 40, 40],
        duration: 600,
        maxZoom: 12,
      })
    }
  }

  // ============================================================
  // Visibility toggle
  // ============================================================
  function toggleVisibility(): void {
    visible.value = !visible.value
    vectorLayer.value.setVisible(visible.value)
    labelLayer.value.setVisible(visible.value)
    if (wmsLayer.value) {
      wmsLayer.value.setVisible(visible.value && wmsVisible.value)
    }
  }

  function toggleWms(): void {
    wmsVisible.value = !wmsVisible.value
    if (wmsLayer.value) {
      wmsLayer.value.setVisible(wmsVisible.value && visible.value)
      if (wmsVisible.value) {
        syncWmsFilter()
      }
    }
  }

  // ============================================================
  // Watch district filter changes
  // ============================================================
  watch(
    () => mapStore.selectedDistrictCodes,
    () => {
      applyDistrictVisibility()
    },
    { deep: true },
  )

  // ============================================================
  // Teardown
  // ============================================================
  function destroy(): void {
    const map = sharedMap.value
    if (map) {
      ;(map as any).un('pointermove', onDistrictPointerMove)
      try {
        map.removeLayer(vectorLayer.value)
        map.removeLayer(labelLayer.value)
        if (wmsLayer.value) {
          map.removeLayer(wmsLayer.value)
        }
      } catch {
        // layer may already be removed
      }
    }
    geoJsonSource.value.clear()
    labelSource.value.clear()
    featureByAdcode.clear()
    highlightedDistrictCode.value = null
    hoveredDistrictCode.value = null
  }

  // ============================================================
  // Exported API
  // ============================================================

  return {
    // state
    vectorLayer,
    labelLayer,
    wmsLayer,
    wmsVisible,
    wmsError,
    geoJsonSource,
    visible,
    highlightedDistrictCode,
    hoveredDistrictCode,
    loading,
    error,
    usingFallback,
    districts,
    // actions
    initialize,
    loadDistrictsGeoJSON,
    highlightDistrict,
    clearHighlight,
    toggleVisibility,
    toggleWms,
    zoomToDistrict,
    fitToAllDistricts,
    applyDistrictVisibility,
    destroy,
  }
}
