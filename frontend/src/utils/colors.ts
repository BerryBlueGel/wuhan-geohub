// ============================================================
// colors.ts — Fixed district adcode-to-color mapping
//
// Each of Wuhan's 13 districts gets a stable, colorblind-safe color.
// Adjacent central districts use distinguishable hues.
// Used by: map vector style, legend, ECharts, WMS SLD, and checkboxes.
// ============================================================

/** Wuhan 13 district administrative codes */
export const WUHAN_13_DISTRICT_CODES = [
  '420102', // 江岸区
  '420103', // 江汉区
  '420104', // 硚口区
  '420105', // 汉阳区
  '420106', // 武昌区
  '420107', // 青山区
  '420111', // 洪山区
  '420112', // 东西湖区
  '420113', // 汉南区
  '420114', // 蔡甸区
  '420115', // 江夏区
  '420116', // 黄陂区
  '420117', // 新洲区
] as const

/** District adcode → Chinese name */
export const DISTRICT_NAMES: Record<string, string> = {
  '420102': '江岸区',
  '420103': '江汉区',
  '420104': '硚口区',
  '420105': '汉阳区',
  '420106': '武昌区',
  '420107': '青山区',
  '420111': '洪山区',
  '420112': '东西湖区',
  '420113': '汉南区',
  '420114': '蔡甸区',
  '420115': '江夏区',
  '420116': '黄陂区',
  '420117': '新洲区',
}

/** Center city districts (中心城区, 7 districts) */
export const CENTER_DISTRICTS = [
  '420102', '420103', '420104', '420105', '420106', '420107', '420111',
]

/** Suburban districts (远城区, 6 districts) */
export const SUBURBAN_DISTRICTS = [
  '420112', '420113', '420114', '420115', '420116', '420117',
]

/**
 * Fixed adcode → hex color mapping.
 *
 * Palette design rules:
 * - Adjacent center districts use distinguishable hues (no near-blue neighbors).
 * - Color-blind safe (avoid red-green only discrimination; use luminance contrast).
 * - Each color is stable — never changes between sessions.
 */
export const DISTRICT_COLORS: Record<string, string> = {
  '420102': '#E41A1C', // 江岸区 — red
  '420103': '#377EB8', // 江汉区 — blue
  '420104': '#4DAF4A', // 硚口区 — green
  '420105': '#984EA3', // 汉阳区 — purple
  '420106': '#FF7F00', // 武昌区 — orange
  '420107': '#A65628', // 青山区 — brown
  '420111': '#F781BF', // 洪山区 — pink
  '420112': '#66C2A5', // 东西湖区 — teal
  '420113': '#FC8D62', // 汉南区 — light orange/coral
  '420114': '#8DA0CB', // 蔡甸区 — light blue
  '420115': '#E78AC3', // 江夏区 — light pink
  '420116': '#A6D854', // 黄陂区 — lime green
  '420117': '#FFD92F', // 新洲区 — yellow
}

/**
 * Get the fixed color for a district adcode.
 * Falls back to a neutral grey for unknown codes.
 */
export function getDistrictColor(adcode: string): string {
  return DISTRICT_COLORS[adcode] || '#888888'
}

/**
 * Get the Chinese name for a district adcode.
 */
export function getDistrictName(adcode: string): string {
  return DISTRICT_NAMES[adcode] || adcode
}

/**
 * Build an rgba fill color from the district color with given alpha.
 */
export function districtFillColor(adcode: string, alpha: number): string {
  const hex = getDistrictColor(adcode)
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

/**
 * Build an rgba stroke color (same as fill but full opacity for stroke).
 */
export function districtStrokeColor(adcode: string): string {
  const hex = getDistrictColor(adcode)
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  return `rgba(${r}, ${g}, ${b}, 1)`
}
