import type { BBox, LngLat } from '@/api/types'

// ============================================================
// Geometry-formatting utilities for Wuhan GeoHub
// ============================================================

/**
 * Wrap a GeoJSON Geometry into a Feature.
 * If no properties are supplied, an empty object is used.
 */
export function geoJSONToFeature<G extends GeoJSON.Geometry>(
  geometry: G,
  properties: Record<string, unknown> = {},
): GeoJSON.Feature<G> {
  return {
    type: 'Feature',
    geometry,
    properties,
  }
}

/**
 * Extract the geometry from a GeoJSON Feature, FeatureCollection, or raw Geometry.
 * Returns null if the input cannot be interpreted as a single geometry.
 */
export function featureToGeoJSON(
  input: GeoJSON.GeoJSON,
): GeoJSON.Geometry | null {
  switch (input.type) {
    case 'Feature':
      return (input as GeoJSON.Feature).geometry
    case 'FeatureCollection': {
      const fc = input as GeoJSON.FeatureCollection
      if (fc.features.length === 0) return null
      // Return the first feature's geometry
      return fc.features[0].geometry
    }
    default:
      // Assume it is already a geometry object
      return input as GeoJSON.Geometry
  }
}

/**
 * Convert a bounding-box array [minLon, minLat, maxLon, maxLat]
 * into an OpenLayers-compatible extent [minLon, minLat, maxLon, maxLat].
 *
 * (OpenLayers uses the same ordering, so this is essentially a pass-through,
 * but it provides a clear semantic boundary.)
 */
export function bboxToExtent(bbox: BBox): [number, number, number, number] {
  return bbox
}

/**
 * Convert an OpenLayers extent [minLon, minLat, maxLon, maxLat]
 * into a bounding-box array [minLon, minLat, maxLon, maxLat].
 */
export function extentToBbox(extent: [number, number, number, number]): BBox {
  return extent
}

/**
 * Create a GeoJSON Polygon approximating a circle on the Earth's surface.
 *
 * Uses the spherical-law-of-cosines to compute the destination point
 * for each angular step.
 *
 * @param lon    - Center longitude (WGS84)
 * @param lat    - Center latitude  (WGS84)
 * @param radiusMeters - Radius of the circle in meters
 * @param numPoints    - Number of vertices in the polygon ring (default 64)
 * @returns A GeoJSON Polygon
 */
export function createCirclePolygon(
  lon: number,
  lat: number,
  radiusMeters: number,
  numPoints: number = 64,
): GeoJSON.Polygon {
  const R = 6378137 // WGS-84 equatorial radius in meters
  const latRad = (lat * Math.PI) / 180
  const lonRad = (lon * Math.PI) / 180
  const angularDistance = radiusMeters / R

  const coords: LngLat[] = []
  for (let i = 0; i < numPoints; i++) {
    const bearing = (2 * Math.PI * i) / numPoints
    const destLatRad = Math.asin(
      Math.sin(latRad) * Math.cos(angularDistance) +
        Math.cos(latRad) * Math.sin(angularDistance) * Math.cos(bearing),
    )
    const destLonRad =
      lonRad +
      Math.atan2(
        Math.sin(bearing) * Math.sin(angularDistance) * Math.cos(latRad),
        Math.cos(angularDistance) - Math.sin(latRad) * Math.sin(destLatRad),
      )

    coords.push([
      (destLonRad * 180) / Math.PI,
      (destLatRad * 180) / Math.PI,
    ])
  }

  // Close the ring
  coords.push(coords[0])

  return {
    type: 'Polygon',
    coordinates: [coords],
  }
}
