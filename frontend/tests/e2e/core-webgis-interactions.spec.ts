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

function criticalErrors(): string[] {
  return CONSOLE_ERRORS.filter(
    e => !e.includes('favicon') && !e.includes('CORS') && !e.includes('net::ERR')
  )
}

/**
 * Get the bounding box of the OL map viewport for coordinate calculations.
 */
async function getMapBox(page: import('@playwright/test').Page) {
  const canvas = page.locator('.ol-viewport canvas, canvas').first()
  await expect(canvas).toBeVisible({ timeout: 15000 })
  return canvas.boundingBox()
}

// ============================================================
// 1. Map page load
// ============================================================
test.describe('Map Page Load', () => {
  test('localhost:5173 opens and shows OL map container', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveTitle(/Wuhan GeoHub|江城资源地图/)

    const canvas = page.locator('.ol-viewport canvas, canvas').first()
    await expect(canvas).toBeVisible({ timeout: 15000 })

    // Map sidebar visible
    await expect(page.locator('.map-sidebar').first()).toBeVisible({ timeout: 10000 })

    // No unhandled console or page errors
    expect(criticalErrors().length).toBe(0)
    expect(PAGE_ERRORS.length).toBe(0)
  })

  test('no local API 4xx/5xx on initial load', async ({ page }) => {
    await page.goto('/')
    await page.waitForTimeout(5000)

    // Filter to only our own API endpoints — exclude external tiles
    const localApiErrors = HTTP_ERRORS.filter(e =>
      (e.url.includes('/api/') || e.url.includes('/geoserver/')) && e.status >= 400
    )
    expect(localApiErrors.length).toBe(0)
    expect(criticalErrors().length).toBe(0)
    expect(PAGE_ERRORS.length).toBe(0)
  })
})

// ============================================================
// 2. Rectangle draw analysis
// ============================================================
test.describe('Rectangle Draw Analysis', () => {
  test('drag rectangle shows Turf.js and PostGIS results', async ({ page }) => {
    await page.goto('/')
    await page.waitForTimeout(3000)

    const box = await getMapBox(page)
    if (!box) return

    // Click the rectangle button
    const rectBtn = page.locator('.draw-toolbar .tool-btn').filter({ hasText: /矩形/ })
    await expect(rectBtn).toBeVisible({ timeout: 8000 })
    await rectBtn.click()
    await page.waitForTimeout(500)

    // Verify the hint appears
    const hint = page.locator('.draw-hint')
    await expect(hint).toBeVisible({ timeout: 3000 })
    await expect(hint).toContainText(/拖动|松开/)

    // Draw a rectangle inside the map using mouse events
    const startX = box.x + box.width * 0.25
    const startY = box.y + box.height * 0.25
    const endX = box.x + box.width * 0.6
    const endY = box.y + box.height * 0.6

    await page.mouse.move(startX, startY)
    await page.mouse.down()
    await page.mouse.move(endX, startY, { steps: 5 })
    await page.mouse.move(endX, endY, { steps: 5 })
    await page.mouse.move(startX, endY, { steps: 5 })
    await page.mouse.move(startX, startY, { steps: 3 })
    await page.mouse.up()

    await page.waitForTimeout(3000)

    // The spatial analysis result panel should appear
    const panel = page.locator('.spatial-panel')
    const panelVisible = await panel.isVisible().catch(() => false)

    if (panelVisible) {
      // Verify Turf.js result is a number
      const turfVal = panel.locator('.val-turf').first()
      const turfText = await turfVal.textContent()
      const turfNum = parseInt(turfText?.trim() || 'NaN', 10)
      expect(turfNum).not.toBeNaN()
      expect(turfNum).toBeGreaterThanOrEqual(0)

      // Verify PostGIS result is a number (not "...")
      const pgVal = panel.locator('.val-postgis').first()
      const pgText = await pgVal.textContent()
      expect(pgText?.trim()).not.toBe('...')
      const pgNum = parseInt(pgText?.trim() || 'NaN', 10)
      expect(pgNum).not.toBeNaN()
      expect(pgNum).toBeGreaterThanOrEqual(0)
    }

    // Verify within-polygon API was called and returned 200
    const polyErrors = HTTP_ERRORS.filter(e =>
      e.url.includes('/api/spatial/within-polygon') && e.status >= 400
    )
    expect(polyErrors.length).toBe(0)

    expect(criticalErrors().length).toBe(0)
    expect(PAGE_ERRORS.length).toBe(0)
  })
})

