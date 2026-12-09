import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)))
const fixturesDir = path.join(root, 'tests', 'fixtures', 'logs')
const goldenDir = path.join(root, 'tests', 'golden')
const port = 4174

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
}

// 旧版页面会把 http 强制跳转到 https；本地抓取时只在响应中移除这段跳转，
// legacy/index.html 原件保持不变。
const legacyHtml = fs
  .readFileSync(path.join(root, 'legacy', 'index.html'), 'utf8')
  .replace(
    /if \(window\.location\.protocol == "http:"\)\{[\s\S]*?\n\}/,
    '/* golden capture: http→https redirect disabled */',
  )

const server = http.createServer((request, response) => {
  const { pathname } = new URL(request.url ?? '/', 'http://127.0.0.1')
  const relativePath = decodeURIComponent(pathname === '/' ? '/legacy/index.html' : pathname)
  const filePath = path.join(root, relativePath)

  if (!filePath.startsWith(root)) {
    response.writeHead(403)
    response.end('forbidden')
    return
  }

  if (relativePath === '/legacy/index.html') {
    response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
    response.end(legacyHtml)
    return
  }

  fs.readFile(filePath, (error, data) => {
    if (error) {
      response.writeHead(404)
      response.end('not found')
      return
    }

    response.writeHead(200, {
      'content-type': mimeTypes[path.extname(filePath)] ?? 'application/octet-stream',
    })
    response.end(data)
  })
})

await new Promise((resolve) => server.listen(port, '127.0.0.1', resolve))
fs.mkdirSync(goldenDir, { recursive: true })

const browser = await chromium.launch()
const page = await browser.newPage()
const fixtureFiles = fs
  .readdirSync(fixturesDir)
  .filter((file) => file.endsWith('.txt'))
  .sort()

for (const file of fixtureFiles) {
  const name = path.basename(file, '.txt')
  const logText = fs.readFileSync(path.join(fixturesDir, file), 'utf8')

  await page.goto(`http://127.0.0.1:${port}/legacy/index.html`)
  await page.evaluate(() => localStorage.clear())
  await page.reload()

  await page.fill('#logContent', logText)
  await page.click('#startRenderingButton')
  await page.waitForFunction(
    () => {
      const view = document.querySelector('#div_log_view')
      return Boolean(view && view.children.length > 0)
    },
    { timeout: 15_000 },
  )

  const result = await page.evaluate(() => ({
    players: document.querySelector('#div_player_list')?.innerText ?? '',
    viewHtml: document.querySelector('#div_log_view')?.innerHTML ?? '',
    codeText: document.querySelector('#div_log_code')?.textContent ?? '',
    rawText: document.querySelector('#logContent')?.value ?? '',
  }))

  fs.writeFileSync(path.join(goldenDir, `${name}.json`), `${JSON.stringify(result, null, 2)}\n`)
  console.log(`captured ${name}`)
}

await browser.close()
await new Promise((resolve) => server.close(resolve))
