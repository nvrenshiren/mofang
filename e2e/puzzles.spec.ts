import { test, expect, type Page } from 'playwright/test'
import type { Stage } from '../web/src/render/Stage'
import { PUZZLES } from '../web/src/domain/puzzles/registry'

type GameWindow = Window & { cubelab: { stage: Stage } }

async function waitForScene(page: Page, after = 0) {
  await page.waitForFunction(previousFrame => {
    const stage = (window as unknown as GameWindow).cubelab?.stage
    if (!stage?.mark.image) return false
    const { renderer } = stage
    return !renderer.getContext().isContextLost() && renderer.info.render.frame > previousFrame &&
      renderer.info.render.calls > 0
  }, after)
}

test('在同一舞台切换各阶，打乱后可重置', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text())
  })
  await page.goto('./')
  await waitForScene(page)
  const selector = page.getByLabel('魔方阶数')
  for (const puzzle of PUZZLES) {
    if (await selector.inputValue() === puzzle.id) continue
    const frame = await page.evaluate(() => (window as unknown as GameWindow).cubelab.stage.renderer.info.render.frame)
    await selector.selectOption(puzzle.id)
    await expect(page.getByLabel(puzzle.displayName + ' 魔方舞台')).toBeVisible()
    await waitForScene(page, frame)
  }
  await page.locator('[data-role="scramble"]').click()
  await expect(page.getByText('未还原', { exact: true })).toBeVisible()
  await expect(page.getByText('当前打乱')).toBeVisible()
  await page.locator('[data-role="reset"]').click()
  await expect(page.getByText('已还原', { exact: true })).toBeVisible()
  await expect(page.getByText('当前打乱')).toBeHidden()
  expect(errors).toEqual([])
})

test('WebGL 上下文恢复后保留透明舞台和可见的魔方', async ({ page }) => {
  await page.goto('./')
  await waitForScene(page)
  await page.evaluate(async () => {
    const { stage } = (window as unknown as GameWindow).cubelab
    const { renderer } = stage
    const canvas = renderer.domElement
    const lost = new Promise(resolve => canvas.addEventListener('webglcontextlost', resolve, { once: true }))
    renderer.forceContextLoss()
    await lost
    // 等浏览器完成丢失事件的默认处理后再请求恢复。
    await new Promise(requestAnimationFrame)
    const restored = new Promise(resolve => canvas.addEventListener('webglcontextrestored', resolve, { once: true }))
    renderer.forceContextRestore()
    await restored
  })
  await waitForScene(page)
  await page.getByLabel('魔方阶数').selectOption('5x5')
  const alpha = await page.evaluate(async () => {
    const { stage } = (window as unknown as GameWindow).cubelab
    const gl = stage.renderer.getContext()
    function sample(x: number, y: number) {
      const pixel = new Uint8Array(4)
      gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
      return pixel[3]
    }
    stage.invalidate()
    return new Promise(resolve => requestAnimationFrame(() => resolve({
      corner: sample(0, 0),
      center: sample(gl.drawingBufferWidth / 2, gl.drawingBufferHeight / 2),
    })))
  })
  expect(alpha).toEqual({ corner: 0, center: 255 })
})
