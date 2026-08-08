// ============================================================
// useSearch.ts — Geocoding search composable
//
// Search input with debounce (300ms), calling /api/geocode/search
// (backed by Tianditu).  Results shown in a dropdown.
// On select: animate map to location, add a marker, and display
// an info overlay (reverse geocode on map click as secondary).
// ============================================================

import { ref, shallowRef, type Ref } from 'vue'
import { Feature } from 'ol'
import VectorLayer from 'ol/layer/Vector'
import VectorSource from 'ol/source/Vector'
import { Style, Stroke, Fill, Circle as CircleStyle, Text } from 'ol/style'
import Point from 'ol/geom/Point'
import { fromLonLat } from 'ol/proj'
import { useMapStore } from '@/stores/mapStore'
import { useUiStore } from '@/stores/uiStore'
import { geocodeApi } from '@/api/modules/geocode'
import { sharedMap } from './useMap'
import type { GeocodeResult } from '@/api/types'

// ---- Types ----
export interface SearchResultItem {
  name: string
  address: string
  lon: number
  lat: number
  confidence?: number
  type?: string
}

// ---- Constants ----
const SEARCH_DEBOUNCE_MS = 300
const SEARCH_MIN_CHARS = 2
const MAX_RECENT = 10
const RECENT_STORAGE_KEY = 'wuhan-geohub-recent-searches'

const MARKER_STYLE = new Style({
  image: new CircleStyle({
    radius: 9,
    fill: new Fill({ color: '#E74C3C' }),
    stroke: new Stroke({ color: '#ffffff', width: 3 }),
  }),
  text: new Text({
    text: '',
    font: 'bold 12px sans-serif',
    fill: new Fill({ color: '#E74C3C' }),
    stroke: new Stroke({ color: '#ffffff', width: 3 }),
    offsetY: -18,
  }),
})