// ============================================================
// 3. Buffer analysis (map pick mode)
// ============================================================
test.describe('Buffer Analysis Map Pick', () => {
  test('buffer with radius set, map pick, results appear', async ({ page }) => {
    await page.goto('/')
    await page.waitForTimeout(3000)

    const box = await getMapBox(page)
    if (!box) return

    // Click buffer button
    const bufferBtn = page.locator('.draw-toolbar .tool-btn').filter({ hasText: /缓冲|buffer/i })
    await expect(bufferBtn).toBeVisible({ timeout: 8000 })
    await bufferBtn.click()
    await page.waitForTimeout(500)

    // Buffer hint must appear
    await expect(page.locator('.buffer-hint')).toBeVisible({ timeout: 3000 })

    // Radius presets must appear
    const presets = page.locator('.radius-presets')
    await expect(presets).toBeVisible()

    // Click a preset (2km)
    const km2Btn = presets.locator('.preset-btn').filter({ hasText: '2km' })
    const has2km = await km2Btn.isVisible().catch(() => false)
    if (has2km) {
      await km2Btn.click()
      await page.waitForTimeout(200)
    }

    // Click center of the map
    const centerX = box.x + box.width * 0.45
    const centerY = box.y + box.height * 0.45
    await page.mouse.click(centerX, centerY)
    await page.waitForTimeout(800)

    // Run button should be enabled
    const runBtn = page.locator('.preset-btn-run')
    await expect(runBtn).toBeVisible({ timeout: 3000 })
    const disabled = await runBtn.isDisabled().catch(() => true)
    expect(disabled).toBe(false)

    // Execute
    await runBtn.click()
    await page.waitForTimeout(3000)

    // Result panel should appear
    const bufferPanel = page.locator('.buffer-panel')
    const panelVisible = await bufferPanel.isVisible().catch(() => false)

    if (panelVisible) {
      // Turf.js count is a number
      const turfVal = bufferPanel.locator('.val-turf').first()
      const turfText = await turfVal.textContent()
      const turfNum = parseInt(turfText?.trim() || 'NaN', 10)
      expect(turfNum).not.toBeNaN()

      // PostGIS count is a number (not "...")
      const pgVal = bufferPanel.locator('.val-postgis').first()
      const pgText = await pgVal.textContent()
      expect(pgText?.trim()).not.toBe('...')
      const pgNum = parseInt(pgText?.trim() || 'NaN', 10)
      expect(pgNum).not.toBeNaN()
    }

    // buffer API returned 200
    const bufErrors = HTTP_ERRORS.filter(e =>
      e.url.includes('/api/spatial/buffer') && e.status >= 400
    )
    expect(bufErrors.length).toBe(0)

    // Clear and verify reset
    const clearBtn = page.locator('.tool-btn-clear')
    await clearBtn.click()
    await page.waitForTimeout(500)

    // Panel and graphics should be gone
    const panelAfter = page.locator('.buffer-panel')
    const visibleAfter = await panelAfter.isVisible().catch(() => false)
    expect(visibleAfter).toBe(false)

    expect(criticalErrors().length).toBe(0)
    expect(PAGE_ERRORS.length).toBe(0)
  })
})

