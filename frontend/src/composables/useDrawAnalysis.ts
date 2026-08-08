// ============================================================
// useDrawAnalysis.ts — Freehand draw + spatial analysis
//
// OpenLayers Draw interaction for Circle, Rectangle, Polygon.
// Turf.js immediate analysis on draw end:
//   - Count POIs inside geometry
//   - Category breakdown
// Backend PostGIS confirmation for authoritative results.
// Dual-result panel: Turf estimate vs PostGIS confirmed.
// Highlights PostGIS-confirmed POIs on the map.
// ============================================================

import { ref, shallowRef } from 'vue'
import { Feature } from 'ol'
import Draw, { createBox, type Options as DrawOptions } from 'ol/interaction/Draw'
import VectorLayer from 'ol/layer/Vector'
import VectorSource from 'ol/source/Vector'
import { Style, Stroke, Fill, Circle as CircleStyle } from 'ol/style'
import OlPoint from 'ol/geom/Point'
import GeoJSON from 'ol/format/GeoJSON'
import { useMapStore } from '@/stores/mapStore'
import { useUiStore } from '@/stores/uiStore'
import { spatialApi } from '@/api/modules/spatial'
import { sharedMap } from './useMap'
import type { Poi, ServerSpatialResult, ClientSpatialResult, SpatialComparison, CategoryStat } from '@/api/types'
import { validatePolygonMaxVertices, validateMaxArea, type ValidationResult } from '@/utils/geo/validation'

// ---- Turf imports ----
import {
  booleanPointInPolygon,
  circle as turfCircle,
  point as turfPoint,
} from '@turf/turf'
import type { Feature as GeoJsonFeature, Polygon as GeoJsonPolygon, Point as GeoJsonPoint } from 'geojson'

// ---- Constants ----
const MAX_VERTICES = 100
const MAX_AREA_KM2 = 50_000

const DRAW_STYLE = new Style({
  fill: new Fill({ color: 'rgba(74, 144, 217, 0.15)' }),
  stroke: new Stroke({ color: '#4A90D9', width: 2.5, lineDash: [8, 4] }),
  image: new CircleStyle({
    radius: 5,
    fill: new Fill({ color: '#4A90D9' }),
    stroke: new Stroke({ color: '#ffffff', width: 2 }),
  }),
})

const CONFIRMED_POI_STYLE = new Style({
  image: new CircleStyle({
    radius: 9,
    fill: new Fill({ color: 'rgba(230, 126, 34, 0.85)' }),
    stroke: new Stroke({ color: '#ffffff', width: 2 }),
  }),
  zIndex: 999,
})

const geoJsonFormat = new GeoJSON()

