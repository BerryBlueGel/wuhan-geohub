import http from '../index'

/**
 * Geocoding API endpoints.
 */
export const geocodeApi = {
  /** Forward geocode: address string to coordinates. */
  forward(keyword: string): Promise<{
    results: { name: string; address: string; lon: number; lat: number }[]
  }> {
    return http.get('/geocode/search', { params: { keyword } }) as unknown as Promise<{
      results: { name: string; address: string; lon: number; lat: number }[]
    }>
  },

  /** Reverse geocode: coordinates to address. */
  reverse(lon: number, lat: number): Promise<{
    results: { name: string; address: string; lon: number; lat: number }[]
  }> {
    return http.get('/geocode/reverse', { params: { lon, lat } }) as unknown as Promise<{
      results: { name: string; address: string; lon: number; lat: number }[]
    }>
  },
}
