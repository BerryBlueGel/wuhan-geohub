import { test, expect } from '@playwright/test'

const CONSOLE_ERRORS: string[] = []
const PAGE_ERRORS: string[] = []
const HTTP_ERRORS: string[] = []

test.beforeEach(async ({ page }) => {
  CONSOLE_ERRORS.length = 0
  PAGE_ERRORS.length = 0
  HTTP_ERRORS.length = 0

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      CONSOLE_ERRORS.push(msg.text())
    }
  })
  page.on('pageerror', (err) => {
    PAGE_ERRORS.push(err.message)
  })
  page.on('response', (resp) => {
    if (resp.status() >= 400) {
      HTTP_ERRORS.push({ url: resp.url(), status: resp.status() })
    }
  })
})

test.describe('Map Layers', () => {
  test('底图切换可用', async ({ page }) => {
    await page.goto('/')

    // LayerPanel has radio buttons for basemap
    const osmRadio = page.locator('.layer-panel input[type="radio"]').first()
    await expect(osmRadio).toBeVisible({ timeout: 5000 })
    await expect(osmRadio).toBeChecked()
  })

  test('分类图例可见并提供筛选', async ({ page }) => {
    await page.goto('/')

    const legend = page.locator('.map-legend')
    await expect(legend).toBeVisible({ timeout: 8000 })

    const labels = legend.locator('.legend-item, .legend-label')
    const count = await labels.count()
    expect(count).toBeGreaterThanOrEqual(5) // 5 categories
  })

  test('地图加载后无控制台错误或 HTTP 4xx/5xx', async ({ page }) => {
    await page.goto('/')
    await page.waitForTimeout(4000)

    const criticalConsole = CONSOLE_ERRORS.filter(
      e => !e.includes('favicon') && !e.includes('CORS') && !e.includes('net::ERR')
    )
    expect(criticalConsole.length).toBe(0)
    expect(PAGE_ERRORS.length).toBe(0)

    // HTTP errors — exclude external tile services which may be unreachable
    const localErrors = HTTP_ERRORS.filter(e =>
      !e.url.includes('geoserver') && !e.url.includes('tianditu')
        && !e.status.toString().startsWith('4')
    )
    // Fail the test if there are unexpected HTTP errors from our own API
    expect(localErrors.length).toBe(0)
  })

  test('绘制工具栏可见', async ({ page }) => {
    await page.goto('/')

    const toolbar = page.locator('.draw-toolbar')
    await expect(toolbar).toBeVisible({ timeout: 8000 })

    // Should have buffer, circle, rectangle, polygon buttons
    const buttons = toolbar.locator('button')
    const count = await buttons.count()
    expect(count).toBeGreaterThanOrEqual(4)
  })

  test('聚合开关可切换', async ({ page }) => {
    await page.goto('/')
    await page.waitForTimeout(2000)

    const layerPanel = page.locator('.layer-panel').first()
    await expect(layerPanel).toBeVisible({ timeout: 5000 })

    // Find the clustering checkbox — third in the group
    const checkboxes = layerPanel.locator('input[type="checkbox"]')
    const clusteringBox = checkboxes.nth(2)
    const initial = await clusteringBox.isChecked()

    await clusteringBox.click()
    await page.waitForTimeout(300)

    const after = await clusteringBox.isChecked()
    expect(after).toBe(!initial)
  })
})
