// ============================================================
// useMap.ts — OpenLayers Map instance management
//
// Core composable for the Wuhan GeoHub frontend.
// Creates and manages a single OpenLayers Map with three
// basemap sources, opacity control, viewport tracking,
// and bbox-based event dispatch for POI loading.
//
// View projection: EPSG:3857    Data projection: EPSG:4326
// ============================================================

import { ref, shallowRef, computed, onUnmounted } from 'vue'
import { Map, View } from 'ol'
import TileLayer from 'ol/layer/Tile'
import OSM from 'ol/source/OSM'
import XYZ from 'ol/source/XYZ'
import GeoJSON from 'ol/format/GeoJSON'
import type Geometry from 'ol/geom/Geometry'
import { fromLonLat, toLonLat } from 'ol/proj'
import { useMapStore, type Basemap } from '@/stores/mapStore'
import { useUiStore } from '@/stores/uiStore'
import type { BBox } from '@/api/types'

// ---- Constants ----
const WUHAN_CENTER: [number, number] = [114.3054, 30.5931]
const DEFAULT_ZOOM = 12
const MIN_ZOOM = 8
const MAX_ZOOM = 20

const TIANDITU_VEC_URL =
  'https://t{0-7}.tianditu.gov.cn/vec_w/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=vec&STYLE=default&TILEMATRIXSET=w&FORMAT=tiles&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&tk={k}'
const TIANDITU_IMG_URL =
  'https://t{0-7}.tianditu.gov.cn/img_w/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=img&STYLE=default&TILEMATRIXSET=w&FORMAT=tiles&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&tk={k}'
const TIANDITU_CVA_URL =
  'https://t{0-7}.tianditu.gov.cn/cva_w/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=cva&STYLE=default&TILEMATRIXSET=w&FORMAT=tiles&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&tk={k}'

// ---- Types ----
export interface BasemapLayerInfo {
  id: Basemap
  label: string
  layer: TileLayer<OSM | XYZ>
}

// ---- Shared geo-format (reused by all composables) ----
const geoJsonFormat = new GeoJSON()

// ============================================================
// Module-level shared singletons
// ============================================================
export const sharedMap = shallowRef<Map | null>(null)
export const sharedMapReady = ref(false)
export const sharedCurrentBbox = ref<BBox | null>(null)

export function setSharedMap(m: Map | null): void {
  sharedMap.value = m
  sharedMapReady.value = m !== null
}

