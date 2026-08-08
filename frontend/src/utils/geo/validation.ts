// ============================================================
// Geometry & input validation utilities for Wuhan GeoHub
// ============================================================

// China geographic bounds (WGS84)
const CHINA_LON_MIN = 72.004
const CHINA_LON_MAX = 137.8347
const CHINA_LAT_MIN = 0.8293
const CHINA_LAT_MAX = 55.8271

// Wuhan approximate bounds
const WUHAN_LON_MIN = 113.68
const WUHAN_LON_MAX = 115.08
const WUHAN_LAT_MIN = 29.96
const WUHAN_LAT_MAX = 31.37

// Reasonable vertex limits
const DEFAULT_MAX_VERTICES = 10_000
const DEFAULT_MAX_AREA_KM2 = 100_000

export interface ValidationResult {
  valid: boolean
  message?: string
}

/**
 * Validate that an object is a proper GeoJSON geometry.
 */
export function validateGeoJSON(obj: unknown): ValidationResult {
  if (obj === null || obj === undefined) {
    return { valid: false, message: 'Geometry is null or undefined' }
  }
  if (typeof obj !== 'object') {
    return { valid: false, message: 'Geometry is not an object' }
  }

  const geom = obj as Record<string, unknown>

  if (geom.type === undefined) {
    return { valid: false, message: 'Geometry missing "type" field' }
  }

  const validTypes = new Set([
    'Point',
    'MultiPoint',
    'LineString',
    'MultiLineString',
    'Polygon',
    'MultiPolygon',
    'GeometryCollection',
  ])

  if (typeof geom.type !== 'string' || !validTypes.has(geom.type)) {
    return { valid: false, message: `Invalid geometry type: ${String(geom.type)}` }
  }

  if (geom.coordinates === undefined && geom.type !== 'GeometryCollection') {
    return { valid: false, message: 'Geometry missing "coordinates" field' }
  }

  return { valid: true }
}

/**
 * Validate an SRID value.  Our backend expects 4326 (WGS84).
 */
export function validateSrid(srid: unknown): ValidationResult {
  if (typeof srid !== 'number') {
    return { valid: false, message: 'SRID must be a number' }
  }
  if (srid !== 4326) {
    return { valid: false, message: `Unsupported SRID: ${srid}. Only 4326 (WGS84) is accepted.` }
  }
  return { valid: true }
}

/**
 * Validate a single [lon, lat] coordinate pair.
 */
export function validateCoords(
  lon: number,
  lat: number,
  chinaOnly: boolean = true,
): ValidationResult {
  if (typeof lon !== 'number' || typeof lat !== 'number') {
    return { valid: false, message: 'Coordinates must be numbers' }
  }
  if (Number.isNaN(lon) || Number.isNaN(lat)) {
    return { valid: false, message: 'Coordinates contain NaN values' }
  }
  if (!Number.isFinite(lon) || !Number.isFinite(lat)) {
    return { valid: false, message: 'Coordinates must be finite numbers' }
  }

  const bounds = chinaOnly
    ? { lonMin: CHINA_LON_MIN, lonMax: CHINA_LON_MAX, latMin: CHINA_LAT_MIN, latMax: CHINA_LAT_MAX }
    : { lonMin: -180, lonMax: 180, latMin: -90, latMax: 90 }

  if (lon < bounds.lonMin || lon > bounds.lonMax) {
    return { valid: false, message: `Longitude ${lon} out of range [${bounds.lonMin}, ${bounds.lonMax}]` }
  }
  if (lat < bounds.latMin || lat > bounds.latMax) {
    return { valid: false, message: `Latitude ${lat} out of range [${bounds.latMin}, ${bounds.latMax}]` }
  }
  return { valid: true }
}

/**
 * Validate that a polygon has no more than `maxVertices` vertices.
 * High vertex counts can cause performance issues in spatial queries.
 */
export function validatePolygonMaxVertices(
  polygon: GeoJSON.Polygon,
  maxVertices: number = DEFAULT_MAX_VERTICES,
): ValidationResult {
  let totalVertices = 0
  for (const ring of polygon.coordinates) {
    totalVertices += ring.length
  }
  if (totalVertices > maxVertices) {
    return {
      valid: false,
      message: `Polygon has ${totalVertices} vertices; maximum allowed is ${maxVertices}`,
    }
  }
  return { valid: true }
}

/**
 * Crude check for excessively large polygon area.
 * Uses a simple bounding-box approximation (not precise geodesic area).
 * Returns result in km^2.
 */
export function validateMaxArea(
  polygon: GeoJSON.Polygon,
  maxAreaKm2: number = DEFAULT_MAX_AREA_KM2,
): ValidationResult {
  const ring = polygon.coordinates[0]
  if (!ring || ring.length < 3) {
    return { valid: false, message: 'Polygon ring has fewer than 3 vertices' }
  }

  let minLon = Infinity, maxLon = -Infinity
  let minLat = Infinity, maxLat = -Infinity
  for (const [lon, lat] of ring) {
    if (lon < minLon) minLon = lon
    if (lon > maxLon) maxLon = lon
    if (lat < minLat) minLat = lat
    if (lat > maxLat) maxLat = lat
  }

  // Approximate area: degree span * 111 km per degree (at equator)
  const dLon = (maxLon - minLon) * 111_000 * Math.cos(((minLat + maxLat) / 2) * Math.PI / 180)
  const dLat = (maxLat - minLat) * 111_000
  const areaKm2 = (dLon * dLat) / 1_000_000

  if (areaKm2 > maxAreaKm2) {
    return {
      valid: false,
      message: `Polygon area (~${areaKm2.toFixed(1)} km²) exceeds maximum allowed (${maxAreaKm2} km²)`,
    }
  }
  return { valid: true }
}

/**
 * Check that a point is within the Wuhan metropolitan area bounds.
 * Useful for warning users when they are placing points far from the study area.
 */
export function isWithinWuhan(lon: number, lat: number): boolean {
  return (
    lon >= WUHAN_LON_MIN &&
    lon <= WUHAN_LON_MAX &&
    lat >= WUHAN_LAT_MIN &&
    lat <= WUHAN_LAT_MAX
  )
}
