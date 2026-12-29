import { expect, test, type Locator, type Page } from '@playwright/test'

const shortTitle = (type: 'newspaper' | 'newton') => type === 'newspaper' ? 'Газета № 1' : 'NewTone № 1'
const longTitle = 'Очень длинное название печатного выпуска, которое должно полностью отображаться на нескольких строках даже в широком каталоге'
const cover = 'https://storage.yandexcloud.net/megabyte-media/pdf_covers/spacing-fixture.jpg'
const tallCover = 'https://storage.yandexcloud.net/megabyte-media/pdf_covers/spacing-tall.jpg'
const headers = { 'Access-Control-Allow-Origin': '*' }

async function mockPapers(page: Page, extra = false) {
  let release: () => void = () => {}
  const pending = new Promise<void>(resolve => { release = resolve })
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (url.hostname === '127.0.0.1') return route.continue()
    if (url.pathname === '/_next/image' || url.href === cover || url.href === tallCover) {
      // A short and a tall cover respectively leave vertical and horizontal
      // room inside the reserved frame. Both must remain uncropped.
      const tall = (url.searchParams.get('url') ?? url.href) === tallCover
      const width = Number(url.searchParams.get('w')) || (tall ? 240 : 300)
      const height = width * (tall ? 2 : 2 / 3)
      return route.fulfill({ contentType: 'image/svg+xml', headers, body: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="${width}" height="${height}" fill="#ddd"/></svg>` })
    }
    if (url.hostname !== 'mbradio.ru' || !url.pathname.startsWith('/api/')) return route.abort()
    const type = url.pathname.includes('/newton/') ? 'newton' : 'newspaper'
    const items = [shortTitle(type), longTitle, ...(extra ? ['Выпуск № 3', 'Выпуск № 4', 'Выпуск № 5', 'Выпуск № 6'] : [])].map((title, index) => ({ id: index + 1, title, type, cover: index === 1 ? tallCover : cover, date: '2026-07-01' }))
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
    const surfaceBox = element.querySelector<HTMLElement>('.editorial-cover__surface')?.getBoundingClientRect()
    const style = getComputedStyle(element)
    return {
      coverGap: titleBox.top - (imageBox?.bottom ?? frameBox.bottom),
      frameGap: titleBox.top - frameBox.bottom,
      titleLeft: titleBox.left,
      dateLeft: dateBox.left,
      frameLeft: frameBox.left,
      imageLeft: imageBox?.left ?? frameBox.left,
      titleWidth: titleBox.width,
      dateWidth: dateBox.width,
      imageWidth: imageBox?.width ?? frameBox.width,
      textAlign: getComputedStyle(title).textAlign,
      dateGap: dateBox.top - titleBox.bottom,
      titleHeight: titleBox.height,
      titleLine: parseFloat(getComputedStyle(title).lineHeight),
      frameHeight: frameBox.height,
      frameWidth: frameBox.width,
      imageRatio: imageBox ? imageBox.width / imageBox.height : null,
      imageHeight: imageBox?.height ?? null,
      imageTop: imageBox?.top ?? frameBox.top,
      surfaceWidth: surfaceBox?.width ?? frameBox.width,
      surfaceHeight: surfaceBox?.height ?? frameBox.height,
      surfaceTop: surfaceBox?.top ?? frameBox.top,
      surfaceLeft: surfaceBox?.left ?? frameBox.left,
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
  expect(loading.titleLeft).toBeCloseTo(loading.frameLeft, 0)
  expect(loading.dateLeft).toBeCloseTo(loading.frameLeft, 0)
  expect(loading.titleWidth).toBeCloseTo(loading.frameWidth, 0)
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
    const compact = await page.evaluate(() => matchMedia('(width < 768px)').matches)
    if (compact) {
      expect(ready.frameHeight).toBeLessThan(loading.frameHeight)
      expect(ready.frameHeight).toBeCloseTo(ready.imageHeight!, 0)
    } else {
      expect(ready.frameHeight).toBeCloseTo(loading.frameHeight, 0)
      expect(ready.imageHeight).toBeLessThan(ready.frameHeight)
    }
    expect(ready.frameWidth).toBeCloseTo(loading.frameWidth, 0)
    expect(ready.imageRatio).toBeCloseTo(1.5, 2)

    const long = cards.filter({ has: page.getByRole('heading', { name: longTitle, exact: true }) })
    await long.locator('img').scrollIntoViewIfNeeded()
    await expect(long.locator('img')).toHaveClass(/decoded-image--ready/)
    const wrapped = await captionGeometry(long)
    expect(wrapped.titleHeight).toBeGreaterThan(wrapped.titleLine)
    expect(wrapped.dateGap).toBeCloseTo(wrapped.dateToken, 0)
    expect(wrapped.imageRatio).toBeCloseTo(.5, 2)
    expect(wrapped.imageLeft).toBeGreaterThan(wrapped.frameLeft)
    for (const candidate of [card, long]) {
      await expect.poll(async () => {
        const { titleLeft, dateLeft, imageLeft, titleWidth, dateWidth, imageWidth } = await captionGeometry(candidate)
        return Math.max(Math.abs(titleLeft - imageLeft), Math.abs(dateLeft - imageLeft), Math.abs(titleWidth - imageWidth), Math.abs(dateWidth - imageWidth))
      }).toBeLessThan(1)
      const aligned = await captionGeometry(candidate)
      expect(aligned.textAlign).toBe('left')
      expect(aligned.coverGap).toBeCloseTo(aligned.coverToken, 0)
      expect(aligned.dateGap).toBeCloseTo(aligned.dateToken, 0)
      if (compact) {
        expect(aligned.surfaceWidth).toBeCloseTo(aligned.imageWidth, 0)
        expect(aligned.surfaceHeight).toBeCloseTo(aligned.imageHeight!, 0)
        expect(aligned.surfaceLeft).toBeCloseTo(aligned.imageLeft, 0)
        expect(aligned.surfaceTop).toBeCloseTo(aligned.imageTop, 0)
        expect(aligned.frameHeight).toBeCloseTo(aligned.imageHeight!, 0)
      }
    }
    // In the single-column archive the visual gap is the real row gap,
    // not the row gap plus the unoccupied part of the next cover frame.
    if (compact) {
      const gap = await card.evaluate(element => {
        const date = element.querySelector('.editorial-meta')!.getBoundingClientRect()
        const nextImage = element.nextElementSibling!.querySelector('img')!.getBoundingClientRect()
        return nextImage.top - date.bottom
      })
      expect(gap).toBeCloseTo(16, 0)
    }
  }

  // Check that observing the actual image also updates width after a resize
  // without changing the route, card identities, or pagination manually.
  for (const width of [390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    const tall = page.locator('.editorial-card--paper').filter({ has: page.getByRole('heading', { name: longTitle, exact: true }) })
    await tall.locator('img').scrollIntoViewIfNeeded()
    await expect(tall.locator('img')).toHaveClass(/decoded-image--ready/)
    await expect.poll(async () => {
      const { titleLeft, dateLeft, imageLeft, titleWidth, dateWidth, imageWidth } = await captionGeometry(tall)
      return Math.max(Math.abs(titleLeft - imageLeft), Math.abs(dateLeft - imageLeft), Math.abs(titleWidth - imageWidth), Math.abs(dateWidth - imageWidth))
    }).toBeLessThan(1)
    const resized = await captionGeometry(tall)
    expect(resized.imageLeft).toBeGreaterThan(resized.frameLeft)
    expect(resized.coverGap).toBeCloseTo(resized.coverToken, 0)
    expect(resized.dateGap).toBeCloseTo(resized.dateToken, 0)
    if (width < 768) {
      expect(resized.surfaceWidth).toBeCloseTo(resized.imageWidth, 0)
      expect(resized.surfaceHeight).toBeCloseTo(resized.imageHeight!, 0)
    } else {
      expect(resized.surfaceWidth).toBeCloseTo(resized.frameWidth, 0)
      expect(resized.surfaceHeight).toBeCloseTo(resized.frameHeight, 0)
    }
  }
  await page.setViewportSize({ width: 390, height: 900 })
  await page.goto('/?hero=old')
  const home = page.locator('#hero-print .editorial-card--paper').first()
  await expect(home).toBeVisible()
  expect(await home.locator('.editorial-card__copy').evaluate(el => getComputedStyle(el).textAlign)).toBe('center')
  expect(await home.locator('.editorial-card__copy').getAttribute('style')).toBeNull()
  await expect(home).not.toHaveClass(/editorial-card--paper-archive/)
  const homeSurface = await home.evaluate(element => {
    const frame = element.querySelector('.editorial-cover')!.getBoundingClientRect()
    const surface = element.querySelector('.editorial-cover__surface')!.getBoundingClientRect()
    return { frameHeight: frame.height, surfaceHeight: surface.height }
  })
  expect(homeSurface.surfaceHeight).toBeCloseTo(homeSurface.frameHeight, 0)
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

test('only paper archive row gap is compact on phones; skeleton shares it and desktop stays unchanged', async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.setViewportSize({width:390,height:844})
  const release = await mockPapers(page,true)
  await page.goto('/paper-materials/newspaper')
  const grid=page.locator('#newspapers-list')
  await expect(grid.locator('.editorial-skeleton--paper').first()).toBeVisible()
  await expect(grid).toHaveCSS('row-gap','16px')
  await expect(grid).toHaveCSS('column-gap','16px')
  release()
  await expect(grid.locator('.editorial-card--paper')).toHaveCount(6)
  const rowGap=await grid.evaluate(el=>{
    const cards=[...el.querySelectorAll('.editorial-card--paper')].map(card=>card.getBoundingClientRect())
    return cards[2].top-Math.max(cards[0].bottom,cards[1].bottom)
  })
  expect(rowGap).toBeCloseTo(16,0)
  const expectVisualGap = async (archive: Locator) => {
    // The third (short) image previously sat in a tall reserved frame, so
    // measuring only the card rectangle falsely reported a correct 16px gap.
    for (const index of [1, 2]) {
      const image = archive.locator('.editorial-card--paper').nth(index).locator('img')
      await image.scrollIntoViewIfNeeded()
      await expect(image).toHaveClass(/decoded-image--ready/)
    }
    const gap = await archive.evaluate(element => {
      const cards = element.querySelectorAll('.editorial-card--paper')
      const date = cards[1].querySelector('.editorial-meta')!.getBoundingClientRect()
      const next = cards[2].querySelector('img')!.getBoundingClientRect()
      return next.top - date.bottom
    })
    expect(gap).toBeCloseTo(16,0)
  }
  await expectVisualGap(grid)
  await page.getByRole('navigation',{name:'Тип издания'}).getByRole('link',{name:'NewTone'}).click()
  const magazine=page.locator('#magazine-list')
  await expect(magazine.locator('.editorial-card--paper')).toHaveCount(6)
  await expectVisualGap(magazine)
  for(const [width,gap,horizontal] of [[390,16,16],[767,16,16],[768,32,20],[1440,32,24],[390,16,16]]) {
    await page.setViewportSize({width,height:900})
    await expect(magazine).toHaveCSS('row-gap',gap+'px')
    await expect(magazine).toHaveCSS('column-gap',horizontal+'px')
  }
  await page.goto('/showcase.html')
  await expect(page.locator('#showcase-editorial-list')).toHaveCSS('row-gap','32px')
})

test('lazy paper image has a nonzero loading box and returns to intrinsic geometry after decode',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.setViewportSize({width:390,height:844})
  const release = await mockPapers(page)
  let releaseImages!:()=>void
  const images = new Promise<void>(resolve=>{releaseImages=resolve})
  await page.route('**/_next/image?**',async route=>{
    await images
    return route.fallback()
  })
  await page.goto('/paper-materials/newspaper')
  release()
  const card=page.locator('.editorial-card--paper').first()
  const image=card.locator('img')
  await expect(image).toHaveClass(/decoded-image--loading/)
  const size=await image.evaluate(el=>({width:el.getBoundingClientRect().width,height:el.getBoundingClientRect().height,loading:(el as HTMLImageElement).loading}))
  expect(size.loading).toBe('lazy')
  expect(size.width).toBeGreaterThan(0)
  expect(size.height).toBeGreaterThan(0)
  releaseImages()
  await image.scrollIntoViewIfNeeded()
  await expect(image).toHaveClass(/decoded-image--ready/)
  const ready=await captionGeometry(card)
  expect(ready.imageRatio).toBeCloseTo(1.5,2)
  expect(ready.frameHeight).toBeCloseTo(ready.imageHeight!,0)
  expect(ready.surfaceWidth).toBeCloseTo(ready.imageWidth,0)
  expect(ready.surfaceHeight).toBeCloseTo(ready.imageHeight!,0)
  expect(ready.frameHeight).toBeLessThan(size.height)
})
