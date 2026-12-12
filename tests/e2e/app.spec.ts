import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { expect, test } from '@playwright/test'

const fixture = (name: string): string =>
  readFileSync(resolve(process.cwd(), 'tests/fixtures/logs', `${name}.txt`), 'utf8')

test('renders pasted log and switches between preview and code', async ({ page }) => {
  await page.goto('/')
  await page.fill('#logContent', fixture('oliva'))
  await page.getByRole('button', { name: '重新染色' }).click()

  const preview = page.locator('.log-preview')
  await expect(preview.getByText('大家好，开团了。')).toBeVisible()
  await expect(preview.getByText('场外吐槽')).toHaveCount(0)
  await expect(page.locator('.log-code')).toHaveCount(0)

  await page.getByRole('tab', { name: '论坛代码' }).click()
  await expect(page.locator('.output-view:not(.is-hidden) .log-code')).toContainText(
    '[color=#0080ff]<张三> 大家好，开团了。',
  )
  await expect(page.locator('.log-code')).toHaveCount(1)

  await page.getByRole('tab', { name: '预览染色' }).click()
  await expect(preview.getByText('大家好，开团了。')).toBeVisible()
})

test('option switches and player visibility affect the preview', async ({ page }) => {
  await page.goto('/')
  await page.fill('#logContent', fixture('oliva'))
  await page.getByRole('button', { name: '重新染色' }).click()

  const preview = page.locator('.log-preview')

  await page.getByLabel('场外发言').check()
  await page.getByLabel('骰指令').check()
  await page.getByRole('button', { name: '重新染色' }).click()

  await expect(preview.getByText('场外吐槽')).toBeVisible()
  await expect(preview.getByText('.ra 力量')).toBeVisible()

  await page.getByLabel('显示玩家 张三').uncheck()
  await expect(page.locator('.log-row').filter({ hasText: '<张三>' }).first()).toBeHidden()
})

test('hovers a row and deletes it', async ({ page }) => {
  await page.goto('/')
  await page.fill('#logContent', fixture('oliva'))
  await page.getByRole('button', { name: '重新染色' }).click()

  const preview = page.locator('.log-preview')
  const row = preview.locator('.log-row').filter({ hasText: '大家好，开团了。' }).first()

  await row.hover()
  await row.getByRole('button', { name: '删除本行' }).click()
  await expect(preview.getByText('大家好，开团了。')).toHaveCount(0)
})

test('F9 toggles immersive mode', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.app-controls')).toBeVisible()

  await page.keyboard.press('F9')
  await expect(page.locator('.app-controls')).toHaveCount(0)

  await page.keyboard.press('F9')
  await expect(page.locator('.app-controls')).toBeVisible()
})

test('exports the raw log as txt', async ({ page }) => {
  await page.goto('/')
  await page.fill('#logContent', fixture('oliva'))

  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: '下载原始文件' }).click()
  const download = await downloadPromise

  expect(download.suggestedFilename()).toBe('跑团日志.txt')
  const path = await download.path()
  expect(readFileSync(path, 'utf8')).toBe(fixture('oliva'))
})

test('exports a Word-compatible doc', async ({ page }) => {
  await page.goto('/')
  await page.fill('#logContent', fixture('oliva'))
  await page.getByRole('button', { name: '重新染色' }).click()
  await expect(page.locator('.log-preview').getByText('大家好，开团了。')).toBeVisible()

  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: '下载 DOC' }).click()
  const download = await downloadPromise

  expect(download.suggestedFilename()).toBe('跑团日志.doc')
  const path = await download.path()
  const content = readFileSync(path, 'utf8')

  expect(content).toContain('Mime-Version: 1.0')
  expect(content).toContain('张三')
  expect(content).not.toMatch(/color:\s*(#fff(?:fff)?|white)\b/i)
  expect(content).toMatch(/visibility:\s*hidden/i)
})

test('copies BBCode to the clipboard', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/')
  await page.fill('#logContent', fixture('oliva'))
  await page.getByRole('button', { name: '重新染色' }).click()

  await page.getByRole('tab', { name: '论坛代码' }).click()
  await page.getByRole('button', { name: '复制结果' }).click()

  const clipboard = await page.evaluate(() => navigator.clipboard.readText())
  expect(clipboard).toContain('[color=#0080ff]<张三> 大家好，开团了。')
})

