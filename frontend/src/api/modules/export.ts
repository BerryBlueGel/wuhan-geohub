import http from '../index'
import type { BBox } from '../types'

/**
 * Export API endpoints.
 * Responses are Blob data for file download.
 */
export const exportApi = {
  /** Export POIs as CSV (GET, accepts bbox+categories params). */
  async exportCSV(bbox?: BBox, categoryIds?: number[]): Promise<Blob> {
    const params: Record<string, string> = {}
    if (bbox && bbox.length === 4) {
      params.bbox = `${bbox[0]},${bbox[1]},${bbox[2]},${bbox[3]}`
    }
    if (categoryIds && categoryIds.length > 0) {
      params.categories = categoryIds.join(',')
    }
    return http.get('/export/pois.csv', {
      params,
      responseType: 'blob',
    }) as unknown as Promise<Blob>
  },

  /** Export POIs as GeoJSON (POST, accepts bbox+geometry+categoryIds body). */
  async exportGeoJSON(bbox?: BBox, geometry?: string, categoryIds?: number[]): Promise<Blob> {
    return http.post('/export/pois.geojson', {
      bbox: bbox && bbox.length === 4 ? bbox : null,
      geometry: geometry || null,
      categoryIds: categoryIds && categoryIds.length > 0 ? categoryIds : null,
    }, {
      responseType: 'blob',
    }) as unknown as Promise<Blob>
  },
}