// ============================================================
// useSearch composable
// ============================================================
export function useSearch() {
  const mapStore = useMapStore()
  const uiStore = useUiStore()

  // ---- Reactive state ----
  const keyword = ref('')
  const results = ref<SearchResultItem[]>([])
  const isSearching = ref(false)
  const searchError = ref<string | null>(null)
  const selectedResult = ref<SearchResultItem | null>(null)
  const recentSearches = ref<SearchResultItem[]>(loadRecent())
  const showDropdown = ref(false)

  // ---- Search marker layer ----
  const markerSource = shallowRef<VectorSource>(new VectorSource())
  const markerLayer = shallowRef<VectorLayer<VectorSource>>(
    new VectorLayer({
      source: markerSource.value,
      style: MARKER_STYLE,
      properties: { name: 'search-marker-layer' },
      zIndex: 20,
    }),
  )

  let debounceTimer: ReturnType<typeof setTimeout> | null = null

  // ============================================================
  // Debounced search
  // ============================================================
  function search(query: string): void {
    keyword.value = query

    if (debounceTimer) {
      clearTimeout(debounceTimer)
    }

    if (!query || query.length < SEARCH_MIN_CHARS) {
      results.value = []
      showDropdown.value = false
      return
    }

    debounceTimer = setTimeout(async () => {
      isSearching.value = true
      searchError.value = null

      let found = false

      try {
        // 1) Try Tianditu geocoding via backend
        let geocodeFailed = false
        try {
          const response = await geocodeApi.forward(keyword.value)
          if (response && response.results && response.results.length > 0) {
            results.value = response.results.map((r) => ({
              name: r.name,
              address: r.address,
              lon: r.lon,
              lat: r.lat,
            }))
            showDropdown.value = true
            found = true
            return
          }
        } catch {
          // Tianditu failed — that's ok, we fall back
          geocodeFailed = true
        }

        // 2) Fallback: search local POIs by keyword
        try {
          const { poiApi } = await import('@/api/modules/pois')
          const localResult = await poiApi.search(keyword.value, 1, 10)

          if (localResult && localResult.records && localResult.records.length > 0) {
            results.value = localResult.records.map(p => ({
              name: p.name,
              address: p.address || '',
              lon: p.lon,
              lat: p.lat,
            }))
            showDropdown.value = true
            found = true
            return
          }
        } catch {
          // local search failed too
        }

        // 3) Both failed — show error
        if (!found) {
          results.value = []
          showDropdown.value = false
          if (geocodeFailed) {
            searchError.value = '天地图服务不可用，本地搜索也无结果'
          }
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : '搜索服务暂不可用'
        searchError.value = msg
        results.value = []
        showDropdown.value = false
        console.error('[useSearch] search failed:', err)
      } finally {
        isSearching.value = false
      }
    }, SEARCH_DEBOUNCE_MS)
  }

  // ============================================================
  // Select a result
  // ============================================================
  function selectResult(result: SearchResultItem): void {
    const map = sharedMap.value
    if (!map) return

    selectedResult.value = result
    showDropdown.value = false

    // Animate the map
    map.getView().animate({
      center: fromLonLat([result.lon, result.lat]),
      zoom: 16,
      duration: 700,
    })

    // Place a marker
    markerSource.value.clear()
    const markerFeature = new Feature({
      geometry: new Point(fromLonLat([result.lon, result.lat])),
    })
    markerFeature.set('_name', result.name)
    markerFeature.set('_address', result.address)

    // Add a label style
    markerFeature.setStyle(
      new Style({
        image: new CircleStyle({
          radius: 9,
          fill: new Fill({ color: '#E74C3C' }),
          stroke: new Stroke({ color: '#ffffff', width: 3 }),
        }),
        text: new Text({
          text: result.name.length > 12 ? result.name.substring(0, 12) + '...' : result.name,
          font: 'bold 12px sans-serif',
          fill: new Fill({ color: '#E74C3C' }),
          stroke: new Stroke({ color: '#ffffff', width: 3 }),
          offsetY: -20,
        }),
      }),
    )

    markerSource.value.addFeature(markerFeature)

    // Ensure layer is on map
    if (!map.getLayers().getArray().includes(markerLayer.value)) {
      map.addLayer(markerLayer.value)
    }

    // Save to recent searches
    saveRecent(result)
  }

  // ============================================================
  // Reverse geocode on map click
  // ============================================================
  async function reverseGeocode(lon: number, lat: number): Promise<SearchResultItem | null> {
    try {
      const response = await geocodeApi.reverse(lon, lat)
      if (response && response.results && response.results.length > 0) {
        const r = response.results[0]
        return {
          name: r.name,
          address: r.address,
          lon: r.lon,
          lat: r.lat,
        }
      }
    } catch (err) {
      console.error('[useSearch] reverseGeocode failed:', err)
    }
    return null
  }

  // ============================================================
  // Recent searches (localStorage)
  // ============================================================
  function saveRecent(result: SearchResultItem): void {
    // Remove duplicate
    const idx = recentSearches.value.findIndex(
      (r) => r.name === result.name && Math.abs(r.lon - result.lon) < 0.0001,
    )
    if (idx >= 0) {
      recentSearches.value.splice(idx, 1)
    }

    recentSearches.value.unshift(result)

    if (recentSearches.value.length > MAX_RECENT) {
      recentSearches.value = recentSearches.value.slice(0, MAX_RECENT)
    }

    try {
      localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(recentSearches.value))
    } catch {
      // localStorage may be full or disabled
    }
  }

  function loadRecent(): SearchResultItem[] {
    try {
      const raw = localStorage.getItem(RECENT_STORAGE_KEY)
      return raw ? (JSON.parse(raw) as SearchResultItem[]) : []
    } catch {
      return []
    }
  }

  function clearRecent(): void {
    recentSearches.value = []
    try {
      localStorage.removeItem(RECENT_STORAGE_KEY)
    } catch {
      // ignore
    }
  }

  // ============================================================
  // Clear helpers
  // ============================================================
  function clearSearch(): void {
    keyword.value = ''
    results.value = []
    selectedResult.value = null
    searchError.value = null
    showDropdown.value = false
    markerSource.value.clear()
  }

  function clearMarker(): void {
    markerSource.value.clear()
    selectedResult.value = null
  }

  function closeDropdown(): void {
    showDropdown.value = false
  }

  // ============================================================
  // Exported API
  // ============================================================

  return {
    // state
    keyword,
    results,
    isSearching,
    searchError,
    selectedResult,
    recentSearches,
    showDropdown,
    markerLayer,
    markerSource,
    // actions
    search,
    selectResult,
    reverseGeocode,
    clearSearch,
    clearMarker,
    closeDropdown,
    clearRecent,
  }
}
