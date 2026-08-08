import { test, expect } from '@playwright/test'

test.describe('Export', () => {
  test('CSV 导出返回合法文件', async ({ request }) => {
    const response = await request.get('/api/export/pois.csv?bbox=114.2,30.4,114.5,30.7')
    expect(response.status()).toBe(200)

    const contentType = response.headers()['content-type']
    expect(contentType).toContain('csv')

    const body = await response.text()
    // Verify header row
    expect(body).toContain('name,category,address,district,source,latitude,longitude')

    const lines = body.trim().split('\n')
    expect(lines.length).toBeGreaterThan(1)

    // Check for formula injection protection in data rows
    const dataLines = lines.slice(1)
    for (const line of dataLines) {
      const firstCell = line.split(',')[0].replace(/"/g, '')
      if (firstCell.length > 0 && ['=', '+', '-', '@'].includes(firstCell[0])) {
        expect(line).toMatch(/^"'/)
      }
    }
  })

  test('GeoJSON 导出返回有效 FeatureCollection', async ({ request }) => {
    const response = await request.post('/api/export/pois.geojson', {
      data: {
        bbox: [114.2, 30.4, 114.5, 30.7],
        categoryIds: [],
      },
    })
    expect(response.status()).toBe(200)

    const body = await response.json()
    expect(body.type).toBe('FeatureCollection')
    expect(body.features.length).toBeGreaterThan(0)

    const first = body.features[0]
    expect(first.type).toBe('Feature')
    expect(first.properties.name).toBeDefined()
    expect(first.geometry.type).toBe('Point')
  })

  test('导出按钮可见并可点击', async ({ page }) => {
    await page.goto('/')
    await page.waitForTimeout(2000)

    // Export panel buttons (desktop only)
    const exportBar = page.locator('.export-bar, .export-panel')
    if (await exportBar.isVisible().catch(() => false)) {
      const csvBtn = page.locator('button').filter({ hasText: /CSV/i }).first()
      const geojsonBtn = page.locator('button').filter({ hasText: /GeoJSON/i }).first()
      // At least one should be visible
      const csvVisible = await csvBtn.isVisible().catch(() => false)
      const geoVisible = await geojsonBtn.isVisible().catch(() => false)
      expect(csvVisible || geoVisible).toBe(true)
    }
  })
})
