// ============================================================
// useBufferAnalysis.ts — Buffer / proximity analysis
//
// Buffer tool: click a point on the map, select a POI, or use
// a search result as the buffer center.
// Radius presets: 500m, 1km, 2km, 3km, 5km + custom.
// Turf.js: create circle, count hits.
// PostGIS: call /api/spatial/buffer with same params.
// Dual comparison display.
// Renders buffer circle on the map at the center point.
// ============================================================

import { ref, shallowRef } from 'vue'
import { Feature } from 'ol'
import VectorLayer from 'ol/layer/Vector'
import VectorSource from 'ol/source/Vector'
import { Style, Stroke, Fill, Circle as CircleStyle, Text } from 'ol/style'
import Polygon from 'ol/geom/Polygon'
import Point from 'ol/geom/Point'
import { fromLonLat } from 'ol/proj'
import { useMapStore } from '@/stores/mapStore'
import { useUiStore } from '@/stores/uiStore'
import { spatialApi } from '@/api/modules/spatial'
import { sharedMap } from './useMap'
import type { ServerSpatialResult, ClientSpatialResult, SpatialComparison, BufferRequest } from '@/api/types'
import { createCirclePolygon } from '@/utils/geo/format'

// ---- Turf imports ----
import {
  circle as turfCircle,
  booleanPointInPolygon,
  point as turfPoint,
} from '@turf/turf'
import type { Feature as GeoJsonFeature, Point as GeoJsonPoint, Polygon as GeoJsonPolygon } from 'geojson'

// ---- Constants ----
const RADIUS_PRESETS = [
  { label: '500m', value: 500 },
  { label: '1km', value: 1000 },
  { label: '2km', value: 2000 },
  { label: '3km', value: 3000 },
  { label: '5km', value: 5000 },
]

const BUFFER_STYLE = new Style({
  fill: new Fill({ color: 'rgba(26, 115, 232, 0.08)' }),
  stroke: new Stroke({ color: '#1a73e8', width: 2.5, lineDash: [10, 5] }),
})

const HIGHLIGHT_STYLE = new Style({
  image: new CircleStyle({
    radius: 9,
    fill: new Fill({ color: 'rgba(230, 126, 34, 0.8)' }),
    stroke: new Stroke({ color: '#ffffff', width: 2 }),
  }),
  zIndex: 999,
})

