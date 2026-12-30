import { expect, test } from '@playwright/test'

test('home shows two adaptive rows of podcast series, with no duplicates across resize and load more', async ({ page }) => {
  const all = Array.from({ length: 11 }, (_, i) => ({ id: i + 1, title: `Проверочная серия ${i + 1}`, episodes_count: 0 }))
  const railOffsets: number[] = []
  await page.route('https://mbradio.ru/api/**', route => {
    const url = new URL(route.request().url())
    const offset = Number(url.searchParams.get('offset')) || 0
    const limit = Number(url.searchParams.get('limit')) || 30
    let json: unknown = { count: 0, results: [], next: null }
    if (url.pathname === '/api/podcasts/') {
      if (limit !== 30) railOffsets.push(offset)
      json = { count: all.length, results: all.slice(offset, offset + limit), next: offset + limit < all.length ? 'next' : null }
    } else if (url.pathname.startsWith('/api/podcasts/')) {
      json = { ...all[0], series: [] }
    }
    return route.fulfill({ json, headers: { 'Access-Control-Allow-Origin': '*' } })
  })

  await page.setViewportSize({ width: 390, height: 900 })
  await page.goto('/')
  const section = page.locator('section[aria-labelledby="podcasts-title"]')
  await section.getByRole('button', { name: 'Серии', exact: true }).click()
  const cards = section.locator('#series-list .series-card')
  await expect(cards).toHaveCount(4)
  await expect(cards.first()).toContainText('Проверочная серия 1')

  await page.setViewportSize({ width: 1440, height: 900 })
  await expect(cards).toHaveCount(8)
  await expect(cards.last()).toContainText('Проверочная серия 8')
  await page.setViewportSize({ width: 390, height: 900 })
  await expect(cards).toHaveCount(4)

  await section.getByRole('button', { name: 'Показать ещё' }).click()
  await expect(cards).toHaveCount(8)
  await section.getByRole('button', { name: 'Показать ещё' }).click()
  await expect(cards).toHaveCount(11)
  await expect(cards.last()).toContainText('Проверочная серия 11')
  await expect(section.getByRole('button', { name: 'Показать ещё' })).toHaveCount(0)
  expect(railOffsets).toEqual([0, 4, 8])
})

test('About page retains its editorial sections and contacts without duplicating legal information', async ({ page }) => {
  await page.route('https://mbradio.ru/api/**', route =>
    route.fulfill({ json: [], headers: { 'Access-Control-Allow-Origin': '*' } }))
  await page.goto('/about')
  await expect(page.getByRole('heading', { name: 'О нас', exact: true })).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'На этой странице' })).toHaveCount(0)
  for (const [id, label] of [
    ['formats', 'Что мы делаем'],
    ['team', 'Кто делает «Мегабайт»'],
    ['projects', 'Проекты'],
    ['contacts', 'Контакты редакции'],
  ]) {
    await expect(page.locator(`#${id}`)).toHaveText(new RegExp(label))
  }
  await expect(page.locator('section[aria-labelledby="official"]')).toHaveCount(0)
  await expect(page.locator('main #cookie-policy-title')).toHaveCount(0)
  await expect(page.locator('section[aria-labelledby="contacts"]')).toContainText('news@mbradio.ru')
  await page.getByRole('link', { name: 'Связаться с редакцией' }).click()
  await expect(page).toHaveURL(/#contacts$/)
  await expect(page.locator('#contacts')).toBeInViewport()
})

test('showcase catalog can still select and remove tags when tag options are provided', async ({ page }) => {
  await page.goto('/showcase.html')
  const catalog = page.locator('#catalog-filters')
  const mobileFilter = catalog.getByRole('button', { name: 'Фильтрация', exact: true })
  if (await mobileFilter.isVisible()) await mobileFilter.click()
  const tags = catalog.getByRole('button', { name: 'Теги', exact: true })
  await expect(tags).toBeEnabled()
  await tags.click()
  const science = catalog.getByRole('button', { name: 'Наука', exact: true })
  await science.click()
  await expect(science).toHaveAttribute('aria-pressed', 'true')
  await tags.press('Escape')
  const chip = catalog.getByRole('button', { name: 'Убрать тег Наука' })
  await expect(chip).toBeVisible()
  await chip.click()
  await expect(chip).toHaveCount(0)
})
