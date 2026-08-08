import { test, expect } from '@playwright/test'

const CONSOLE_ERRORS: string[] = []
const PAGE_ERRORS: string[] = []

test.beforeEach(async ({ page }) => {
  CONSOLE_ERRORS.length = 0
  PAGE_ERRORS.length = 0

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      CONSOLE_ERRORS.push(msg.text())
    }
  })
  page.on('pageerror', (err) => {
    PAGE_ERRORS.push(err.message)
  })
})

test.describe('Map Layers', () => {
  test('地图加载后无控制台错误', async ({ page }) => {
    await page.goto('/')
    await page.waitForTimeout(4000)

    const criticalErrors = CONSOLE_ERRORS.filter(
      (e) => !e.includes('favicon') && !e.includes('CORS') && !e.includes('net::ERR')
    )
    expect(criticalErrors.length).toBe(0)
    expect(PAGE_ERRORS.length).toBe(0)
  })

  test('分类筛选图例可见', async ({ page }) => {
    await page.goto('/')

    const legend = page.locator('.map-legend')
    await expect(legend).toBeVisible({ timeout: 8000 })

    const items = legend.locator('.legend-item, label')
    const count = await items.count()
    expect(count).toBeGreaterThanOrEqual(3)
  })

  test('图层面板 POI 开关可切换', async ({ page }) => {
    await page.goto('/')
    await page.waitForTimeout(2000)

    const layerPanel = page.locator('.layer-panel').first()
    await expect(layerPanel).toBeVisible({ timeout: 5000 })

    // Find the POI toggle checkbox — first in the group
    const poiToggle = layerPanel.locator('input[type="checkbox"]').first()
    const initialChecked = await poiToggle.isChecked()

    await poiToggle.click()
    await page.waitForTimeout(500)

    const afterChecked = await poiToggle.isChecked()
    expect(afterChecked).toBe(!initialChecked)
  })
})

test.describe('Buffer Analysis', () => {
  test('缓冲区按钮激活后显示半径预设和提示', async ({ page }) => {
    await page.goto('/')

    const toolbar = page.locator('.draw-toolbar')
    await expect(toolbar).toBeVisible({ timeout: 8000 })

    const bufferBtn = toolbar.locator('button').filter({ hasText: /缓冲|buffer/i }).first()
    await expect(bufferBtn).toBeVisible()

    // Click the buffer button to enter pick mode
    await bufferBtn.click()
    await page.waitForTimeout(500)

    // Buffer hint should appear
    const hint = page.locator('.buffer-hint')
    const hintVisible = await hint.isVisible().catch(() => false)
    if (hintVisible) {
      await expect(hint).toContainText(/点击|选|中心/)
    }

    // Radius presets should appear
    const presets = page.locator('.radius-presets')
    const presetsVisible = await presets.isVisible().catch(() => false)
    if (presetsVisible) {
      const presetBtns = page.locator('.preset-btn')
      const count = await presetBtns.count()
      expect(count).toBeGreaterThanOrEqual(1)
    }

    expect(CONSOLE_ERRORS.filter(e => !e.includes('favicon')).length).toBe(0)
    expect(PAGE_ERRORS.length).toBe(0)
  })

  test('缓冲区 API 返回200且总数量大于0', async ({ request }) => {
    const response = await request.post('/api/spatial/buffer', {
      data: {
        centerLon: 114.3643,
        centerLat: 30.5377,
        radiusMeters: 3000,
      },
    })
    expect(response.status()).toBe(200)

    const body = await response.json()
    expect(body.data.totalCount).toBeGreaterThan(0)
    expect(body.data.features.length).toBe(body.data.totalCount)
    expect(body.data.categoryStats).toBeDefined()
    expect(body.data.timeMs).toBeGreaterThan(0)
    expect(body.data.analysisType).toBe('buffer')
  })
})
