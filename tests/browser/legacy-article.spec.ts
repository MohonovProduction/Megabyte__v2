import { expect, test } from '@playwright/test'

const paragraph = 'Архивный редакционный текст, который раньше не отображался.'
const legacyHtml = `
  <p>${paragraph} <strong>Выделение</strong> и <a href="/news">ссылка</a>.</p>
  <h1 id="legacy-section">Архивный раздел</h1>
  <p><a href="#legacy-section">К разделу</a></p>
  <ul><li>Первый пункт</li><li>Второй пункт</li></ul>
  <blockquote><p>Историческая цитата.</p></blockquote>
  <figure><img src="https://fixture.invalid/cover.png" width="1000" height="500" alt="Архивное фото"><figcaption>Подпись фото</figcaption></figure>
  <table><caption>Таблица данных</caption><thead><tr><th scope="col">Название</th><th>Значение</th></tr></thead><tbody><tr><td>Период</td><td>2016</td></tr></tbody></table>
  <p align="center">Текст по центру.</p>
  <p id="app" class="header" style="position:fixed" onclick="window.legacyExecuted=true">Безопасный текст</p>
  <a href="jav&#x61;script:window.legacyExecuted=true">Опасная ссылка</a>
  <a href="data:text/html,evil">Data ссылка</a>
  <img src="data:image/svg+xml,bad" onerror="window.legacyExecuted=true">
  <img src="https://fixture.invalid/cover.png" onload="window.legacyExecuted=true" srcset="https://blocked.invalid/wrong.png 2x" alt="Безопасное фото">
  <script>window.legacyExecuted=true</script>
  <style>body{display:none}</style>
  <iframe src="https://blocked.invalid/frame"></iframe>
  <object data="https://blocked.invalid/object"></object>
  <svg><foreignObject><p>Небезопасный SVG</p></foreignObject></svg>
  <form><input name="location"><button>Небезопасная форма</button></form>
  <template><img src="https://blocked.invalid/inert.png"></template>
`

test('legacy article 47 renders its safe structure, anchors and text without raw HTML execution', async ({ page }) => {
  const unexpectedRequests: string[] = []
  const views: string[] = []
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    if (url.hostname === '127.0.0.1') return route.continue()
    if (url.hostname === 'blocked.invalid') unexpectedRequests.push(url.href)
    if (url.pathname.includes('/viewed/')) views.push(url.href)
    if (url.hostname === 'fixture.invalid') return route.fulfill({
      contentType: 'image/png',
      body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg==', 'base64'),
      headers: { 'Access-Control-Allow-Origin': '*' },
    })
    if (!url.pathname.startsWith('/api/')) return route.abort()
    const body = url.pathname.endsWith('/recommended/') ? [] : {
      id: 47, title: 'Архивная статья № 47', generation: 1, cover: null, body: legacyHtml,
      authors: [], tag: [], published_date: '2016-01-01',
    }
    return route.fulfill({ json: body, headers: { 'Access-Control-Allow-Origin': '*' } })
  })

  await page.goto('/publication/47')
  const body = page.locator('.legacy-prose')
  await expect(page.getByRole('heading', { level: 1, name: /Архивная статья/ })).toBeVisible()
  await expect(body).toContainText(paragraph)
  await expect(body.locator('strong')).toHaveText('Выделение')
  await expect(body.getByRole('heading', { level: 2, name: 'Архивный раздел' })).toBeVisible()
  await expect(body.locator('li')).toHaveCount(2)
  await expect(body.locator('blockquote')).toContainText('Историческая цитата.')
  await expect(body.locator('figure img')).toHaveAttribute('src', 'https://fixture.invalid/cover.png')
  await expect(body.getByRole('table', { name: 'Таблица данных' })).toBeVisible()
  await expect(body.locator('[data-align="center"]')).toHaveCSS('text-align', 'center')
  await expect(body.getByRole('link', { name: 'ссылка', exact: true })).toHaveAttribute('href', 'https://mbradio.ru/news')
  const heading = body.getByRole('heading', { level: 2, name: 'Архивный раздел' })
  await body.getByRole('link', { name: 'К разделу' }).click()
  await expect(heading).toBeFocused()
  await expect(body.locator('script, style, iframe, object, svg, form, template, [onclick], [onload], [onerror], [srcset], [style]:not(.app-icon), [href^="javascript:"], [href^="data:"], [src^="data:"]')).toHaveCount(0)
  await expect(body.locator('.header, #app')).toHaveCount(0)
  await expect(body.getByText('Опасная ссылка')).toBeVisible()
  await expect(body.getByRole('link', { name: 'Опасная ссылка' })).toHaveCount(0)
  await expect(body.getByText('Небезопасный SVG')).toHaveCount(0)
  await expect(body.getByText('Небезопасная форма')).toHaveCount(0)
  await expect(page.locator('.reader-prose a', { hasText: 'Читать оригинал статьи' })).toBeVisible() // unsupported embedded media
  expect(await page.evaluate(() => (window as Window & { legacyExecuted?: boolean }).legacyExecuted)).toBeUndefined()
  expect(unexpectedRequests).toEqual([])
  expect(views).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)).toBe(true)
})

test('legacy body with no supported content falls back; generation 2 and error states remain intact', async ({ page }) => {
  await page.route('https://mbradio.ru/api/**', route => {
    const path = new URL(route.request().url()).pathname
    let status = 200
    let body: unknown = []
    const fields = { title: 'Статья', cover: null, authors: [], tag: [] }
    if (path === '/api/catalog/articles/48') body = { ...fields, id: 48, generation: 1, body: '<p> </p><script>void 0</script>' }
    else if (path === '/api/catalog/articles/49') body = { ...fields, id: 49, generation: 1, body: '<p>Некорректная <strong>разметка' }
    else if (path === '/api/catalog/articles/50') body = { ...fields, id: 50, generation: 2, body: { blocks: [{ type: 'paragraph', data: { text: 'Новый редакционный формат.' } }] } }
    else if (path === '/api/catalog/articles/999') { status = 404; body = { detail: 'Not found' } }
    else if (path === '/api/catalog/articles/998') { status = 500; body = { detail: 'Server error' } }
    return route.fulfill({ status, json: body, headers: { 'Access-Control-Allow-Origin': '*' } })
  })
  await page.goto('/publication/48')
  await expect(page.getByRole('link', { name: 'Читать оригинал статьи' })).toBeVisible()
  await expect(page.locator('.legacy-prose')).toHaveCount(0)
  await page.goto('/publication/49')
  await expect(page.locator('.legacy-prose strong')).toHaveText('разметка')
  await page.goto('/publication/50')
  await expect(page.locator('.reader-prose')).toContainText('Новый редакционный формат.')
  await expect(page.locator('.legacy-prose')).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Читать оригинал статьи' })).toHaveCount(0)
  await page.goto('/publication/999')
  await expect(page.getByText('Статья не найдена', { exact: true })).toBeVisible()
  await page.goto('/publication/998')
  await expect(page.getByRole('button', { name: /Повторить/ })).toBeVisible()
})
