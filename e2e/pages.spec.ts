import { expect, test } from 'playwright/test'

test('Pages 在仓库子路径独立运行，保留原有阶数与挑战成绩', async ({ page, baseURL }) => {
  if (!baseURL) throw new Error('Pages 测试需要配置 baseURL')
  const unexpected: string[] = []
  await page.route('**/*', route => {
    const request = route.request()
    if (request.url().startsWith(baseURL) && !['fetch', 'xhr'].includes(request.resourceType())) {
      return route.continue()
    }
    unexpected.push(request.url())
    return route.abort()
  })

  await page.addInitScript(() => {
    if (localStorage.getItem('cubelab.v1')) return
    localStorage.setItem('cubelab.v1', JSON.stringify({ mode: 'training', puzzleId: '4x4' }))
    localStorage.setItem('cubelab.times.4x4.v1', JSON.stringify({
      records: [{ ms: 12000, scramble: [], solveMoves: [], at: 1700000000000, penalty: 'plus2' }],
    }))
  })
  await page.goto('./')
  await expect(page).toHaveURL(baseURL)
  await expect(page.getByLabel('魔方阶数')).toHaveValue('4x4')
  await page.locator('[data-role="settings"]').click()
  await expect(page.getByLabel('显示反向视角')).toBeVisible()
  await expect(page.getByRole('region', { name: '逐科账号' })).toHaveCount(0)
  await page.keyboard.press('Escape')

  await page.locator('[data-mode="challenge"]').click()
  const result = page.locator('[data-role="recent"] strong')
  await expect(result).toHaveText('14.00')
  await page.getByLabel('第 1 局罚时').selectOption('ok')
  await page.reload()
  await expect(result).toHaveText('12.00')
  expect(unexpected).toEqual([])
})
