import {expect, test} from '@playwright/test'

test('numbered topic pagination shows the first three pages only on tablet and desktop', async ({page}) => {
  const articles = Array.from({length: 120}, (_, i) => ({
    id: i + 1, title: `Статья ${i + 1}`, published_date: '2026-12-01', topic: 'science',
  }))
  await page.route('https://mbradio.ru/api/**', route => {
    const url = new URL(route.request().url())
    const offset = Number(url.searchParams.get('offset') ?? 0)
    const limit = Number(url.searchParams.get('limit') ?? 10)
    const result = url.pathname === '/api/catalog/'
      ? {count: articles.length, results: articles.slice(offset, offset + limit)}
      : {count: 0, results: [], next: null}
    return route.fulfill({json: result, headers: {'Access-Control-Allow-Origin': '*'}})
  })
  await page.setViewportSize({width: 1440, height: 900})
  await page.goto('/topics/science')
  const nav = page.getByRole('navigation', {name: 'Пагинация — Наука'})
  const visibleEntries = nav.locator('button[aria-label^="Страница "]:visible, .content-pagination__gap:visible')
  await expect(nav.getByRole('button', {name: 'Страница 1', exact: true})).toHaveAttribute('aria-current', 'page')
  await expect(visibleEntries).toHaveCount(5)
  const desktop = await visibleEntries.allTextContents()
  expect(desktop.map(v => v.trim()).slice(0, 4)).toEqual(['1', '2', '3', '…'])
  expect(Number(desktop[4])).toBeGreaterThan(5)
  await expect(nav.getByRole('button', {name: 'Предыдущая страница'})).toBeDisabled()
  await page.setViewportSize({width: 768, height: 900})
  await expect(visibleEntries).toHaveCount(5)
  await expect(nav.getByRole('button', {name: 'Страница 3', exact: true})).toBeVisible()
  await page.setViewportSize({width: 767, height: 900})
  await expect(visibleEntries).toHaveText(['1'])
  await expect(nav.getByRole('button', {name: 'Следующая страница'})).toBeVisible()
  await page.setViewportSize({width: 390, height: 844})
  await expect(visibleEntries).toHaveText(['1'])
  await nav.getByRole('button', {name: 'Следующая страница'}).click()
  await expect(visibleEntries).toHaveText(['2'])
  await expect(nav.getByRole('button', {name: 'Страница 2', exact: true})).toHaveAttribute('aria-current', 'page')
  await nav.getByRole('button', {name: 'Предыдущая страница'}).click()
  await expect(visibleEntries).toHaveText(['1'])
})

test('five-page pagination never abbreviates a single missing page', async ({page}) => {
  await page.setViewportSize({width: 1440, height: 900})
  await page.route('https://mbradio.ru/api/**', route => {
    const url = new URL(route.request().url())
    const limit = Number(url.searchParams.get('limit') ?? 9)
    const offset = Number(url.searchParams.get('offset') ?? 0)
    const count = limit * 5
    const results = Array.from({length: Math.min(limit, count - offset)}, (_, i) => ({
      id: offset + i + 1, title: `Статья ${offset + i + 1}`, topic: 'science', published_date: '2026-12-01',
    }))
    return route.fulfill({
      json: url.pathname === '/api/catalog/' ? {count, results} : {count: 0, results: []},
      headers: {'Access-Control-Allow-Origin': '*'},
    })
  })
  await page.goto('/topics/science')
  const nav = page.getByRole('navigation', {name: 'Пагинация — Наука'})
  await expect(nav.locator('button[aria-label^="Страница "]')).toHaveText(['1', '2', '3', '4', '5'])
  await expect(nav.locator('.content-pagination__gap')).toHaveCount(0)
})
