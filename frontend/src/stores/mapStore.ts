import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Poi, PoiCategory } from '@/api/types'
import { WUHAN_13_DISTRICT_CODES } from '@/utils/colors'

export type Basemap = 'osm' | 'tianditu-vec' | 'tianditu-img'

/**
 * Central map state store.
 * Holds viewport, layer filtering, selection, and draw state.
 */
export const useMapStore = defineStore('map', () => {
  // ---- Viewport ----
  const center = ref<[number, number]>([114.3054, 30.5931]) // Wuhan center
  const zoom = ref(12)
  const rotation = ref(0)

  // ---- Basemap ----
  const basemap = ref<Basemap>('osm')

  // ---- Categories & filtering ----
  const categories = ref<PoiCategory[]>([])
  const selectedCategoryIds = ref<Set<number>>(new Set())

  // ---- District filtering ----
  /** Currently selected district adcodes (default: all 13) */
  const selectedDistrictCodes = ref<string[]>([...WUHAN_13_DISTRICT_CODES])
  /** When true, district filter also affects POI loading, legend, and ECharts */
  const syncDistrictFilterToPoi = ref(false)

  // ---- Selected POI ----
  const selectedPoi = ref<Poi | null>(null)

  // ---- Drawn features (user-created geometries on the map) ----
  const drawnFeatures = ref<GeoJSON.Feature[]>([])

  // ---- Analysis state ----
  const analysisLoading = ref(false)

  // ---- Search ----
  const searchQuery = ref('')

  // ---- Computed ----
  const hasSelection = computed(() => selectedPoi.value !== null)
  const isCategoryFiltered = computed(() => selectedCategoryIds.value.size > 0)
  const isDistrictFiltered = computed(
    () => selectedDistrictCodes.value.length < WUHAN_13_DISTRICT_CODES.length,
  )

  // ---- Actions ----
  function setView(center_: [number, number], zoom_: number) {
    center.value = center_
    zoom.value = zoom_
  }

  function setBasemap(bm: Basemap) {
    basemap.value = bm
  }

  function setCategories(cats: PoiCategory[]) {
    categories.value = cats
  }

  function toggleCategory(categoryId: number) {
    const next = new Set(selectedCategoryIds.value)
    if (next.has(categoryId)) {
      next.delete(categoryId)
    } else {
      next.add(categoryId)
    }
    selectedCategoryIds.value = next
  }

  function setSelectedCategories(categoryIds: number[]) {
    selectedCategoryIds.value = new Set(categoryIds)
  }

  function clearCategoryFilter() {
    selectedCategoryIds.value = new Set()
  }

  // ---- District filter actions ----
  function setSelectedDistricts(codes: string[]) {
    selectedDistrictCodes.value = [...codes]
  }

  function selectAllDistricts() {
    selectedDistrictCodes.value = [...WUHAN_13_DISTRICT_CODES]
  }

  function clearDistrictFilter() {
    selectedDistrictCodes.value = []
  }

  function selectCenterDistricts() {
    selectedDistrictCodes.value = [
      '420102', '420103', '420104', '420105', '420106', '420107', '420111',
    ]
  }

  function selectSuburbanDistricts() {
    selectedDistrictCodes.value = [
      '420112', '420113', '420114', '420115', '420116', '420117',
    ]
  }

  function toggleDistrict(code: string) {
    const idx = selectedDistrictCodes.value.indexOf(code)
    if (idx === -1) {
      selectedDistrictCodes.value = [...selectedDistrictCodes.value, code]
    } else {
      selectedDistrictCodes.value = selectedDistrictCodes.value.filter(c => c !== code)
    }
  }

  function setSyncDistrictFilterToPoi(sync: boolean) {
    syncDistrictFilterToPoi.value = sync
  }

  function selectPoi(poi: Poi | null) {
    selectedPoi.value = poi
  }

  function addDrawnFeature(feature: GeoJSON.Feature) {
    drawnFeatures.value.push(feature)
  }

  function removeDrawnFeature(index: number) {
    drawnFeatures.value.splice(index, 1)
  }

  function clearDrawnFeatures() {
    drawnFeatures.value = []
  }

  function setAnalysisLoading(loading: boolean) {
    analysisLoading.value = loading
  }

  function setSearchQuery(query: string) {
    searchQuery.value = query
  }

  function reset() {
    center.value = [114.3054, 30.5931]
    zoom.value = 12
    rotation.value = 0
    basemap.value = 'osm'
    selectedCategoryIds.value = new Set()
    selectedDistrictCodes.value = [...WUHAN_13_DISTRICT_CODES]
    syncDistrictFilterToPoi.value = false
    selectedPoi.value = null
    drawnFeatures.value = []
    analysisLoading.value = false
    searchQuery.value = ''
  }

  return {
    // state
    center,
    zoom,
    rotation,
    basemap,
    categories,
    selectedCategoryIds,
    selectedDistrictCodes,
    syncDistrictFilterToPoi,
    selectedPoi,
    drawnFeatures,
    analysisLoading,
    searchQuery,
    // computed
    hasSelection,
    isCategoryFiltered,
    isDistrictFiltered,
    // actions
    setView,
    setBasemap,
    setCategories,
    toggleCategory,
    setSelectedCategories,
    clearCategoryFilter,
    setSelectedDistricts,
    selectAllDistricts,
    clearDistrictFilter,
    selectCenterDistricts,
    selectSuburbanDistricts,
    toggleDistrict,
    setSyncDistrictFilterToPoi,
    selectPoi,
    addDrawnFeature,
    removeDrawnFeature,
    clearDrawnFeatures,
    setAnalysisLoading,
    setSearchQuery,
    reset,
  }
})
