import { expect, test, type Locator, type Page } from '@playwright/test'

const shortTitle = (type: 'newspaper' | 'newton') => type === 'newspaper' ? 'Газета № 1' : 'NewTone № 1'
const longTitle = 'Очень длинное название печатного выпуска, которое должно полностью отображаться на нескольких строках даже в широком каталоге'
const cover = 'https://storage.yandexcloud.net/megabyte-media/pdf_covers/spacing-fixture.jpg'
const headers = { 'Access-Control-Allow-Origin': '*' }

async function mockPapers(page: Page) {
  let release: () => void = () => {}
  const pending = new Promise<void>(resolve => { release = resolve })
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (url.hostname === '127.0.0.1') return route.continue()
    if (url.pathname === '/_next/image' || url.href === cover) {
      // A deliberately short cover leaves room inside the reserved paper frame.
      // It should keep its full aspect ratio and touch the bottom of the frame.
      return route.fulfill({ contentType: 'image/svg+xml', headers, body: '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200" viewBox="0 0 300 200"><rect width="300" height="200" fill="#ddd"/></svg>' })
    }
    if (url.hostname !== 'mbradio.ru' || !url.pathname.startsWith('/api/')) return route.abort()
    const type = url.pathname.includes('/newton/') ? 'newton' : 'newspaper'
    const items = [shortTitle(type), longTitle].map((title, index) => ({ id: index + 1, title, type, cover, date: '2026-07-01' }))
    if (url.pathname.startsWith('/api/papers/')) {
      await pending
      return route.fulfill({ json: { count: items.length, results: items, next: null }, headers })
    }
    return route.fulfill({ json: { count: 0, results: [], next: null }, headers })
  })
  return release
}

async function captionGeometry(card: Locator, skeleton = false) {
  return card.evaluate((element, loading) => {
    const title = element.querySelector<HTMLElement>('.editorial-card__title')!
    const date = element.querySelector<HTMLElement>('.editorial-meta')!
    const frame = element.querySelector<HTMLElement>(loading ? '.editorial-skeleton__cover' : '.editorial-cover')!
    const image = element.querySelector<HTMLImageElement>('img')
    const titleBox = title.getBoundingClientRect()
    const dateBox = date.getBoundingClientRect()
    const frameBox = frame.getBoundingClientRect()
    const imageBox = image?.getBoundingClientRect()
    const style = getComputedStyle(element)
    return {
      coverGap: titleBox.top - (imageBox?.bottom ?? frameBox.bottom),
      frameGap: titleBox.top - frameBox.bottom,
      dateGap: dateBox.top - titleBox.bottom,
      titleHeight: titleBox.height,
      titleLine: parseFloat(getComputedStyle(title).lineHeight),
      frameHeight: frameBox.height,
      frameWidth: frameBox.width,
      imageRatio: imageBox ? imageBox.width / imageBox.height : null,
      imageHeight: imageBox?.height ?? null,
      coverToken: parseFloat(style.getPropertyValue('--space-2')),
      dateToken: parseFloat(style.getPropertyValue('--space-1')),
    }
  }, skeleton)
}

test('newspaper and NewTone captions use compact token gaps, match skeletons and keep full cover aspect ratio', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const release = await mockPapers(page)
  await page.goto('/newspapers')
  const skeleton = page.locator('.editorial-skeleton--paper').first()
  await expect(skeleton).toBeVisible()
  const loading = await captionGeometry(skeleton, true)
  expect(loading.frameGap).toBeCloseTo(loading.coverToken, 0)
  expect(loading.dateGap).toBeCloseTo(loading.dateToken, 0)
  expect(loading.titleHeight).toBeCloseTo(loading.titleLine, 0)
  release()

  for (const type of ['newspaper', 'newton'] as const) {
    if (type === 'newton') await page.getByRole('navigation', { name: 'Тип издания' }).getByRole('link', { name: 'NewTone' }).click()
    const cards = page.locator('.editorial-card--paper')
    const card = cards.filter({ has: page.getByRole('heading', { name: shortTitle(type), exact: true }) })
    const image = card.locator('img')
    await image.scrollIntoViewIfNeeded()
    await expect(image).toHaveClass(/decoded-image--ready/)
    const ready = await captionGeometry(card)
    expect(ready.coverGap).toBeCloseTo(ready.coverToken, 0)
    expect(ready.frameGap).toBeCloseTo(ready.coverToken, 0)
    expect(ready.dateGap).toBeCloseTo(ready.dateToken, 0)
    expect(ready.titleHeight).toBeCloseTo(ready.titleLine, 0)
    expect(ready.titleHeight).toBeCloseTo(loading.titleHeight, 0)
    expect(ready.frameHeight).toBeCloseTo(loading.frameHeight, 0)
    expect(ready.frameWidth).toBeCloseTo(loading.frameWidth, 0)
    expect(ready.imageRatio).toBeCloseTo(1.5, 2)
    expect(ready.imageHeight).toBeLessThan(ready.frameHeight)

    const long = cards.filter({ has: page.getByRole('heading', { name: longTitle, exact: true }) })
    await expect(long).toBeVisible()
    const wrapped = await captionGeometry(long)
    expect(wrapped.titleHeight).toBeGreaterThan(wrapped.titleLine)
    expect(wrapped.dateGap).toBeCloseTo(wrapped.dateToken, 0)
  }
})

test('non-paper archive cards retain their original spacing', async ({ page }) => {
  await page.goto('/stories')
  const card = page.locator('.editorial-card:not(.editorial-card--paper)').first()
  await expect(card).toBeVisible()
  const spacing = await card.evaluate(element => {
    const outer = getComputedStyle(element)
    const inner = getComputedStyle(element.querySelector('.editorial-card__copy')!)
    return [outer.gap, outer.getPropertyValue('--space-3').trim(), inner.gap, inner.getPropertyValue('--space-2').trim()]
  })
  expect(spacing[0]).toBe(spacing[1])
  expect(spacing[2]).toBe(spacing[3])
})
