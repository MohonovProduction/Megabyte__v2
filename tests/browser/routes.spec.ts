import { expect, test, type Page } from '@playwright/test'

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
  ['/stories', 'Большие истории'], ['/about', 'О нас'], ['/legal', 'Правовая информация'], ['/search', 'Статьи'],
  ['/publication/999', '404'], ['/no-such-route', '404'],
] as const

async function assertGrid(page: Page, label: string) {
  const g = await page.evaluate(() => {
    const shell = document.querySelector<HTMLElement>('.site-shell')!
    const style = getComputedStyle(shell)
    const bounds = (selector: string) => {
      const r = shell.querySelector(selector)!.getBoundingClientRect()
      return {x:r.x, width:r.width, right:r.right}
    }
    const header = bounds('.header')
    const footer = bounds('.footer__inner')
    const content = bounds('main > :first-child')
    const brand = bounds('.header .brand')
    const primary = bounds('.header .nav--primary')
    const actions = bounds('.header .nav--actions')
    return {available:shell.clientWidth, viewport:window.innerWidth, gutter:parseFloat(style.getPropertyValue('--page-gutter')),
      maximum:parseFloat(style.getPropertyValue('--container-max')), columns:parseFloat(style.getPropertyValue('--page-columns')),
      gap:parseFloat(style.getPropertyValue('--column-gap')), header,footer,content,brand,primary,actions,
      overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth+1}
  })
  const expected = g.viewport < 768 ? [16,4,16] : g.viewport < 1200 ? [24,8,20] : [48,12,24]
  expect([g.gutter,g.columns,g.gap], label).toEqual(expected)
  expect(g.maximum, label).toBe(1280)
  const width = Math.min(1280, g.available-2*g.gutter)
  for(const box of [g.header,g.footer,g.content]) {
    expect(Math.abs(box.width-width),label).toBeLessThan(1.1)
    expect(Math.abs(box.x-(g.available-width)/2),label).toBeLessThan(1.1)
  }
  expect(g.overflow,label).toBe(false)
  expect(g.brand.right,label).toBeLessThanOrEqual(g.actions.x+1)
  if(g.primary.width) expect(g.primary.right,label).toBeLessThanOrEqual(g.brand.x+1)
}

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
    await assertGrid(page, path)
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
    if(path === '/publication/999' || path === '/no-such-route') {
      await expect(page.locator('.not-found-page')).toBeVisible()
      await expect(page.locator('.not-found-page').getByRole('link')).toHaveCount(0)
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

test('outer grid stays identical through viewport changes and real SPA navigation', async ({page})=>{
  test.setTimeout(60_000)
  await page.route('https://mbradio.ru/api/**', route=>route.fulfill({json:{count:0,results:[],next:null},headers:{'Access-Control-Allow-Origin':'*'}}))
  await page.goto('/about')
  await expect(page.locator('main .about-page')).toBeVisible()
  await page.emulateMedia({reducedMotion:'reduce'})
  for(const width of [375,390,767,768,799,800,801,1024,1179,1180,1181,1199,1200,1440,1920]) {
    await page.setViewportSize({width,height:900})
    await assertGrid(page, '/about '+width)
  }
  await page.locator('.footer').getByRole('link',{name:'Статьи',exact:true}).click()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.locator('main > .editorial-home--front')).toBeVisible()
  await assertGrid(page,'SPA homepage')
  await page.locator('.footer').getByRole('link',{name:'О нас',exact:true}).click()
  await expect(page.locator('main .about-page')).toBeVisible()
  await assertGrid(page,'SPA back to about')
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

for (const {path, listId, scope, errorText, emptyText} of [
  {path: '/', listId: 'feed-list', scope: 'section[aria-labelledby="feed-title"]', errorText: 'Не удалось загрузить материалы.', emptyText: 'Материалов пока нет.'},
  {path: '/articles', listId: 'article-catalog-list', scope: 'main .articles', errorText: 'Не удалось загрузить статьи.', emptyText: 'Ничего не найдено'},
  {path: '/topics/science', listId: 'topic-list', scope: 'section[aria-labelledby="topic-title"]', errorText: 'Не удалось загрузить материалы.', emptyText: 'Материалов пока нет.'},
]) {
  test(`article lists use only API data through loading, failure, empty and success: ${path}`, async ({page}) => {
    await page.emulateMedia({reducedMotion: 'reduce'})
    let mode: 'error' | 'empty' | 'ready' = 'error'
    let release!: () => void
    const pending = new Promise<void>(resolve => { release = resolve })
    const responseHeaders = {'Access-Control-Allow-Origin': '*'}
    const fixture = {...article, id: 901, title: 'Материал, полученный только из API'}
    await page.route('**/*', async route => {
      const url = new URL(route.request().url())
      if (url.hostname === '127.0.0.1') return route.continue()
      if (url.hostname !== 'mbradio.ru' || !url.pathname.startsWith('/api/')) return route.abort()
      if (url.pathname === '/api/catalog/') {
        await pending
        if (mode === 'error') return route.fulfill({status: 503, json: {detail: 'Unavailable'}, headers: responseHeaders})
        const results = mode === 'ready' ? [fixture] : []
        return route.fulfill({json: {count: results.length, results, next: null}, headers: responseHeaders})
      }
      const json = url.pathname === '/api/authors/' ? [] : {count: 0, results: [], next: null}
      return route.fulfill({json, headers: responseHeaders})
    })
    const list = page.locator('#' + listId)
    const status = page.locator(scope).locator('.editorial-status').getByRole('status')
    const cards = list.locator('.editorial-card')
    try {
      await page.goto(path)
      await expect(list).toHaveAttribute('aria-busy', 'true')
      await expect(list.locator('.editorial-skeleton').first()).toBeVisible()
      await expect(cards).toHaveCount(0)
    } finally { release() }
    await expect(status).toHaveText(errorText)
    await expect(cards).toHaveCount(0)
    await expect(list).toHaveAttribute('aria-busy', 'false')
    mode = 'empty'
    await page.locator(scope).getByRole('button', {name: 'Повторить'}).click()
    await expect(status).toHaveText(emptyText)
    await expect(cards).toHaveCount(0)
    await expect(page.locator('.not-found-page')).toHaveCount(0)
    mode = 'ready'
    await page.reload()
    await expect(cards).toHaveCount(1)
    await expect(cards.first()).toHaveAttribute('href', '/publication/901')
    await expect(cards.first().getByRole('heading')).toHaveText(fixture.title)
  })
}
