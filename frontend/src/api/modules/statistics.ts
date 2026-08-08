import http from '../index'
import type { CategoryStat, DistrictStat, DensityStat } from '../types'

/**
 * Statistics API endpoints.
 */
export const statisticsApi = {
  /** Get POI count per category (global). */
  categoryStats(): Promise<CategoryStat[]> {
    return http.get('/statistics/categories') as unknown as Promise<CategoryStat[]>
  },

  /** Get POI statistics by district. */
  districtStats(): Promise<DistrictStat[]> {
    return http.get('/statistics/districts') as unknown as Promise<DistrictStat[]>
  },

  /** Density / heatmap data (cross-tabulated category x district). */
  densityStats(): Promise<DensityStat[]> {
    return http.get('/statistics/density') as unknown as Promise<DensityStat[]>
  },
}
