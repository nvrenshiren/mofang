import { expect, test, type Page } from 'playwright/test'
import type { Stage } from '../web/src/render/Stage'
import type { AppStore } from '../web/src/store/AppStore'

type GameWindow = Window & { cubelab: { stage: Stage; store: AppStore } }

async function point(page: Page, x: number, y: number, z: number) {
  return page.evaluate(([x, y, z]) => {
    const { camera, container } = (window as unknown as GameWindow).cubelab.stage
    const v = camera.position.clone().set(x, y, z).project(camera)
    const rect = container.getBoundingClientRect()
    return { x: rect.left + (v.x + 1) * rect.width / 2, y: rect.top + (1 - v.y) * rect.height / 2 }
  }, [x, y, z] as const)
}

async function touch(page: Page) {
  const client = await page.context().newCDPSession(page)
  type Finger = { x: number; y: number }
  function send(type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel', ...fingers: Finger[]) {
    return client.send('Input.dispatchTouchEvent', {
      type, touchPoints: fingers.map((p, id) => ({ ...p, id })),
    })
  }
  return {
    send,
    async swipe(p: Finger, dy: number) {
      await send('touchStart', p)
      for (let i = 1; i <= 5; i++) await send('touchMove', { x: p.x, y: p.y + dy * i / 5 })
      await send('touchEnd')
    },
  }
}

test.beforeEach(async ({ page }) => {
  await page.goto('./')
  await page.waitForFunction(() => {
    const stage = (window as unknown as GameWindow).cubelab?.stage
    return stage?.container.style.getPropertyValue('--turn-zone') && stage.renderer.info.render.calls > 0
  })
})

test('鼠标可拖动色块，选择阶数后能直接按键执行宽层、逆转和撤销', async ({ page }) => {
  const entries = page.locator('[data-role="entries"] span')
  await page.getByLabel('魔方阶数').selectOption('6x6')
  await page.keyboard.down('3')
  await page.keyboard.press('Shift+r')
  await page.keyboard.up('3')
  await page.keyboard.press('r')
  await expect(entries).toHaveText(["3Rw'", 'R'])
  await page.keyboard.press('Control+z')
  await expect(page.getByText('未还原', { exact: true })).toBeVisible()
  const p = await point(page, 0.25, 0, 1.5)
  await page.mouse.move(p.x, p.y)
  await page.mouse.down()
  await page.mouse.move(p.x, p.y - 80, { steps: 4 })
  await page.mouse.up()
  await expect(entries).toHaveText(["3Rw'", '3Rw'])
  await expect(page.getByText('已还原', { exact: true })).toBeVisible()
})