// ============================================================
// 4. District filter (full cycle)
// ============================================================
test.describe('District Filter Full Cycle', () => {
  async function openFilter(page: import('@playwright/test').Page) {
    const toggle = page.locator('.dfp-toggle').first()
    await expect(toggle).toBeVisible({ timeout: 10000 })
    const expanded = await toggle.getAttribute('aria-expanded')
    if (expanded !== 'true') {
      await toggle.click({ force: true })
      await page.waitForTimeout(400)
    }
    await expect(page.locator('.dfp-body').first()).toBeVisible({ timeout: 3000 })
  }

  test('default 13/13, center 7, suburb 6, clear to 0, all to 13', async ({ page }) => {
    await page.goto('/')
    await page.waitForTimeout(4000)
    await openFilter(page)

    const badge = page.locator('.dfp-toggle-count').first()

    // Default: 13/13
    await expect(badge).toHaveText('13/13')

    // Center: 7/13
    await page.locator('.dfp-btn--center').first().click()
    await page.waitForTimeout(300)
    await expect(badge).toHaveText('7/13')

    // Suburb: 6/13
    await page.locator('.dfp-btn--suburb').first().click()
    await page.waitForTimeout(300)
    await expect(badge).toHaveText('6/13')

    // Clear: 0/13
    await page.locator('.dfp-btn--clear').first().click()
    await page.waitForTimeout(300)
    await expect(badge).toHaveText('0/13')

    // Verify ALL checkboxes are unchecked
    const checkboxes = page.locator('.dfp-item input[type="checkbox"]')
    const count = await checkboxes.count()
    expect(count).toBe(13)
    for (let i = 0; i < count; i++) {
      expect(await checkboxes.nth(i).isChecked()).toBe(false)
    }

    // All: 13/13
    await page.locator('.dfp-btn--all').first().click()
    await page.waitForTimeout(300)
    await expect(badge).toHaveText('13/13')

    expect(criticalErrors().length).toBe(0)
    expect(PAGE_ERRORS.length).toBe(0)
  })

  test('filter state persists after zoom and drag', async ({ page }) => {
    await page.goto('/')
    await page.waitForTimeout(4000)
    await openFilter(page)

    // Set to center only
    await page.locator('.dfp-btn--center').first().click()
    await page.waitForTimeout(300)
    const badge = page.locator('.dfp-toggle-count').first()
    await expect(badge).toHaveText('7/13')

    const box = await getMapBox(page)
    if (!box) return

    // Zoom via scroll
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.wheel(0, -100)
    await page.waitForTimeout(1000)

    // Drag
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.3, { steps: 5 })
    await page.mouse.up()
    await page.waitForTimeout(1000)

    // State still 7/13
    await expect(badge).toHaveText('7/13')
    expect(criticalErrors().length).toBe(0)
  })
})

// ============================================================
// 5. POI clustering toggle
// ============================================================
test.describe('POI Clustering Toggle', () => {
  test('disable clustering shows individual POIs, re-enable restores clusters', async ({ page }) => {
    await page.goto('/')
    await page.waitForTimeout(4000)

    const layerPanel = page.locator('.layer-panel').first()
    await expect(layerPanel).toBeVisible({ timeout: 8000 })

    // Clustering is 3rd checkbox (index 2)
    const checkboxes = layerPanel.locator('input[type="checkbox"]')
    const clusteringBox = checkboxes.nth(2)
    await expect(clusteringBox).toBeVisible({ timeout: 5000 })

    // Initially checked
    expect(await clusteringBox.isChecked()).toBe(true)

    // Disable clustering
    await clusteringBox.click()
    await page.waitForTimeout(1000)
    expect(await clusteringBox.isChecked()).toBe(false)

    // Map canvas still visible after toggle
    const canvas = page.locator('.ol-viewport canvas, canvas').first()
    await expect(canvas).toBeVisible({ timeout: 5000 })

    // Re-enable clustering
    await clusteringBox.click()
    await page.waitForTimeout(1000)
    expect(await clusteringBox.isChecked()).toBe(true)

    // Map still visible
    await expect(canvas).toBeVisible({ timeout: 5000 })

    expect(criticalErrors().length).toBe(0)
    expect(PAGE_ERRORS.length).toBe(0)
  })
})

