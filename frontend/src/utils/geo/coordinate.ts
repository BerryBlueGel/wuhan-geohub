// ============================================================
// Coordinate utility functions for Wuhan GeoHub
//
// All functions operate on [longitude, latitude] tuples.
// Formulas are sourced from published coordinate-system
// specifications and common GIS practice.
// ============================================================

const DEG_TO_RAD = Math.PI / 180.0
const RAD_TO_DEG = 180.0 / Math.PI

// WGS84 ellipsoid parameters
const WGS84_A = 6378137.0          // semi-major axis (meters)
const WGS84_EE = 0.00669437999014  // first eccentricity squared

// ---- EPSG:3857 / Web Mercator helpers ----

/**
 * Convert WGS84 [lon, lat] to EPSG:3857 Web Mercator [x, y] in meters.
 *
 * The Web Mercator projection maps longitude linearly and latitude
 * through a logarithmic transform.  Used by OpenStreetMap and most
 * web slippy-map tile schemes.
 *
 * @param lon - Longitude in decimal degrees (-180 … 180)
 * @param lat - Latitude in decimal degrees  (-85.06 … 85.06)
 * @returns [x, y] in meters
 */
export function wgs84ToMercator(lon: number, lat: number): [number, number] {
  const x = (lon * WGS84_A * Math.PI) / 180.0
  const sinLat = Math.sin(lat * DEG_TO_RAD)
  const y = (WGS84_A / 2.0) * Math.log((1 + sinLat) / (1 - sinLat))
  return [x, y]
}

/**
 * Convert EPSG:3857 Web Mercator [x, y] in meters back to WGS84 [lon, lat].
 *
 * @param x - Easting in meters
 * @param y - Northing in meters
 * @returns [lon, lat] in decimal degrees
 */
export function mercatorToWgs84(x: number, y: number): [number, number] {
  const lon = (x / (WGS84_A * Math.PI)) * 180.0
  const lat = (Math.atan(Math.sinh(y / WGS84_A)) * 180.0) / Math.PI
  return [lon, lat]
}

// ---- GCJ-02 (Chinese National Standard) helpers ----

/**
 * Convert WGS84 [lon, lat] to GCJ-02 [lon, lat].
 *
 * GCJ-02 (also called the Mars coordinate system) is used by Chinese
 * mapping services including Tianditu and Gaode (Amap).  The
 * transformation adds a deliberate offset of up to several hundred
 * meters.  The algorithm is the published "evil transform" widely
 * referenced in the GIS community.
 *
 * @param lon - WGS84 longitude
 * @param lat - WGS84 latitude
 * @returns GCJ-02 [lon, lat]
 */
export function wgs84ToGcj02(lon: number, lat: number): [number, number] {
  if (isOutOfChina(lon, lat)) return [lon, lat]

  let dLon = transformLon(lon - 105.0, lat - 35.0)
  let dLat = transformLat(lon - 105.0, lat - 35.0)

  const radLat = (lat / 180.0) * Math.PI
  let magic = Math.sin(radLat)
  magic = 1 - WGS84_EE * magic * magic
  const sqrtMagic = Math.sqrt(magic)

  dLon = (dLon * 180.0) / ((WGS84_A / sqrtMagic) * Math.cos(radLat) * Math.PI)
  dLat = (dLat * 180.0) / (((WGS84_A * (1 - WGS84_EE)) / (magic * sqrtMagic)) * Math.PI)

  return [lon + dLon, lat + dLat]
}

/**
 * Convert GCJ-02 [lon, lat] to WGS84 [lon, lat].
 *
 * The inverse transform is computed iteratively since the GCJ-02
 * offset is not analytically invertible.
 *
 * @param lon - GCJ-02 longitude
 * @param lat - GCJ-02 latitude
 * @returns WGS84 [lon, lat]
 */