test.describe('触屏', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } })

  test('跟手预览、系统取消、轻触、反转和魔方外滚动', async ({ page }) => {
    const { send, swipe } = await touch(page)
    const entries = page.locator('[data-role="entries"] span')
    const start = await point(page, 1, 0, 1.5)
    const angle = () => page.evaluate(() =>
      (window as unknown as GameWindow).cubelab.stage.cubeRoot.children[0]!.children[0]!.quaternion.x)
    await send('touchStart', start)
    await send('touchMove', { x: start.x, y: start.y - 44 })
    await expect.poll(angle).toBeLessThan(-0.1)
    await expect(entries).toHaveCount(0)
    await send('touchCancel')
    await expect.poll(angle).toBeCloseTo(0)
    await swipe(start, 10)
    await expect(entries).toHaveCount(0)
    await swipe(start, -60)
    await expect(page.getByText('未还原', { exact: true })).toBeVisible()
    await swipe(start, 60)
    await expect(entries).toHaveText(['R', "R'"])
    await expect(page.getByText('已还原', { exact: true })).toBeVisible()
    expect(await page.evaluate(() => window.scrollY)).toBe(0)
    await swipe({ x: 45, y: 325 }, -85)
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(20)
    await expect(entries).toHaveCount(2)
  })

  test('自由视角在空白处转动，双指缩放不提交转层', async ({ page }) => {
    const { send } = await touch(page)
    await page.locator('[data-mode=free]').tap()
    const camera = () => page.evaluate(() => {
      const { position } = (window as unknown as GameWindow).cubelab.stage.camera
      return { x: position.x, r: position.length() }
    })
    const before = await camera()
    await send('touchStart', { x: 40, y: 232 })
    await send('touchMove', { x: 125, y: 252 })
    await send('touchEnd')
    await expect.poll(async () => (await camera()).x).toBeLessThan(before.x - 1)
    await send('touchStart', { x: 175, y: 310 }, { x: 210, y: 310 })
    await send('touchMove', { x: 125, y: 310 }, { x: 275, y: 310 })
    await send('touchEnd')
    await expect.poll(async () => (await camera()).r).toBeLessThan(before.r)
    await expect(page.locator('[data-role="entries"] span')).toHaveCount(0)
  })

  test('四阶挑战观察时锁定，提前计时后可用双层键还原', async ({ page }) => {
    const { swipe } = await touch(page)
    await page.getByLabel('魔方阶数').selectOption('4x4')
    await page.locator('[data-mode=challenge]').tap()
    await page.evaluate(() => {
      const { puzzle } = (window as unknown as GameWindow).cubelab.store
      puzzle.generateScramble = () => puzzle.parse('Rw')
    })
    await page.locator('[data-role=start]').tap()
    await expect(page.getByText('观察倒计时')).toBeVisible()
    await expect(page.getByLabel('魔方阶数')).toBeDisabled()
    await expect(page.locator('[data-role="wca"]')).toBeHidden()
    await expect(page.locator('[data-role="reverse"]')).toBeHidden()
    await expect(page.getByText('当前打乱')).toBeHidden()
    await page.keyboard.press('r')
    await swipe(await point(page, 0.375, 0, 1.5), -60)
    await expect(page.locator('[data-role="entries"] span')).toHaveCount(0)
    await page.getByRole('button', { name: '开始计时' }).click()
    await expect(page.getByText('正在计时')).toBeVisible()
    const keypad = page.getByRole('group', { name: '挑战转动键' })
    await keypad.getByText('双层').tap()
    await expect(keypad.getByText('双层')).toHaveAttribute('aria-pressed', 'true')
    await keypad.getByText('逆时针').tap()
    await keypad.getByText("Rw'", { exact: true }).tap()
    await expect(page.getByText('还原完成')).toBeVisible()
    await expect(page.getByText('当前打乱')).toBeVisible()
    await expect(page.locator('[data-role="best"]')).not.toHaveText('—')
    await page.getByLabel('第 1 局罚时').selectOption('dnf')
    await page.getByLabel('魔方阶数').selectOption('2x2')
    await expect(page.getByText('还没有挑战记录')).toBeVisible()
    await page.getByLabel('魔方阶数').selectOption('4x4')
    await page.reload()
    await expect(page.getByLabel('第 1 局罚时')).toHaveValue('dnf')
    await expect(page.locator('[data-role="best"]')).toHaveText('—')
  })

  test('小屏专注模式保留转动键，横屏滚动时魔方和主操作仍在屏内', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    await page.getByLabel('专注模式').tap()
    const keys = page.getByRole('group', { name: '专注转动键' })
    await expect(keys).toBeInViewport({ ratio: 1 })
    await keys.getByText('R', { exact: true }).tap()
    await expect(page.getByText('未还原', { exact: true })).toBeVisible()
    await page.getByLabel('退出专注模式').tap()
    for (const [width, height] of [[568, 320], [667, 375], [844, 390]] as const) {
      await page.setViewportSize({ width, height })
      await page.locator('[data-role="run"]').scrollIntoViewIfNeeded()
      await expect(page.locator('canvas')).toBeInViewport({ ratio: 1 })
      await expect(page.locator('[data-role="scramble"]')).toBeInViewport({ ratio: 1 })
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    }
  })
})