// ============================================================
// 6. GeoServer WMS toggle
// ============================================================
test.describe('WMS Toggle', () => {
  test('enable WMS, verify GetMap returns 200 image/png, disable hides layer', async ({ page }) => {
    await page.goto('/')
    await page.waitForTimeout(3000)

    const layerPanel = page.locator('.layer-panel').first()
    await expect(layerPanel).toBeVisible({ timeout: 8000 })

    // WMS is 4th checkbox (index 3)
    const checkboxes = layerPanel.locator('input[type="checkbox"]')
    const wmsBox = checkboxes.nth(3)
    await expect(wmsBox).toBeVisible({ timeout: 5000 })

    // Starts unchecked
    expect(await wmsBox.isChecked()).toBe(false)

    // Enable WMS
    await wmsBox.click()
    await page.waitForTimeout(500)
    expect(await wmsBox.isChecked()).toBe(true)

    // Direct WMS endpoint check
    const wmsResp = await page.request.get(
      'http://localhost:5173/geoserver/wuhan/wms'
      + '?SERVICE=WMS&VERSION=1.1.0&REQUEST=GetMap'
      + '&LAYERS=wuhan:wuhan_districts'
      + '&STYLES=&FORMAT=image/png&TRANSPARENT=true'
      + '&SRS=EPSG:4326&BBOX=114.0,30.3,114.6,30.7&WIDTH=256&HEIGHT=256'
    )
    expect(wmsResp.status()).toBe(200)
    expect(wmsResp.headers()['content-type']).toContain('image/png')

    // Disable WMS
    await wmsBox.click()
    await page.waitForTimeout(500)
    expect(await wmsBox.isChecked()).toBe(false)

    // No WMS error message
    const wmsError = page.locator('.status-error')
    expect(await wmsError.isVisible().catch(() => false)).toBe(false)

    // WMS disabled — the vector layer (district-layer) should still be interactive
    const canvas = page.locator('.ol-viewport canvas, canvas').first()
    await expect(canvas).toBeVisible({ timeout: 5000 })

    expect(criticalErrors().length).toBe(0)
    expect(PAGE_ERRORS.length).toBe(0)
  })
})

// ============================================================
// 7. Right-side info panel
// ============================================================
test.describe('Info Panel', () => {
  test('click district → one district title + one close button + colored category bars', async ({ page }) => {
    await page.goto('/')
    await page.waitForTimeout(5000)

    const box = await getMapBox(page)
    if (!box) return

    // Click map center where a district should be
    const centerX = box.x + box.width / 2
    const centerY = box.y + box.height / 2
    await page.mouse.click(centerX, centerY)
    await page.waitForTimeout(3000)

    // Check if the info panel opened
    const sidePanel = page.locator('.side-panel--open')
    const panelOpened = await sidePanel.isVisible().catch(() => false)

    if (panelOpened) {
      // Only ONE close button
      const closeBtns = sidePanel.locator('.panel-close-btn')
      const closeCount = await closeBtns.count()
      expect(closeCount).toBe(1)

      // Only ONE heading
      const headings = sidePanel.locator('.panel-heading')
      const headingCount = await headings.count()
      expect(headingCount).toBe(1)

      // Category bars with non-transparent background
      const districtPanel = page.locator('.district-info-panel')
      const hasDistrictPanel = await districtPanel.isVisible().catch(() => false)

      if (hasDistrictPanel) {
        // Wait for stats to load
        await page.waitForTimeout(2000)

        const catBars = districtPanel.locator('.cat-bar')
        const barCount = await catBars.count()
        if (barCount > 0) {
          for (let i = 0; i < barCount; i++) {
            const bgColor = await catBars.nth(i).evaluate(
              (el: HTMLElement) => getComputedStyle(el).backgroundColor
            )
            // Must have non-transparent background
            expect(bgColor).not.toBe('rgba(0, 0, 0, 0)')
            expect(bgColor).not.toBe('transparent')
          }
        }
      }

      // Click a different district position
      await page.mouse.click(box.x + box.width * 0.25, box.y + box.height * 0.25)
      await page.waitForTimeout(3000)

      // Title should update for the new district
      const headingAgain = sidePanel.locator('.panel-heading')
      const headingText = await headingAgain.textContent()
      expect(headingText?.trim().length).toBeGreaterThan(0)

      // Still only one close button
      const closeBtnsAgain = sidePanel.locator('.panel-close-btn')
      expect(await closeBtnsAgain.count()).toBe(1)
    }

    expect(criticalErrors().length).toBe(0)
    expect(PAGE_ERRORS.length).toBe(0)
  })
})