// ============================================================
// useDrawAnalysis composable
// ============================================================
export function useDrawAnalysis(
  getCurrentPois: () => { lon: number; lat: number; categoryId: number; categoryName: string; id: number }[],
) {
  const mapStore = useMapStore()
  const uiStore = useUiStore()

  // ---- Sources & layers ----
  const drawSource = shallowRef<VectorSource>(new VectorSource())
  const drawLayer = shallowRef<VectorLayer<VectorSource>>(
    new VectorLayer({
      source: drawSource.value,
      style: DRAW_STYLE,
      properties: { name: 'draw-layer' },
    }),
  )

  const confirmedSource = shallowRef<VectorSource>(new VectorSource())
  const confirmedLayer = shallowRef<VectorLayer<VectorSource>>(
    new VectorLayer({
      source: confirmedSource.value,
      style: CONFIRMED_POI_STYLE,
      properties: { name: 'confirmed-poi-layer' },
      zIndex: 10,
    }),
  )

  // ---- Reactive state ----
  const activeTool = ref<'circle' | 'rectangle' | 'polygon' | null>(null)
  const turfResult = ref<ClientSpatialResult | null>(null)
  const postgisResult = ref<ServerSpatialResult | null>(null)
  const comparison = ref<SpatialComparison | null>(null)
  const isAnalyzing = ref(false)
  const analysisError = ref<string | null>(null)

  let drawInteraction: Draw | null = null
  let turfTimeMs = 0

  // ============================================================
  // Start drawing
  // ============================================================
  function startDraw(type: 'circle' | 'rectangle' | 'polygon'): void {
    const map = sharedMap.value
    if (!map) return

    stopDraw()

    let drawType: 'Circle' | 'Polygon'
    let geometryFunction: DrawOptions['geometryFunction']

    switch (type) {
      case 'circle':
        drawType = 'Circle'
        break
      case 'rectangle':
        // OpenLayers boxes use the Circle draw mode: press, drag, release.
        // A LineString requires a double-click to finish, which made the
        // second rectangle corner appear unresponsive on a normal click.
        drawType = 'Circle'
        geometryFunction = createBox()
        break
      case 'polygon':
        drawType = 'Polygon'
        break
      default:
        return
    }

    const draw = new Draw({
      source: drawSource.value,
      type: drawType,
      style: DRAW_STYLE,
      geometryFunction,
      stopClick: true,
    })

    draw.on('drawend', (event) => {
      onDrawEnd(event.feature, type)
    })

    map.addInteraction(draw)
    drawInteraction = draw
    activeTool.value = type

    if (!map.getLayers().getArray().includes(drawLayer.value)) {
      map.addLayer(drawLayer.value)
    }
    if (!map.getLayers().getArray().includes(confirmedLayer.value)) {
      map.addLayer(confirmedLayer.value)
    }
  }

  // ============================================================
  // On draw end: turf analysis then PostGIS
  // ============================================================
  async function onDrawEnd(feature: Feature, drawType: string): Promise<void> {
    const geometry = feature.getGeometry()
    if (!geometry) return

    const geojson = geoJsonFormat.writeGeometryObject(geometry, {
      dataProjection: 'EPSG:4326',
      featureProjection: 'EPSG:3857',
    }) as GeoJSON.Geometry

    const validationErr = validateDrawGeometry(geojson)
    if (validationErr) {
      analysisError.value = validationErr.message ?? '无效的几何图形'
      drawSource.value.removeFeature(feature)
      return
    }

    analysisError.value = null

    // ---- Turf.js immediate analysis ----
    const startTime = performance.now()
    const turfCount = runTurfAnalysis(geojson)
    turfTimeMs = performance.now() - startTime

    turfResult.value = {
      poiCount: turfCount.total,
      categoryBreakdown: turfCount.breakdown,
      geometry: geojson,
    }

    // ---- PostGIS confirmation ----
    isAnalyzing.value = true

    try {
      let result: ServerSpatialResult

      if (drawType === 'circle') {
        const circleGeom = geojson as GeoJSON.Polygon
        const center = computeCircleCenter(circleGeom)
        const radiusM = computeApproxRadius(circleGeom)
        result = await spatialApi.circle({
          centerLon: center[0],
          centerLat: center[1],
          radiusMeters: radiusM,
        })
      } else {
        result = await spatialApi.polygon({
          geoJson: JSON.stringify(geojson),
        })
      }

      postgisResult.value = result

      comparison.value = {
        clientCount: turfCount.total,
        serverCount: result.totalCount,
        clientTimeMs: turfTimeMs,
        serverTimeMs: result.timeMs,
        countDiff: result.totalCount - turfCount.total,
        commonPoiCount: Math.min(turfCount.total, result.totalCount),
        diffExplanation: turfCount.total > result.totalCount
          ? '前端已加载 POI 可能重复计算'
          : '前端仅分析已加载缓存 POI，PostGIS 查询全表',
      }

      // Highlight PostGIS-confirmed POIs
      highlightConfirmedPois(result.features)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '未知错误'
      analysisError.value = `PostGIS 分析失败: ${msg}`
      console.error('[useDrawAnalysis] PostGIS analysis failed:', err)
    } finally {
      isAnalyzing.value = false
    }
  }

  // ============================================================
  // Turf.js analysis
  // ============================================================
  function runTurfAnalysis(drawGeom: GeoJSON.Geometry): {
    total: number
    breakdown: { categoryName: string; count: number }[]
  } {
    const pois = getCurrentPois()
    const breakdownMap = new Map<string, number>()
    let hits = 0

    // Only Polygon-based analysis supported for draw tools
    if (drawGeom.type !== 'Polygon' && drawGeom.type !== 'MultiPolygon') {
      return { total: 0, breakdown: [] }
    }

    const turfPoly: GeoJsonFeature<GeoJsonPolygon> = {
      type: 'Feature',
      geometry: drawGeom as GeoJsonPolygon,
      properties: {},
    }

    for (const poi of pois) {
      const pt: GeoJsonFeature<GeoJsonPoint> = {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [poi.lon, poi.lat] },
        properties: {},
      }
      try {
        const inside = booleanPointInPolygon(pt, turfPoly)
        if (inside) {
          hits++
          const cat = poi.categoryName || '其他'
          breakdownMap.set(cat, (breakdownMap.get(cat) || 0) + 1)
        }
      } catch {
        // skip
      }
    }

    const breakdown = Array.from(breakdownMap.entries()).map(
      ([categoryName, count]) => ({ categoryName, count }),
    )

    return { total: hits, breakdown }
  }

  // ============================================================
  // Highlight PostGIS-confirmed POIs
  // ============================================================
  function highlightConfirmedPois(features: Record<string, unknown>[]): void {
    confirmedSource.value.clear()

    for (const feat of features) {
      const geo = feat as Record<string, unknown>
      const geometry = geo.geometry as Record<string, unknown> | undefined
      const coords = geometry?.coordinates as number[] | undefined
      if (coords && coords.length >= 2) {
        const feature = new Feature({
          geometry: new OlPoint([coords[0], coords[1]]),
        })
        feature.set('_poiId', geo.id)
        feature.set('_poiName', geo.name)
        confirmedSource.value.addFeature(feature)
      }
    }
  }

  // ============================================================
  // Validation
  // ============================================================
  function validateDrawGeometry(geom: GeoJSON.Geometry): ValidationResult | null {
    if (geom.type === 'Polygon') {
      const poly = geom as GeoJSON.Polygon

      const vertexResult = validatePolygonMaxVertices(poly, MAX_VERTICES)
      if (!vertexResult.valid) return vertexResult

      const areaResult = validateMaxArea(poly, MAX_AREA_KM2)
      if (!areaResult.valid) return areaResult
    }
    return null
  }

  // ============================================================
  // Helpers
  // ============================================================
  function computeCircleCenter(circleGeom: GeoJSON.Polygon): [number, number] {
    const ring = circleGeom.coordinates[0]
    if (!ring || ring.length < 3) return [114.3054, 30.5931]
    let sumLon = 0
    let sumLat = 0
    let n = 0
    for (const [lon, lat] of ring) {
      sumLon += lon
      sumLat += lat
      n++
    }
    return [sumLon / n, sumLat / n]
  }

  function computeApproxRadius(circleGeom: GeoJSON.Polygon): number {
    const ring = circleGeom.coordinates[0]
    if (!ring || ring.length < 2) return 1000
    const center = computeCircleCenter(circleGeom)
    const [cx, cy] = center
    const [px, py] = ring[0]
    const dLon = (px - cx) * 111320 * Math.cos((cy * Math.PI) / 180)
    const dLat = (py - cy) * 111320
    return Math.round(Math.sqrt(dLon * dLon + dLat * dLat))
  }

  // ============================================================
  // Stop & clear
  // ============================================================
  function stopDraw(): void {
    const map = sharedMap.value
    if (map && drawInteraction) {
      map.removeInteraction(drawInteraction)
      drawInteraction = null
    }
    activeTool.value = null
  }

  function clearDrawings(): void {
    drawSource.value.clear()
    confirmedSource.value.clear()
    turfResult.value = null
    postgisResult.value = null
    comparison.value = null
    analysisError.value = null
  }

  return {
    drawLayer,
    drawSource,
    confirmedLayer,
    confirmedSource,
    activeTool,
    turfResult,
    postgisResult,
    comparison,
    isAnalyzing,
    analysisError,
    startDraw,
    stopDraw,
    clearDrawings,
  }
}
