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

test.describe('Responsive Layout', () => {
  test('desktop (1440x900) 布局正确且无错误', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    await page.waitForTimeout(2000)

    // Map visible
    await expect(page.locator('.map-main, .map-container').first()).toBeVisible({ timeout: 10000 })

    // Sidebar visible on desktop
    const sidebar = page.locator('.map-sidebar')
    await expect(sidebar).toBeVisible({ timeout: 5000 })

    // Body fits viewport
    const bodyWidth = await page.evaluate(() => document.body.scrollWidth)
    expect(bodyWidth).toBeLessThanOrEqual(1450)

    expect(PAGE_ERRORS.length).toBe(0)
    expect(CONSOLE_ERRORS.filter(e => !e.includes('favicon')).length).toBe(0)
  })

  test('tablet (768x1024) 布局正确且无横向溢出', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 })
    await page.goto('/')
    await page.waitForTimeout(2000)

    await expect(page.locator('.map-main, .map-container').first()).toBeVisible({ timeout: 10000 })

    const bodyWidth = await page.evaluate(() => document.body.scrollWidth)
    expect(bodyWidth).toBeLessThanOrEqual(778)

    expect(PAGE_ERRORS.length).toBe(0)
  })

  test('mobile (390x844) 布局正确且无横向溢出', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/')
    await page.waitForTimeout(2000)

    await expect(page.locator('.map-main, .map-container').first()).toBeVisible({ timeout: 10000 })

    // Search should be available
    const searchInput = page.locator('.search-input').first()
    const hasSearch = await searchInput.isVisible().catch(() => false)
    expect(hasSearch).toBe(true)

    const bodyWidth = await page.evaluate(() => document.body.scrollWidth)
    expect(bodyWidth).toBeLessThanOrEqual(400)

    expect(PAGE_ERRORS.length).toBe(0)
    expect(CONSOLE_ERRORS.filter(e => !e.includes('favicon')).length).toBe(0)
  })

  test('mobile 搜索可输入文字', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/')

    const searchInput = page.locator('.search-input').first()
    await expect(searchInput).toBeVisible({ timeout: 5000 })

    await searchInput.fill('黄鹤楼')
    await expect(searchInput).toHaveValue('黄鹤楼')

    // No console errors
    expect(CONSOLE_ERRORS.filter(e => !e.includes('favicon')).length).toBe(0)
  })

  test('mobile (390x844) 地图可见且无横向溢出', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/')

    // Map should be visible
    await expect(page.locator('.map-main, .map-container').first()).toBeVisible({ timeout: 10000 })

    const bodyWidth = await page.evaluate(() => document.body.scrollWidth)
    expect(bodyWidth).toBeLessThanOrEqual(400)

    expect(PAGE_ERRORS.length).toBe(0)
  })
})