// ============================================================
// useBufferAnalysis composable
// ============================================================
export function useBufferAnalysis(
  getLoadedPois: () => { lon: number; lat: number; categoryName: string; id: number }[],
) {
  const mapStore = useMapStore()
  const uiStore = useUiStore()

  // ---- Sources & layers ----
  const bufferSource = shallowRef<VectorSource>(new VectorSource())
  const bufferLayer = shallowRef<VectorLayer<VectorSource>>(
    new VectorLayer({
      source: bufferSource.value,
      style: BUFFER_STYLE,
      properties: { name: 'buffer-layer' },
      zIndex: 5,
    }),
  )

  const highlightSource = shallowRef<VectorSource>(new VectorSource())
  const highlightLayer = shallowRef<VectorLayer<VectorSource>>(
    new VectorLayer({
      source: highlightSource.value,
      style: HIGHLIGHT_STYLE,
      properties: { name: 'buffer-highlight-layer' },
      zIndex: 10,
    }),
  )

  // ---- Reactive state ----
  const centerPoint = ref<{ lon: number; lat: number; name?: string } | null>(null)
  const currentRadius = ref(1000)
  const turfResult = ref<ClientSpatialResult | null>(null)
  const postgisResult = ref<ServerSpatialResult | null>(null)
  const comparison = ref<SpatialComparison | null>(null)
  const isAnalyzing = ref(false)
  const analysisError = ref<string | null>(null)
  const bufferActive = ref(false)

  // ---- Timing ----
  let turfTimeMs = 0

  // ============================================================
  // Create a buffer circle feature on the map
  // ============================================================
  function createBufferFeature(
    lon: number,
    lat: number,
    radiusM: number,
    label?: string,
  ): { circle: Feature; center: Feature } {
    const circleGeoJSON = createCirclePolygon(lon, lat, radiusM, 64)
    const ring = circleGeoJSON.coordinates[0]
    const projectedRing = ring.map(([clon, clat]) => fromLonLat([clon, clat]))

    const circleFeature = new Feature({
      geometry: new Polygon([projectedRing]),
    })
    circleFeature.set('_type', 'buffer-circle')
    circleFeature.set('_radiusM', radiusM)

    const centerFeature = new Feature({
      geometry: new Point(fromLonLat([lon, lat])),
    })
    centerFeature.set('_type', 'buffer-center')

    if (label) {
      centerFeature.setStyle(
        new Style({
          image: new CircleStyle({
            radius: 7,
            fill: new Fill({ color: '#1a73e8' }),
            stroke: new Stroke({ color: '#ffffff', width: 2.5 }),
          }),
          text: new Text({
            text: label,
            font: 'bold 11px sans-serif',
            fill: new Fill({ color: '#1a73e8' }),
            stroke: new Stroke({ color: '#ffffff', width: 3 }),
            offsetY: 20,
          }),
        }),
      )
    }

    return { circle: circleFeature, center: centerFeature }
  }

  // ============================================================
  // Run buffer analysis
  // ============================================================
  async function runBuffer(
    lon: number,
    lat: number,
    radiusM: number,
    name?: string,
  ): Promise<void> {
    const map = sharedMap.value
    if (!map) return

    centerPoint.value = { lon, lat, name }
    currentRadius.value = radiusM

    clearResults()

    // Ensure layers on map
    if (!map.getLayers().getArray().includes(bufferLayer.value)) {
      map.addLayer(bufferLayer.value)
    }
    if (!map.getLayers().getArray().includes(highlightLayer.value)) {
      map.addLayer(highlightLayer.value)
    }

    // Draw buffer on map
    const { circle, center } = createBufferFeature(lon, lat, radiusM, name)
    bufferSource.value.addFeature(circle)
    bufferSource.value.addFeature(center)
    bufferActive.value = true

    // ---- Turf.js immediate analysis ----
    const turfStart = performance.now()
    const pois = getLoadedPois()

    const circlePoly = turfCircle([lon, lat], radiusM / 1000, {
      steps: 64,
      units: 'kilometers',
    }) as GeoJsonFeature<GeoJsonPolygon>

    let turfHits = 0
    const breakdownMap = new Map<string, number>()

    for (const poi of pois) {
      try {
        const pt = turfPoint([poi.lon, poi.lat])
        const inside = booleanPointInPolygon(pt, circlePoly)
        if (inside) {
          turfHits++
          const cat = poi.categoryName || '其他'
          breakdownMap.set(cat, (breakdownMap.get(cat) || 0) + 1)
        }
      } catch {
        // skip malformed point
      }
    }

    turfTimeMs = performance.now() - turfStart

    turfResult.value = {
      poiCount: turfHits,
      categoryBreakdown: Array.from(breakdownMap.entries()).map(
        ([categoryName, count]) => ({ categoryName, count }),
      ),
    }

    // ---- PostGIS confirmation ----
    isAnalyzing.value = true
    analysisError.value = null

    try {
      const req: BufferRequest = {
        centerLon: lon,
        centerLat: lat,
        radiusMeters: radiusM,
      }
      const result = await spatialApi.buffer(req)
      postgisResult.value = result

      // Build comparison
      comparison.value = {
        clientCount: turfHits,
        serverCount: result.totalCount,
        clientTimeMs: turfTimeMs,
        serverTimeMs: result.timeMs,
        countDiff: result.totalCount - turfHits,
        commonPoiCount: Math.min(turfHits, result.totalCount),
        diffExplanation: turfHits > result.totalCount
          ? '前端已加载 POI 可能重复计算'
          : '前端仅分析已加载缓存 POI，PostGIS 查询全表',
      }

      // Highlight PostGIS-confirmed POIs
      highlightSource.value.clear()
      for (const feat of result.features) {
        const geo = feat as Record<string, unknown>
        const geometry = geo.geometry as Record<string, unknown> | undefined
        const coords = geometry?.coordinates as number[] | undefined
        if (coords && coords.length >= 2) {
          const feature = new Feature({
            geometry: new Point(fromLonLat([coords[0], coords[1]])),
          })
          feature.set('_poiId', geo.id)
          feature.set('_poiName', geo.name)
          highlightSource.value.addFeature(feature)
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '未知错误'
      analysisError.value = `PostGIS 缓冲区分析失败: ${msg}`
      console.error('[useBufferAnalysis] PostGIS buffer failed:', err)
    } finally {
      isAnalyzing.value = false
    }
  }

  async function rerunBuffer(): Promise<void> {
    const cp = centerPoint.value
    if (!cp) return
    await runBuffer(cp.lon, cp.lat, currentRadius.value, cp.name)
  }

  function setCenter(lon: number, lat: number, name?: string): void {
    centerPoint.value = { lon, lat, name }
  }

  async function setRadius(radiusM: number): Promise<void> {
    currentRadius.value = radiusM
    await rerunBuffer()
  }

  function clearResults(): void {
    bufferSource.value.clear()
    highlightSource.value.clear()
    turfResult.value = null
    postgisResult.value = null
    comparison.value = null
    analysisError.value = null
    bufferActive.value = false
  }

  function clearAll(): void {
    clearResults()
    centerPoint.value = null
  }

  /**
   * Update the preview circle on the map (no API call).
   * Clears old buffer source features, creates new circle + center,
   * and adds them to the buffer source.
   */
  function previewCircle(lon: number, lat: number, radiusM: number): void {
    bufferSource.value.clear()
    const features = createBufferFeature(lon, lat, radiusM)
    bufferSource.value.addFeature(features.circle)
    bufferSource.value.addFeature(features.center)
    bufferActive.value = true
  }

  return {
    bufferLayer,
    bufferSource,
    highlightLayer,
    highlightSource,
    centerPoint,
    currentRadius,
    RADIUS_PRESETS,
    turfResult,
    postgisResult,
    comparison,
    isAnalyzing,
    analysisError,
    bufferActive,
    runBuffer,
    rerunBuffer,
    previewCircle,
    setCenter,
    setRadius,
    clearResults,
    clearAll,
  }
}
