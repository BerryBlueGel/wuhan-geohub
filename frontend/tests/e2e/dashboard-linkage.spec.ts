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

test.describe('Dashboard Linkage', () => {
  test('数据看板加载所有图表组件', async ({ page }) => {
    await page.goto('/dashboard')
    await page.waitForTimeout(3000)

    // Stat cards
    const statCards = page.locator('.stat-card')
    const statCount = await statCards.count()
    expect(statCount).toBe(3) // POI total, categories, districts

    // Chart panels
    const chartPanels = page.locator('.chart-panel')
    const chartCount = await chartPanels.count()
    expect(chartCount).toBeGreaterThanOrEqual(2) // pie + bar at minimum

    // Heatmap
    const heatmap = page.locator('.heatmap-chart, .heatmap-chart-wrap')
    await expect(heatmap.first()).toBeVisible({ timeout: 5000 })

    // No errors
    expect(CONSOLE_ERRORS.filter(e => !e.includes('favicon')).length).toBe(0)
    expect(PAGE_ERRORS.length).toBe(0)
  })

  test('统计 API 返回正确数据', async ({ request }) => {
    const distRes = await request.get('/api/statistics/districts')
    expect(distRes.status()).toBe(200)
    const dists = await distRes.json()
    expect(dists.data.length).toBe(13)

    const densRes = await request.get('/api/statistics/density')
    expect(densRes.status()).toBe(200)
    const density = await densRes.json()
    // 13 districts × 5 categories
    expect(density.data.length).toBe(65)
  })

  test('地图与看板页可互相导航且无错误', async ({ page }) => {
    await page.goto('/')
    await page.waitForTimeout(2000)

    await page.click('a[href="/dashboard"]')
    await expect(page).toHaveURL(/dashboard/)
    await expect(page.locator('.chart-panel, .stat-card').first()).toBeVisible({ timeout: 10000 })

    await page.click('a[href="/"]')
    await expect(page).toHaveURL(/\/$/m)
    await expect(page.locator('.map-main, .map-container').first()).toBeVisible({ timeout: 10000 })

    expect(PAGE_ERRORS.length).toBe(0)
  })
})
