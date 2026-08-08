import http from '../index'
import type { District, Paginated } from '../types'

/**
 * District-related API endpoints.
 */
export const districtApi = {
  /** List all districts (no pagination — there are only ~13). */
  list(): Promise<District[]> {
    return http.get('/districts') as unknown as Promise<District[]>
  },

  /** Get a single district by ID. */
  getById(id: number): Promise<District> {
    return http.get(`/districts/${id}`) as unknown as Promise<District>
  },

  /** Get a district by its administrative code. */
  getByCode(code: string): Promise<District> {
    return http.get(`/districts/code/${code}`) as unknown as Promise<District>
  },

  /** Paginated district list. */
  listPaginated(page: number, size: number): Promise<Paginated<District>> {
    return http.get('/districts/paginated', { params: { page, size } }) as unknown as Promise<Paginated<District>>
  },
}
