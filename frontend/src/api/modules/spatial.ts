import http from '../index'
import type { BufferRequest, PolygonRequest, CircleRequest, ServerSpatialResult } from '../types'

/**
 * Spatial-analysis API endpoints.
 */
export const spatialApi = {
  /** Buffer analysis: find POIs within a buffer around a center point. */
  buffer(params: BufferRequest): Promise<ServerSpatialResult> {
    return http.post('/spatial/buffer', params) as unknown as Promise<ServerSpatialResult>
  },

  /** Within-polygon analysis: find POIs within an arbitrary polygon. */
  polygon(params: PolygonRequest): Promise<ServerSpatialResult> {
    return http.post('/spatial/within-polygon', params) as unknown as Promise<ServerSpatialResult>
  },

  /** Within-circle analysis: POIs within a circle defined by center + radius. */
  circle(params: CircleRequest): Promise<ServerSpatialResult> {
    return http.post('/spatial/within-circle', params) as unknown as Promise<ServerSpatialResult>
  },
}
