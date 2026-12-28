import { expect, test } from '@playwright/test'

const article = { id: 1, title: 'Проверочный материал', description: 'Проверка редакционного интерфейса', published_date: '2026-12-01', topic: 'science' }
const paper = { id: 1, title: 'Проверочная газета', date: '2026-12-01', type: 'newspaper' }
const journal = {...paper, id: 2, title: 'Проверочный журнал', type: 'newton'}
const series = { id: 1, title: 'Проверочная серия', description: 'Проверка подкастов', episodes_count: 2 }
const author = { id: 1, name: 'Редактор Анна', description: 'Проверочный автор', role: 'Редактор', socials: [] }
const pages = [
  ['/', 'Проверочный материал'], ['/articles', 'Статьи'], ['/topics/science', 'Наука'],
  ['/publication/1', 'Проверочный материал'], ['/authors/1', 'Анна Редактор'],
  ['/podcasts', 'Подкасты'], ['/podcasts/1', 'Проверочная серия'],
  ['/paper-materials', 'Газета'], ['/paper-materials/newspaper', 'Газета'], ['/paper-materials/newtone', 'Журнал NewTone'],
  ['/paper-materials/newspaper/1', 'Проверочная газета'], ['/paper-materials/newtone/2', 'Проверочный журнал'],
  ['/newspapers?tab=newtone', 'Журнал NewTone'], ['/newspapers/1', 'Проверочная газета'], ['/newspapers/2', 'Проверочный журнал'],
  ['/stories', 'Большие истории'], ['/about', 'О нас'], ['/search', 'Статьи'],
  ['/publication/999', 'Статья не найдена'], ['/no-such-route', 'Страница не найдена'],
] as const

test('all application routes render fixture data without page exceptions or horizontal overflow', async ({ page }) => {
  test.setTimeout(90_000)
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    if (url.hostname === '127.0.0.1') return route.continue()
    if (url.hostname !== 'mbradio.ru' || !url.pathname.startsWith('/api/')) return route.abort()
    const path = url.pathname
    const list = (items: unknown[]) => ({ count: items.length, results: items, next: null })
    let json: unknown = list([])
    let status = 200
    if (path === '/api/catalog/articles/999') { status = 404; json = { detail: 'Not found' } }
    else if (path.endsWith('/recommended/')) json = [article]
    else if (path === '/api/catalog/articles/1') json = { ...article, generation: 2, tag: ['Наука'], authors: [author], body: { blocks: [{ type: 'header', data: { text: 'Раздел материала', level: 2 } }, { type: 'paragraph', data: { text: 'Текст редакционного материала.' } }] } }
    else if (path === '/api/catalog/' || path === '/api/catalog/banners/' || path.endsWith('/articles/')) json = list([article])
    else if (path === '/api/authors/1') json = author
    else if (path === '/api/authors/') json = [{ name_plural: 'Редакторы', users: [author] }]
    else if (path === '/api/podcasts/') json = list([series])
    else if (path === '/api/podcasts/1') json = { ...series, series: [
      { id: 1, title: 'Первый выпуск', releaseDate: '2026-12-01', source: 'https://fixture.invalid/episode-1.mp3' },
      { id: 2, title: 'Второй выпуск', releaseDate: '2026-11-01', source: 'https://fixture.invalid/episode-2.mp3' },
    ] }
    else if (path === '/api/papers/1') json = paper
    else if (path === '/api/papers/2') json = journal
    else if (path.startsWith('/api/papers/newton/')) json = list([journal])
    else if (path.startsWith('/api/papers/')) json = list([paper])
    return route.fulfill({ json, status, headers: { 'Access-Control-Allow-Origin': '*' } })
  })
  for (const [path, title] of pages) {
    await page.goto(path)
    await expect(page.locator('main').getByRole('heading', { name: title, exact: true }).first(), path).toBeVisible()
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1), { message: path }).toBe(true)
    // Page-level route buttons belong to their own content grid, not a wider
    // outer shell; centered tabs/carousels and toolbar overlays are intentional.
    if (path === '/podcasts/1') {
      const back = (await page.locator('.series-back').boundingBox())!
      const grid = (await page.locator('.series-heading').boundingBox())!
      expect(Math.abs(back.x - grid.x), path).toBeLessThan(2)
    }
    if (path === '/about') {
      const button = (await page.locator('.about-intro__contact').boundingBox())!
      const grid = (await page.locator('.about-intro').boundingBox())!
      expect(Math.abs(button.x - grid.x), path).toBeLessThan(2)
    }
    if (path === '/publication/999' || path === '/no-such-route') {
      const status = page.locator('.page-status')
      const button = (await status.locator('a.ds-button').boundingBox())!
      const heading = (await status.getByRole('heading').boundingBox())!
      expect(Math.abs(button.x - heading.x), path).toBeLessThan(2)
    }
    if (/^\/(?:paper-materials\/(?:newspaper|newtone)|newspapers)\/\d+$/.test(path)) {
      const back = (await page.getByRole('link', {name:'К архиву'}).boundingBox())!
      const grid = (await page.locator('.issue').boundingBox())!
      expect(Math.abs(back.x - grid.x), path).toBeLessThan(2)
    }
    if (path === '/publication/1') {
      const byline = page.locator('.reader-byline li').first()
      await expect(byline).toHaveCSS('display', 'flex')
      await expect(byline).toHaveCSS('gap', '12px')
    }
    const name = 'route-' + path.replace(/[^\w]+/g, '-') + '-' + test.info().project.name
    const screenshot = test.info().outputPath(name + '.png')
    await page.screenshot({ path: screenshot, animations: 'disabled' })
    await test.info().attach(name, { path: screenshot, contentType: 'image/png' })
  }
  expect(errors).toEqual([])
})

test('showcase remains responsive at phone, tablet and desktop widths with named focus and tap targets', async ({ page }) => {
  await page.goto('/showcase.html')
  for (const width of [375, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)).toBe(true)
    const button = page.getByRole('button', { name: 'Основная кнопка' })
    await button.focus()
    await expect(button).toHaveCSS('min-block-size', '44px')
    await expect(button).toHaveCSS('outline-style', 'solid')
    const screenshot = test.info().outputPath('showcase-' + width + '.png')
    await page.screenshot({ path: screenshot, animations: 'disabled' })
    await test.info().attach('showcase-' + width, { path: screenshot, contentType: 'image/png' })
  }
})

test('catalog disclosure and removable author chip share component styles and preserve focus', async ({ page }) => {
  await page.goto('/showcase.html')
  const sample = page.locator('#catalog-filters')
  const filter = sample.getByRole('button', { name: 'Фильтрация' })
  const mobile = await filter.isVisible()
  if (mobile) await filter.click()
  const authors = sample.getByRole('button', { name: 'Авторы', exact: true })
  await authors.click()
  await sample.getByRole('button', { name: 'Анна Иванова' }).click()
  await expect(sample.getByRole('button', { name: 'Убрать автора Анна Иванова' })).toHaveClass(/base-chip/)
  await page.keyboard.press('Escape')
  await expect(authors).toBeFocused()
  await sample.getByRole('button', { name: 'Убрать автора Анна Иванова' }).click()
  await expect(sample.getByRole('button', { name: 'Убрать автора Анна Иванова' })).toHaveCount(0)
  if (mobile) {
    await authors.focus()
    await page.keyboard.press('Escape')
    await expect(sample.getByRole('dialog')).not.toBeVisible()
    await expect(filter).toBeFocused()
  }
})
