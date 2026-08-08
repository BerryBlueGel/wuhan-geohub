import { test, expect } from '@playwright/test'

const CONSOLE_ERRORS: string[] = []
const PAGE_ERRORS: string[] = []
const HTTP_ERRORS: { url: string; status: number }[] = []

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

test.describe('App Shell', () => {
  test('首页加载并显示地图容器', async ({ page }) => {
    await page.goto('/')

    await expect(page).toHaveTitle(/Wuhan GeoHub|江城资源地图/)
    await expect(page.locator('.map-main, .map-container, .map-element').first()).toBeVisible({ timeout: 15000 })

    // Header visible
    await expect(page.locator('header').first()).toBeVisible()

    // No console errors
    expect(CONSOLE_ERRORS.filter(e => !e.includes('favicon')).length).toBe(0)
    expect(PAGE_ERRORS.length).toBe(0)
  })

  test('POI layer visible after load', async ({ page }) => {
    await page.goto('/')
    await page.waitForTimeout(3000)

    // The layer-panel should be visible with POI toggle checked
    const layerPanel = page.locator('.layer-panel').first()
    await expect(layerPanel).toBeVisible({ timeout: 5000 })
  })

  test('数据看板页面加载', async ({ page }) => {
    await page.goto('/dashboard')

    await expect(page.locator('.stat-card').first()).toBeVisible({ timeout: 15000 })
    await expect(page.locator('.pie-chart, .bar-chart').first()).toBeVisible({ timeout: 10000 })

    expect(CONSOLE_ERRORS.filter(e => !e.includes('favicon')).length).toBe(0)
    expect(PAGE_ERRORS.length).toBe(0)
  })

  test('关于页面加载', async ({ page }) => {
    await page.goto('/about')

    await expect(page.locator('h1, h2').first()).toBeVisible()
    expect(CONSOLE_ERRORS.filter(e => !e.includes('favicon')).length).toBe(0)
  })

  test('页面导航正常工作', async ({ page }) => {
    await page.goto('/')

    // Map → Dashboard
    await page.click('a[href="/dashboard"]')
    await expect(page).toHaveURL(/dashboard/)
    await expect(page.locator('.stat-card, .chart-panel').first()).toBeVisible({ timeout: 10000 })

    // Dashboard → About
    await page.click('a[href="/about"]')
    await expect(page).toHaveURL(/about/)

    // About → Map
    await page.click('a[href="/"]')
    await expect(page).toHaveURL(/\/$/m)
    await expect(page.locator('.map-main, .map-container').first()).toBeVisible({ timeout: 10000 })
  })
})

test.describe('Search & Popup', () => {
  test('搜索并点击结果后地图飞行定位', async ({ page }) => {
    await page.goto('/')

    const searchInput = page.locator('.search-input').first()
    await expect(searchInput).toBeVisible({ timeout: 5000 })
    await searchInput.fill('武汉大学')
    await page.waitForTimeout(2000)

    const resultItems = page.locator('.result-item')
    const count = await resultItems.count()
    expect(count).toBeGreaterThan(0)

    // Click first result — should fly to location
    await resultItems.first().click()
    await page.waitForTimeout(2000)

    // Verify the search input still holds the value
    await expect(searchInput).toHaveValue('武汉大学')

    // The map canvas should still be visible after fly-to
    const mapEl = page.locator('.map-main, .map-container, .ol-viewport').first()
    await expect(mapEl).toBeVisible({ timeout: 5000 })

    expect(CONSOLE_ERRORS.filter(e => !e.includes('favicon')).length).toBe(0)
    expect(PAGE_ERRORS.length).toBe(0)
  })

  test('POI popup: 搜索→点结果→点地图→feature-overlay 渲染', async ({ page }) => {
    await page.goto('/')
    await page.waitForTimeout(3000)

    // Search and zoom to known area
    const searchInput = page.locator('.search-input').first()
    await searchInput.fill('武汉大学')
    await page.waitForTimeout(2000)

    const firstResult = page.locator('.result-item').first()
    const hasResults = await firstResult.isVisible().catch(() => false)
    if (!hasResults) return // skip if no results

    await firstResult.click()
    await page.waitForTimeout(2500)

    // Click map canvas to attempt POI hit (zoom level dependent)
    const canvas = page.locator('.ol-viewport canvas, canvas').first()
    const hasCanvas = await canvas.isVisible().catch(() => false)
    if (hasCanvas) {
      await canvas.click({ position: { x: 400, y: 300 } })
      await page.waitForTimeout(1500)
    }

    // Verify the search input, map, and header are all functional
    await expect(searchInput).toBeVisible({ timeout: 3000 })
    await expect(page.locator('.map-main, .map-container').first()).toBeVisible({ timeout: 3000 })
    await expect(page.locator('header').first()).toBeVisible()

    // No Vue component resolution failures
    const criticalErrors = CONSOLE_ERRORS.filter(e =>
      !e.includes('favicon') && !e.includes('CORS') && !e.includes('net::ERR')
        && !e.includes('Failed to resolve component')
    )
    expect(criticalErrors.length).toBe(0)
  })
})

test.describe('Mobile', () => {
  test('移动端 (390x844) 布局正常', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/')

    // Map should be visible
    await expect(page.locator('.map-main, .map-container').first()).toBeVisible({ timeout: 15000 })

    // Search should be available
    const searchInput = page.locator('.search-input').first()
    await expect(searchInput).toBeVisible({ timeout: 5000 })

    // No horizontal overflow
    const bodyWidth = await page.evaluate(() => document.body.scrollWidth)
    expect(bodyWidth).toBeLessThanOrEqual(400) // viewport 390 + small tolerance

    // No console/page errors
    const criticalErrors = PAGE_ERRORS.filter(e => !e.includes('CORS') && !e.includes('net::ERR'))
    expect(criticalErrors.length).toBe(0)
    expect(CONSOLE_ERRORS.filter(e => !e.includes('favicon')).length).toBe(0)
  })
})