// ============================================================
// useMap composable
// ============================================================
export function useMap() {
  const mapStore = useMapStore()
  const uiStore = useUiStore()

  // ---- Reactive state ----
  const map = shallowRef<Map | null>(null)
  const mapReady = ref(false)
  const viewCenter = ref<[number, number]>([...WUHAN_CENTER])
  const viewZoom = ref(DEFAULT_ZOOM)
  const currentBbox = ref<BBox | null>(null)
  const basemapInfos = shallowRef<BasemapLayerInfo[]>([])
  const tiandituKey = ref<string>(
    (import.meta.env.VITE_TIANDITU_KEY as string) || '',
  )

  // ---- Computed ----
  const currentBasemap = computed<Basemap>(() => mapStore.basemap)
  const isReady = computed(() => mapReady.value)

  // ============================================================
  // Basemap factories
  // ============================================================

  function createOSMLayer(): TileLayer<OSM> {
    return new TileLayer({
      source: new OSM(),
      visible: true,
      properties: { id: 'osm' },
    })
  }

  function createTiandituVecLayer(): TileLayer<XYZ> {
    return new TileLayer({
      source: new XYZ({
        url: TIANDITU_VEC_URL.replace('{k}', tiandituKey.value),
        crossOrigin: 'anonymous',
        transition: 200,
      }),
      visible: false,
      properties: { id: 'tianditu-vec' },
    })
  }

  function createTiandituImgLayer(): TileLayer<XYZ> {
    return new TileLayer({
      source: new XYZ({
        url: TIANDITU_IMG_URL.replace('{k}', tiandituKey.value),
        crossOrigin: 'anonymous',
        transition: 200,
      }),
      visible: false,
      properties: { id: 'tianditu-img' },
    })
  }

  function createTiandituCvaLayer(): TileLayer<XYZ> {
    return new TileLayer({
      source: new XYZ({
        url: TIANDITU_CVA_URL.replace('{k}', tiandituKey.value),
        crossOrigin: 'anonymous',
        transition: 200,
      }),
      visible: false,
      opacity: 1,
      properties: { id: 'tianditu-cva' },
    })
  }

  // ============================================================
  // Map initialisation
  // ============================================================

  function initMap(target: string | HTMLElement): Map {
    if (map.value) {
      return map.value
    }

    const osmLayer = createOSMLayer()
    const tdVecLayer = createTiandituVecLayer()
    const tdImgLayer = createTiandituImgLayer()
    const tdCvaLayer = createTiandituCvaLayer()

    basemapInfos.value = [
      { id: 'osm', label: 'OpenStreetMap', layer: osmLayer },
      { id: 'tianditu-vec', label: '天地图矢量', layer: tdVecLayer },
      { id: 'tianditu-img', label: '天地图影像', layer: tdImgLayer },
    ]

    const olMap = new Map({
      target,
      layers: [osmLayer, tdVecLayer, tdImgLayer, tdCvaLayer],
      view: new View({
        center: fromLonLat(WUHAN_CENTER),
        zoom: DEFAULT_ZOOM,
        minZoom: MIN_ZOOM,
        maxZoom: MAX_ZOOM,
      }),
      controls: [], // we manage controls via Vue components
      pixelRatio: window.devicePixelRatio || 1,
    })

    // ---- moveend handler: update reactive viewport and compute bbox ----
    olMap.on('moveend', () => {
      try {
        const view = olMap.getView()
        const c = view.getCenter()
        if (c) {
          const [lon, lat] = toLonLat(c)
          viewCenter.value = [lon, lat]
          mapStore.setView([lon, lat], view.getZoom()!)
        }
        viewZoom.value = view.getZoom()!

        const size = olMap.getSize()
        if (size) {
          const ext = view.calculateExtent(size)
          const [minLon, minLat] = toLonLat([ext[0], ext[1]])
          const [maxLon, maxLat] = toLonLat([ext[2], ext[3]])
          const bbox: BBox = [
            Number(minLon.toFixed(6)),
            Number(minLat.toFixed(6)),
            Number(maxLon.toFixed(6)),
            Number(maxLat.toFixed(6)),
          ]
          currentBbox.value = bbox
          sharedCurrentBbox.value = bbox
        }
      } catch {
        // pan during init may fire before the view is fully ready
      }
    })

    map.value = olMap
    mapReady.value = true
    setSharedMap(olMap)

    return olMap
  }

  // ============================================================
  // Basemap switching with opacity control
  // ============================================================

  function switchBasemap(basemapId: Basemap): void {
    if (!map.value) return

    const isTianditu =
      basemapId === 'tianditu-vec' || basemapId === 'tianditu-img'

    for (const info of basemapInfos.value) {
      info.layer.setVisible(info.id === basemapId)
    }

    // Tianditu annotation overlay (Chinese labels)
    for (const lyr of map.value.getAllLayers()) {
      if (lyr.getProperties().id === 'tianditu-cva') {
        (lyr as TileLayer<XYZ>).setVisible(isTianditu)
        break
      }
    }

    mapStore.setBasemap(basemapId)
  }

  function setBasemapOpacity(opacity: number): void {
    const clamped = Math.max(0, Math.min(1, opacity))
    for (const info of basemapInfos.value) {
      if (info.id === mapStore.basemap) {
        info.layer.setOpacity(clamped)
      }
    }
  }

  function getActiveBasemapLayer(): TileLayer<OSM | XYZ> | undefined {
    return basemapInfos.value.find((bi) => bi.id === mapStore.basemap)?.layer
  }

  // ============================================================
  // Viewport control
  // ============================================================

  function flyTo(
    lon: number,
    lat: number,
    zoom: number = 15,
    duration: number = 800,
  ): void {
    if (!map.value) return
    map.value.getView().animate({
      center: fromLonLat([lon, lat]),
      zoom,
      duration,
    })
  }

  function fitToGeometry(
    geometry: GeoJSON.Geometry,
    padding: number = 50,
  ): void {
    if (!map.value) return
    try {
      const olGeom = geoJsonFormat.readGeometry(geometry, {
        dataProjection: 'EPSG:4326',
        featureProjection: 'EPSG:3857',
      })
      if (olGeom) {
        map.value.getView().fit(olGeom as any, {
          padding: [padding, padding, padding, padding],
          duration: 600,
          maxZoom: 17,
        })
      }
    } catch (err) {
      console.error('[useMap] fitToGeometry failed:', err)
    }
  }

  function setZoom(zoom: number): void {
    if (!map.value) return
    map.value
      .getView()
      .setZoom(Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom)))
  }

  function setCenter(lon: number, lat: number): void {
    if (!map.value) return
    map.value.getView().setCenter(fromLonLat([lon, lat]))
  }

  function getResolution(): number | undefined {
    return map.value?.getView().getResolution()
  }

  /**
   * Read a GeoJSON geometry from EPSG:4326 data projection into an OL geometry
   * in EPSG:3857 view projection.  Useful for other composables.
   */
  function readGeoJSONGeometry(geom: GeoJSON.Geometry): Geometry | undefined {
    try {
      return geoJsonFormat.readGeometry(geom, {
        dataProjection: 'EPSG:4326',
        featureProjection: 'EPSG:3857',
      })
    } catch {
      return undefined
    }
  }

  // ============================================================
  // Cleanup
  // ============================================================

  function destroyMap(): void {
    if (map.value) {
      map.value.setTarget(undefined)
      map.value.dispose()
      map.value = null
    }
    mapReady.value = false
    currentBbox.value = null
    sharedCurrentBbox.value = null
    setSharedMap(null)
  }

  onUnmounted(() => {
    destroyMap()
  })

  // ============================================================
  // Exported API
  // ============================================================

  return {
    // reactive state
    map,
    mapReady,
    viewCenter,
    viewZoom,
    currentBbox,
    basemapInfos,
    tiandituKey,
    // computed
    currentBasemap,
    isReady,
    // actions
    initMap,
    switchBasemap,
    setBasemapOpacity,
    getActiveBasemapLayer,
    flyTo,
    fitToGeometry,
    setZoom,
    setCenter,
    getResolution,
    readGeoJSONGeometry,
    destroyMap,
  }
}
