// ============================================================
// TypeScript interfaces matching backend DTOs
// ============================================================

/** A Wuhan administrative district */
export interface District {
  id: number
  name: string
  code: string
  areaKm2: number
  population: number
  centerLon: number
  centerLat: number
  geometry?: GeoJSON.Geometry
  // Boundary metadata (from OSM, not computed)
  referenceAreaKm2?: number
  dataSource?: string
  boundaryScope?: string
  sourceDate?: string
  osmRelationId?: number
}

/** POI category (maps to CategoryStatVO from backend) */
export interface PoiCategory {
  id: number
  name: string
  icon: string
  color: string
  poiCount?: number
}

/** Category statistics from /api/statistics/categories (CategoryStatVO) */
export interface CategoryStat {
  categoryId: number
  categoryName: string
  categoryColor: string
  count: number
}

/** Point of Interest (PoiDTO from backend) */
export interface Poi {
  id: number
  name: string
  categoryId: number
  categoryName?: string
  categoryColor?: string
  address: string
  lon: number
  lat: number
  districtId?: number
  districtName?: string
  source?: string
  tags?: Record<string, unknown> | null
  phone?: string
  rating?: number
  geometry?: GeoJSON.Geometry
}

/** POI query parameters */
export interface PoiQueryParams {
  keyword?: string
  categoryId?: number
  districtId?: number
  bbox?: string
  categories?: string
  page?: number
  size?: number
  sortBy?: 'name' | 'distance' | 'rating'
  sortDir?: 'asc' | 'desc'
  lon?: number
  lat?: number
}

/** Buffer analysis request (BufferRequestDTO) */
export interface BufferRequest {
  centerLon: number
  centerLat: number
  radiusMeters: number
  categoryIds?: number[]
}

/** Arbitrary polygon analysis request (PolygonRequestDTO) */
export interface PolygonRequest {
  geoJson: string
  categoryIds?: number[]
}

/** Circle analysis request (CircleRequestDTO) */
export interface CircleRequest {
  centerLon: number
  centerLat: number
  radiusMeters: number
  categoryIds?: number[]
}

/** Backend spatial analysis result (SpatialResultDTO) */
export interface ServerSpatialResult {
  totalCount: number
  categoryStats: Record<string, number>
  features: Record<string, unknown>[]
  timeMs: number
  analysisType: 'buffer' | 'within_polygon' | 'within_circle'
  analysisGeomGeoJson: string
}

/** Client-side Turf.js analysis result */
export interface ClientSpatialResult {
  poiCount: number
  categoryBreakdown: { categoryName: string; count: number }[]
  geometry?: GeoJSON.Geometry | null
}

/** Comparison between client Turf.js and server PostGIS results */
export interface SpatialComparison {
  clientCount: number
  serverCount: number
  clientTimeMs: number
  serverTimeMs: number
  countDiff: number
  commonPoiCount: number
  diffExplanation: string
}

/** Unified analysis timing info */
export interface AnalysisTiming {
  turfMs: number
  postgisMs: number
}

/** District-level statistics (DistrictStatVO from backend) */
export interface DistrictStat {
  districtId: number
  districtName: string
  adcode?: number
  count: number
}

/** Density / heatmap statistics (DensityVO from backend) */
export interface DensityStat {
  districtId: number
  districtName: string
  categoryId: number
  categoryName: string
  count: number
}

/** Geocoding result from backend */
export interface GeocodeResult {
  query: string
  results: {
    name: string
    address: string
    lon: number
    lat: number
    confidence: number
  }[]
  totalResults: number
}

/** Export request parameters */
export interface ExportRequest {
  format: 'geojson' | 'csv' | 'shp'
  geometry?: GeoJSON.Geometry
  categoryIds?: number[]
  districtIds?: number[]
  keyword?: string
}

/** Paginated response wrapper (PageResult from backend) */
export interface Paginated<T> {
  records: T[]
  total: number
  pages: number
  current: number
  size: number
}

/** Unified API response wrapper (Result from backend) */
export interface ApiResult<T> {
  code: number
  message: string
  data: T
  timestamp: number
}

/** BBox [minLon, minLat, maxLon, maxLat] */
export type BBox = [number, number, number, number]

/** Coordinate tuple */
export type LngLat = [number, number]
