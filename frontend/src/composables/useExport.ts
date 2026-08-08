// ============================================================
// useExport.ts — Data export composable
//
// Export current viewport or drawn-area POIs as:
// - CSV:  calls GET /api/export/pois.csv
// - GeoJSON: calls POST /api/export/pois.geojson
// Triggers browser download with proper filenames.
// ============================================================

import { ref } from 'vue'
import { useMapStore } from '@/stores/mapStore'
import { exportApi } from '@/api/modules/export'
import { sharedCurrentBbox } from './useMap'
import type { BBox } from '@/api/types'

// ============================================================
// useExport composable
// ============================================================
export function useExport() {
  const mapStore = useMapStore()

  const isExporting = ref(false)
  const exportError = ref<string | null>(null)
  const lastExportCount = ref<number | null>(null)

  // ============================================================
  // CSV export
  // ============================================================
  async function exportCurrentViewport(format: 'csv' | 'geojson' = 'csv'): Promise<boolean> {
    const bbox = sharedCurrentBbox.value
    if (!bbox) {
      exportError.value = '无法获取当前地图范围'
      return false
    }

    isExporting.value = true
    exportError.value = null

    try {
      let blob: Blob
      const catIds = mapStore.selectedCategoryIds.size > 0
        ? Array.from(mapStore.selectedCategoryIds)
        : undefined

      if (format === 'csv') {
        blob = await exportApi.exportCSV(bbox, catIds)
        downloadBlob(blob, `wuhan-pois-${formatTimestamp()}.csv`)
      } else {
        blob = await exportApi.exportGeoJSON(bbox, undefined, catIds)
        downloadBlob(blob, `wuhan-pois-${formatTimestamp()}.geojson`)
      }

      return true
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '导出失败'
      exportError.value = `${format === 'csv' ? 'CSV' : 'GeoJSON'} 导出失败: ${msg}`
      console.error('[useExport] Export failed:', err)
      return false
    } finally {
      isExporting.value = false
    }
  }

  function downloadBlob(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = filename
    anchor.style.display = 'none'
    document.body.appendChild(anchor)
    anchor.click()

    setTimeout(() => {
      document.body.removeChild(anchor)
      URL.revokeObjectURL(url)
    }, 300)
  }

  function formatTimestamp(): string {
    const now = new Date()
    const y = now.getFullYear()
    const m = String(now.getMonth() + 1).padStart(2, '0')
    const d = String(now.getDate()).padStart(2, '0')
    const h = String(now.getHours()).padStart(2, '0')
    const mi = String(now.getMinutes()).padStart(2, '0')
    const s = String(now.getSeconds()).padStart(2, '0')
    return `${y}${m}${d}_${h}${mi}${s}`
  }

  return {
    isExporting,
    exportError,
    lastExportCount,
    exportCurrentViewport,
  }
}
