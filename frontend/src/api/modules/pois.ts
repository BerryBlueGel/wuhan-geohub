import http from '../index'
import type { Poi, PoiCategory, PoiQueryParams, Paginated } from '../types'

/**
 * POI-related API endpoints.
 */
export const poiApi = {
  /** Query POIs with filters. */
  query(params: PoiQueryParams): Promise<Paginated<Poi>> {
    return http.get('/pois', { params }) as unknown as Promise<Paginated<Poi>>
  },

  /** Get a single POI by ID. */
  getById(id: number): Promise<Poi> {
    return http.get(`/pois/${id}`) as unknown as Promise<Poi>
  },

  /** List all POI categories. */
  listCategories(): Promise<PoiCategory[]> {
    return http.get('/statistics/categories') as unknown as Promise<PoiCategory[]>
  },

  /** Get POIs near a point (radius in meters). */
  nearby(lon: number, lat: number, radiusMeters: number, limit?: number): Promise<Poi[]> {
    return http.get('/pois/nearby', {
      params: { lon, lat, radiusMeters, limit },
    }) as unknown as Promise<Poi[]>
  },

  /** Search POIs by keyword via standard query endpoint. */
  search(keyword: string, page?: number, size?: number): Promise<Paginated<Poi>> {
    return http.get('/pois', {
      params: { keyword, page, size },
    }) as unknown as Promise<Paginated<Poi>>
  },

  /** Get all POIs within a bounding box. */
  bbox(minLon: number, minLat: number, maxLon: number, maxLat: number): Promise<Poi[]> {
    return http.get('/pois', {
      params: {
        bbox: `${minLon},${minLat},${maxLon},${maxLat}`,
        page: 1,
        size: 200,
      },
    }).then((result: unknown) => (result as Paginated<Poi>).records ?? [])
  },
}