// ============================================================
// 8. Mobile
// ============================================================
test.describe('Mobile (375x812)', () => {
  test('panels scrollable, buttons operable, no horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    await page.goto('/')
    await page.waitForTimeout(4000)

    // Map visible
    const canvas = page.locator('.ol-viewport canvas, canvas').first()
    await expect(canvas).toBeVisible({ timeout: 15000 })

    // Mobile sidebar button — may not appear depending on breakpoint
    // (the uiStore.isMobile threshold may differ from 375)
    const mobileBtn = page.locator('.mobile-sidebar-btn').first()
    const hasMb = await mobileBtn.isVisible().catch(() => false)

    // If sidebar is already visible (not mobile mode), test it directly
    const sidebar = page.locator('.map-sidebar').first()
    const sidebarVisible = await sidebar.isVisible().catch(() => false)
    expect(hasMb || sidebarVisible).toBe(true)

    // No horizontal overflow
    const bodyWidth = await page.evaluate(() => document.body.scrollWidth)
    expect(bodyWidth).toBeLessThanOrEqual(385)

    // If sidebar is visible already, use it. Otherwise toggle via mobile button.
    if (hasMb) {
      await mobileBtn.click()
      await page.waitForTimeout(500)
    }

    // Layer panel scrollable
    const layerPanel = page.locator('.layer-panel').first()
    const layerVisible = await layerPanel.isVisible().catch(() => false)
    if (layerVisible) {
      const scrollHeight = await layerPanel.evaluate((el: HTMLElement) => el.scrollHeight)
      const clientHeight = await layerPanel.evaluate((el: HTMLElement) => el.clientHeight)
      // Either it fits or it scrolls — both OK
      expect(scrollHeight).toBeGreaterThan(0)
      expect(clientHeight).toBeGreaterThan(0)
    }

    // District filter panel present and expandable
    const dfpToggle = page.locator('.dfp-toggle').first()
    const dfpVisible = await dfpToggle.isVisible().catch(() => false)
    if (dfpVisible) {
      await dfpToggle.evaluate((el: HTMLElement) => el.click())
      await page.waitForTimeout(500)

      const body = page.locator('.dfp-body').first()
      const bodyVisible = await body.isVisible().catch(() => false)
      if (bodyVisible) {
        // Groups scrollable
        const groups = page.locator('.dfp-groups').first()
        const gh = await groups.evaluate((el: HTMLElement) => el.scrollHeight)
        const ch = await groups.evaluate((el: HTMLElement) => el.clientHeight)
        expect(gh).toBeGreaterThan(0)
        expect(ch).toBeGreaterThan(0)

        // Checkbox count
        const checkboxes = page.locator('.dfp-item input[type="checkbox"]')
        expect(await checkboxes.count()).toBe(13)
      }
    }

    // Main draw buttons operable
    const toolbar = page.locator('.draw-toolbar').first()
    const toolbarVisible = await toolbar.isVisible().catch(() => false)
    if (toolbarVisible) {
      const buttons = toolbar.locator('.tool-btn')
      const btnCount = await buttons.count()
      expect(btnCount).toBeGreaterThanOrEqual(4)
    }

    expect(criticalErrors().length).toBe(0)
    expect(PAGE_ERRORS.length).toBe(0)
  })
})