test('copies echo workshop RGL text', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/')
  await page.fill(
    '#logContent',
    [
      '张三(10001) 12:00:00',
      '大家好。',
      '张三(10001) 12:01:00',
      '[张三]进行技能[侦查:50]检定: 1D100=21/50 困难成功',
    ].join('\n'),
  )
  await page.getByRole('button', { name: '重新染色' }).click()

  const voiceMark = page.getByRole('checkbox', { name: '添加语音合成标记' })
  await expect(voiceMark).toHaveCount(0)

  await page.getByRole('tab', { name: '回声工坊' }).click()
  const code = page.locator('.output-view:not(.is-hidden) .log-code')
  await expect(voiceMark).toBeVisible()
  await expect(voiceMark).toBeChecked()
  await expect(code).toContainText('{*}')
  await expect(code).toContainText('<dice>:(张三-侦查,100,50,21)')
  await expect(code).toContainText('[张三]:[张三]进行技能[侦查:50]检定')

  await voiceMark.uncheck()
  await expect(code).not.toContainText('{*}')
  await voiceMark.check()

  await page.getByRole('button', { name: '复制结果' }).click()
  const clipboard = await page.evaluate(() => navigator.clipboard.readText())
  expect(clipboard).toContain('{*}')
  expect(clipboard).toContain('<dice>:(张三-侦查,100,50,21)')
})

test('page scrollbar reveals near the edge or while scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 500 })
  await page.goto('/')
  await page.waitForTimeout(200)

  const html = page.locator('html')
  const thumb = page.locator('.page-scrollbar-thumb')
  await expect(html).not.toHaveClass(/is-near/)
  await expect(html).not.toHaveClass(/is-scrolling/)
  await expect(thumb).toHaveCount(1)

  const contentWidth = await page.evaluate(() => document.documentElement.clientWidth)

  await page.mouse.move(1270, 250)
  await expect(html).toHaveClass(/is-near/)
  await expect(thumb).toHaveCSS('opacity', '1')

  const contentWidthAfter = await page.evaluate(() => document.documentElement.clientWidth)
  expect(contentWidthAfter).toBe(contentWidth)
  expect(await page.evaluate(() => window.innerWidth - document.documentElement.clientWidth)).toBe(
    0,
  )

  await page.mouse.move(200, 250)
  await expect(html).not.toHaveClass(/is-near/)
  await expect(thumb).toHaveCSS('opacity', '0')

  await page.evaluate(() => window.dispatchEvent(new Event('scroll')))
  await expect(html).toHaveClass(/is-scrolling/)
  await expect(thumb).toHaveCSS('opacity', '1')
  await expect(html).not.toHaveClass(/is-scrolling/, { timeout: 2000 })
  await expect(thumb).toHaveCSS('opacity', '0', { timeout: 2000 })
})

test('toggles between light and dark themes', async ({ page }) => {
  await page.goto('/')
  const html = page.locator('html')
  const toggle = page.getByRole('button', { name: /切换到(亮色|暗色)模式/ })

  const initial = (await html.getAttribute('data-theme')) ?? 'light'
  expect(initial === 'dark' || initial === 'light').toBe(true)

  await toggle.click()
  await expect(html).toHaveAttribute('data-theme', initial === 'dark' ? 'light' : 'dark')

  await toggle.click()
  await expect(html).toHaveAttribute('data-theme', initial)
})

test('dark preview uses a dark surface and export buttons align', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 })
  await page.goto('/')

  const html = page.locator('html')
  if ((await html.getAttribute('data-theme')) !== 'dark') {
    await page.getByRole('button', { name: /切换到(亮色|暗色)模式/ }).click()
  }
  await expect(html).toHaveAttribute('data-theme', 'dark')

  const background = await page
    .locator('.output-panel')
    .evaluate((element) => getComputedStyle(element).backgroundColor)
  expect(background).not.toBe('rgb(247, 252, 255)')
  expect(background).not.toBe('rgb(255, 255, 255)')

  const widths = await page
    .locator('.export-bar .app-button')
    .evaluateAll((elements) => elements.map((element) => element.getBoundingClientRect().width))
  expect(widths).toHaveLength(4)
  expect(Math.max(...widths) - Math.min(...widths)).toBeLessThan(1)
})

test('opens and closes the about dialog', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: '关于', exact: true }).click()

  const dialog = page.getByRole('dialog', { name: '关于 青果跑团记录着色器' })
  await expect(dialog).toBeVisible()
  await expect(dialog).toContainText('2.0.0')
  await expect(dialog).toContainText('AGPL-3.0')

  await dialog.getByRole('button', { name: '关闭' }).click()
  await expect(dialog).toBeHidden()
})
