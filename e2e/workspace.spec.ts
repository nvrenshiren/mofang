import { test, expect } from 'playwright/test'

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'light' })
  await page.goto('./')
  await expect(page.locator('canvas')).toBeVisible()
})

test('公式校验、逐步撤销、清空记录和重新打乱', async ({ page }) => {
  const input = page.getByRole('textbox', { name: '公式输入' })
  const run = page.getByRole('button', { name: '执行公式' })
  const moves = page.locator('[data-role="entries"] span')
  await input.fill('R ??')
  await expect(input).toHaveAttribute('aria-invalid', 'true')
  await expect(run).toBeDisabled()
  const examples = page.getByRole('button', { name: '选择公式示例' })
  await examples.click()
  await page.keyboard.press('r')
  await expect(moves).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(examples).toBeFocused()
  await expect(input).toHaveValue('R ??')
  await examples.press('ArrowDown')
  await page.getByRole('menuitem', { name: 'Sexy' }).click()
  await expect(input).toHaveValue("R U R' U'")
  await expect(input).toBeFocused()
  await input.press('Control+Enter')
  await expect(moves).toHaveText(['R', 'U', "R'", "U'"])
  await page.getByLabel('撤销', { exact: true }).click()
  await expect(moves).toHaveCount(3)
  await page.getByLabel('重做', { exact: true }).click()
  await expect(moves).toHaveCount(4)
  await page.getByLabel('清空操作记录').click()
  await page.locator('[data-label="B2"]').click()
  await expect(moves).toHaveText(['B2'])
  await page.locator('[data-role="scramble"]').click()
  await expect(page.getByText('当前打乱')).toBeVisible()
  await expect(moves).toHaveCount(0)
})

test('深色主题、反向视角与阶数跨刷新保留，Esc 关闭弹窗不会重置', async ({ page }) => {
  await page.getByLabel('魔方阶数').selectOption('6x6')
  await expect(page.getByRole('button', { name: '中层' })).toHaveCount(0)
  await page.getByRole('button', { name: '三层' }).click()
  await page.locator('[data-label="3Rw"]').click()
  await page.getByLabel('切换到深色主题').click()
  const settings = page.locator('[data-role="settings"]')
  await settings.click()
  await page.getByLabel('显示反向视角').uncheck()
  await page.keyboard.press('Escape')
  await expect(settings).toBeFocused()
  await expect(page.locator('[data-role="entries"] span')).toHaveText(['3Rw'])
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-shadcn-theme', 'dark')
  await expect(page.getByLabel('魔方阶数')).toHaveValue('6x6')
  await expect(page.locator('[data-role="reverse"]')).toBeHidden()
  await page.locator('[data-mode="challenge"]').click()
  await settings.click()
  await expect(page.getByLabel('显示反向视角')).toBeDisabled()
  await page.keyboard.press('Escape')
  await page.locator('[data-mode="training"]').click()
  await expect(page.locator('[data-role="reverse"]')).toBeHidden()
})

test('自由视角可以用方向键调整，专注模式隔离背景并保留魔方状态', async ({ page }) => {
  const camera = () => page.evaluate(() => {
    const { stage } = (window as unknown as { cubelab: { stage: { camera: { position: { x: number } } } } }).cubelab
    return stage.camera.position.x
  })
  await page.locator('[data-mode="free"]').click()
  const before = await camera()
  await page.getByRole('img', { name: /拖动/ }).press('ArrowLeft')
  expect(await camera()).not.toBeCloseTo(before)
  await page.getByLabel('恢复标准视角').click()
  expect(await camera()).toBeCloseTo(before)
  await page.getByLabel('专注模式').click()
  await expect(page.getByRole('navigation')).toHaveCount(0)
  await page.keyboard.press('r')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('navigation')).toBeVisible()
  await expect(page.locator('[data-role="entries"] span')).toHaveText(['R'])
})

test('桌面、平板及窄屏保持可操作的布局', async ({ page }) => {
  for (const [width, height] of [[1440, 900], [1024, 768], [768, 1024], [844, 390], [390, 844], [320, 568]] as const) {
    await page.setViewportSize({ width, height })
    await expect(page.locator('canvas')).toBeInViewport()
    const { right, bottom, overlap } = await page.evaluate(() => {
      const bounds = (selector: string) => document.querySelector(selector)!.getBoundingClientRect()
      const movePanel = bounds('[data-role="wca"]')
      const stage = bounds('canvas')
      return {
        right: document.documentElement.scrollWidth,
        bottom: bounds('[data-role="run"]').bottom,
        overlap: movePanel.left < stage.right && movePanel.top < stage.bottom,
      }
    })
    expect(right).toBe(width)
    expect(overlap).toBe(false)
    if (width >= 768 && height > 520) expect(bottom).toBeLessThanOrEqual(height)
    if (height <= 520) {
      await page.locator('[data-role="run"]').scrollIntoViewIfNeeded()
      await expect(page.locator('canvas')).toBeInViewport({ ratio: 1 })
      await page.evaluate(() => window.scrollTo(0, 0))
    }
  }
})