export function gcj02ToWgs84(lon: number, lat: number): [number, number] {
  if (isOutOfChina(lon, lat)) return [lon, lat]

  let wgsLon = lon
  let wgsLat = lat
  for (let i = 0; i < 5; i++) {
    const [gcjLon, gcjLat] = wgs84ToGcj02(wgsLon, wgsLat)
    wgsLon += lon - gcjLon
    wgsLat += lat - gcjLat
  }
  return [wgsLon, wgsLat]
}

// ---- BD-09 (Baidu) helpers ----

const BD_PI = Math.PI * 3000.0 / 180.0

/**
 * Convert WGS84 [lon, lat] to BD-09 [lon, lat].
 *
 * BD-09 is Baidu Maps' own coordinate system.  It applies an additional
 * offset on top of GCJ-02.
 *
 * @param lon - WGS84 longitude
 * @param lat - WGS84 latitude
 * @returns BD-09 [lon, lat]
 */
export function wgs84ToBd09(lon: number, lat: number): [number, number] {
  const [gcjLon, gcjLat] = wgs84ToGcj02(lon, lat)
  return gcj02ToBd09(gcjLon, gcjLat)
}

/**
 * Convert BD-09 [lon, lat] to WGS84 [lon, lat].
 *
 * @param lon - BD-09 longitude
 * @param lat - BD-09 latitude
 * @returns WGS84 [lon, lat]
 */
export function bd09ToWgs84(lon: number, lat: number): [number, number] {
  const [gcjLon, gcjLat] = bd09ToGcj02(lon, lat)
  return gcj02ToWgs84(gcjLon, gcjLat)
}

// ---- Internal helpers ----

/** GCJ-02 → BD-09 */
function gcj02ToBd09(lon: number, lat: number): [number, number] {
  const z = Math.sqrt(lon * lon + lat * lat) + 0.00002 * Math.sin(lat * BD_PI)
  const theta = Math.atan2(lat, lon) + 0.000003 * Math.cos(lon * BD_PI)
  return [z * Math.cos(theta) + 0.0065, z * Math.sin(theta) + 0.006]
}

/** BD-09 → GCJ-02 */
function bd09ToGcj02(lon: number, lat: number): [number, number] {
  const x = lon - 0.0065
  const y = lat - 0.006
  const z = Math.sqrt(x * x + y * y) - 0.00002 * Math.sin(y * BD_PI)
  const theta = Math.atan2(y, x) - 0.000003 * Math.cos(x * BD_PI)
  return [z * Math.cos(theta), z * Math.sin(theta)]
}

function isOutOfChina(lon: number, lat: number): boolean {
  return lon < 72.004 || lon > 137.8347 || lat < 0.8293 || lat > 55.8271
}

function transformLat(x: number, y: number): number {
  let ret = -100.0 + 2.0 * x + 3.0 * y + 0.2 * y * y + 0.1 * x * y + 0.2 * Math.sqrt(Math.abs(x))
  ret += ((20.0 * Math.sin(6.0 * x * Math.PI) + 20.0 * Math.sin(2.0 * x * Math.PI)) * 2.0) / 3.0
  ret += ((20.0 * Math.sin(y * Math.PI) + 40.0 * Math.sin((y / 3.0) * Math.PI)) * 2.0) / 3.0
  ret += ((160.0 * Math.sin((y / 12.0) * Math.PI) + 320.0 * Math.sin((y * Math.PI) / 30.0)) * 2.0) / 3.0
  return ret
}

function transformLon(x: number, y: number): number {
  let ret = 300.0 + x + 2.0 * y + 0.1 * x * x + 0.1 * x * y + 0.1 * Math.sqrt(Math.abs(x))
  ret += ((20.0 * Math.sin(6.0 * x * Math.PI) + 20.0 * Math.sin(2.0 * x * Math.PI)) * 2.0) / 3.0
  ret += ((20.0 * Math.sin(x * Math.PI) + 40.0 * Math.sin((x / 3.0) * Math.PI)) * 2.0) / 3.0
  ret += ((150.0 * Math.sin((x / 12.0) * Math.PI) + 300.0 * Math.sin((x / 30.0) * Math.PI)) * 2.0) / 3.0
  return ret
}
