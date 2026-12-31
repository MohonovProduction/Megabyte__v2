import {expect, test, type Page} from '@playwright/test'

const bucket = 'https://storage.yandexcloud.net/megabyte-media/images/'
const cover = `${bucket}post/covers/cover.jpg`
const cover2 = `${bucket}post/covers/other.jpg`
const figure = `${bucket}editorjs/2026/12/figure.JPG`
const gallery1 = `${bucket}editorjs/2026/12/gallery-1.png`
const gallery2 = `${bucket}editorjs/2026/12/gallery-2.jpeg`
const legacy = 'https://mbradio.ru/images/post/3000/legacy.jpg'
const external = 'https://outside.invalid/photo.jpg'
const smallPhoto = `${bucket}editorjs/2026/12/small.jpg`
const optimized = `https://mbradio.ru/_next/image?${new URLSearchParams({url: figure, w:'640',q:'75'})}`
const cors = {'Access-Control-Allow-Origin': '*'}

function image(url: string, caption: string, alt: string) {
  return {file: {url, width: 2048, height: 1024}, caption, alt}
}

const blocks = [
  {type:'paragraph',data:{text:'Современная статья'}},
  {type:'Image',data:image(figure,'Подпись фото','Фотография')},
  {type:'carousel',data:[image(gallery1,'Кадр 1','Первая фотография'),image(gallery2,'Кадр 2','Вторая фотография')]},
  {type:'Image',data:image(external,'Внешний источник','Внешнее фото')},
  // Actual Editor.js API omits width/height; Next never upscales a small image.
  {type:'Image',data:{file:{url:smallPhoto},caption:'Маленький оригинал',alt:'Маленькое фото'}},
  {type:'Image',data:image(optimized,'Ранее оптимизировано','Готовое фото')},
]

async function mockArticle(page: Page, mode: 'cors' | 'no-cors' | 'fail' | 'fail-all' = 'cors') {
  const requests: string[] = []
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    if (url.hostname === '127.0.0.1') return route.continue()
    if (url.pathname.startsWith('/api/')) {
      let json: unknown = []
      if (url.pathname === '/api/catalog/articles/6134') json = {id: 6134, generation: 2, cover, title: 'Проверка фото', tag: [], authors: [], body: {blocks}}
      else if (url.pathname === '/api/catalog/articles/6134/recommended/' && mode === 'no-cors') json = [{id:6135,title:'Следующая статья'}]
      else if (url.pathname === '/api/catalog/articles/6135') json = {id:6135,generation:2,cover:cover2,title:'Следующая статья',tag:[],authors:[],body:{blocks:[]}}
      else if (url.pathname === '/api/catalog/articles/3000') json = {id: 3000, generation: 1, title: 'Архивная статья', tag: [], authors: [], body: `<figure><img src="/images/post/3000/legacy.jpg" width="2048" height="1024" alt="Архивное фото" srcset="https://blocked.invalid/wrong.jpg 2x"/><figcaption>Архивная подпись</figcaption></figure><img src="${external}" alt="Внешнее фото"/>`}
      return route.fulfill({json, headers: cors})
    }
    requests.push(url.href)
    const proxy = url.hostname === 'mbradio.ru' && url.pathname === '/_next/image'
    const original = proxy ? url.searchParams.get('url') : url.href
    if (!original || ![cover,cover2,figure,gallery1,gallery2,legacy,external,smallPhoto].includes(original)) return route.abort()
    if (proxy && (mode === 'fail' || mode === 'fail-all')) return route.fulfill({status:503})
    if (!proxy && original === cover && mode === 'fail-all') return route.fulfill({status:404})
    // Use requested physical width, like the real optimizer, so native srcset
    // candidate selection and layout can be tested independently of the CDN.
    const width = Math.min(original === smallPhoto ? 480 : 2048, proxy ? Number(url.searchParams.get('w')) : 2048)
    // Playwright may synthesize a CORS header for intercepted responses.
    // An explicitly mismatched origin reliably models a browser denial.
    const headers = proxy && mode === 'no-cors' ? {'Access-Control-Allow-Origin': 'https://unrelated.invalid'} : cors
    return route.fulfill({headers,contentType:'image/svg+xml',body:`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${width/2}"><rect width="100%" height="100%" fill="#006c43"/></svg>`})
  })
  return requests
}

async function expectDecoded(locator: ReturnType<Page['locator']>) {
  // A larger viewport may replace the image key to upgrade its optimizer
  // candidate. Scroll its stable frame, then resolve the current image.
  await locator.locator('..').scrollIntoViewIfNeeded()
  await expect.poll(() => locator.evaluate((element: HTMLImageElement) => element.complete && element.naturalWidth > 0)).toBe(true)
}

test('article cover, figures and gallery load responsive URLs without fetching heavy originals when CORS is supported', async ({page}) => {
  const requests = await mockArticle(page)
  for (const layout of ['', '?layout=editorial']) {
    await page.goto(`/publication/6134${layout}`)
    const hero = page.locator(layout ? '.reader-editorial-cover img' : '.reader-hero img')
    await expect(hero).toHaveAttribute('fetchpriority','high')
    await expect(hero).toHaveAttribute('sizes',layout ? /1280px/ : /960px/)
    await expect(hero).toHaveAttribute('crossorigin','anonymous')
    await expectDecoded(hero)
    await expect(page.locator('.reader-page')).toHaveAttribute('style',/--color-accent:/)
    const photo = page.getByAltText('Фотография',{exact:true})
    await expect(photo).toHaveAttribute('loading','lazy')
    await expect(photo).toHaveAttribute('width','2048')
    await expect(photo).toHaveAttribute('height','1024')
    await expectDecoded(photo)
    await expect(photo).toHaveAttribute('srcset',/1920w/)
    await expect(page.getByText('Подпись фото')).toBeVisible()
    const gallery = page.locator('.reader-gallery')
    await gallery.scrollIntoViewIfNeeded()
    await expectDecoded(page.getByAltText('Первая фотография'))
    // The second slide keeps responsive candidates and remains lazy until
    // selecting it. Do not rely on the browser's lazy preload distance.
    await expect(page.getByAltText('Вторая фотография')).toHaveAttribute('srcset',/1920w/)
    await gallery.getByRole('button',{name:'Фото 2 из 2'}).click()
    await expectDecoded(page.getByAltText('Вторая фотография'))
    const small = page.getByAltText('Маленькое фото')
    await expectDecoded(small)
    await expect(small).not.toHaveAttribute('srcset',/.+/)
    expect(await small.evaluate((element:HTMLImageElement) => new URL(element.currentSrc).searchParams.get('url'))).toBe(smallPhoto)
    const foreign = page.getByAltText('Внешнее фото')
    await expectDecoded(foreign)
    await expect(foreign).toHaveAttribute('src',external)
    await expect(foreign).not.toHaveAttribute('srcset',/.+/)
    await expect(page.getByAltText('Готовое фото')).toHaveAttribute('src',optimized)
    for (const width of [320,390,768,1440]) {
      await page.setViewportSize({width,height:900})
      const geometry = await photo.evaluate((element: HTMLImageElement) => ({width:element.clientWidth,height:element.clientHeight,max:element.closest('.reader-prose')?.clientWidth ?? 0}))
      expect(geometry.width).toBeLessThanOrEqual(geometry.max+1)
      expect(geometry.width).toBeGreaterThan(0)
      expect(geometry.width/geometry.height).toBeCloseTo(2,1)
      await expectDecoded(small)
      const smallSize = await small.evaluate((element:HTMLImageElement) => ({width:element.clientWidth,available:element.closest('.reader-prose')!.clientWidth,natural:element.naturalWidth}))
      // Small originals are never inflated or incorrectly shrunk by density.
      expect(smallSize.width).toBeCloseTo(Math.min(smallSize.available,480),0)
    }
  }
  for (const original of [cover,figure,gallery1,gallery2,smallPhoto]) expect(requests).not.toContain(original)
})

test('optimizer without CORS preserves cover accent via original while lazy body and legacy photos stay optimized', async ({page}) => {
  const requests = await mockArticle(page,'no-cors')
  await page.goto('/publication/6134')
  const hero = page.locator('.reader-cover')
  await expect(hero).toHaveAttribute('src',cover)
  await expect(hero).not.toHaveAttribute('srcset',/.+/)
  await expect(hero).toHaveAttribute('crossorigin','anonymous')
  await expectDecoded(hero)
  await expect(page.locator('.reader-page')).toHaveAttribute('style',/--color-accent:/)
  const photo = page.getByAltText('Фотография',{exact:true})
  await expectDecoded(photo)
  expect(await photo.evaluate((element: HTMLImageElement) => new URL(element.currentSrc).searchParams.get('url'))).toBe(figure)
  expect(requests.filter(request => request === cover)).toHaveLength(1)
  expect(requests).not.toContain(figure)
  await page.getByRole('link',{name:'Следующая статья'}).click()
  await expect(page.getByRole('heading',{name:'Следующая статья',level:1})).toBeVisible()
  await expect(page.locator('.reader-cover')).toHaveAttribute('src',cover2)
  await expectDecoded(page.locator('.reader-cover'))
  expect(requests.some(url => new URL(url).pathname === '/_next/image' && new URL(url).searchParams.get('url') === cover2)).toBe(false)
  await page.goto('/publication/3000')
  const legacyPhoto = page.getByAltText('Архивное фото')
  await expectDecoded(legacyPhoto)
  await expect(legacyPhoto).toHaveAttribute('referrerpolicy','no-referrer')
  await expect(legacyPhoto).not.toHaveAttribute('srcset',/.+/)
  expect(await legacyPhoto.evaluate((element: HTMLImageElement) => new URL(element.currentSrc).searchParams.get('url'))).toBe(legacy)
  await expect(page.getByText('Архивная подпись')).toBeVisible()
  expect(requests).not.toContain(legacy)
  expect(requests.some(url => url.includes('blocked.invalid'))).toBe(false)
})

test('optimizer outage falls back once to original photos, without removing captions or repeating failed candidates', async ({page}) => {
  const requests = await mockArticle(page,'fail')
  await page.goto('/publication/6134?layout=editorial')
  const photo = page.getByAltText('Фотография',{exact:true})
  await expect(photo).toHaveAttribute('src',figure)
  await expect(photo).not.toHaveAttribute('srcset',/.+/)
  await expectDecoded(photo)
  await expect(page.getByText('Подпись фото')).toBeVisible()
  await expectDecoded(page.locator('.reader-editorial-cover img'))
  expect(requests.filter(request => request === cover)).toHaveLength(1)
  expect(requests.filter(request => request === figure)).toHaveLength(1)
  await page.goto('/publication/3000')
  const legacyPhoto = page.getByAltText('Архивное фото')
  await expect(legacyPhoto).toHaveAttribute('src',legacy)
  await expect(legacyPhoto).not.toHaveAttribute('srcset',/.+/)
  await expectDecoded(legacyPhoto)
  expect(requests.filter(request => request === legacy)).toHaveLength(1)
})

test('cover removes broken media after finite CORS and original attempts', async ({page}) => {
  const requests = await mockArticle(page,'fail-all')
  await page.goto('/publication/6134')
  await expect(page.getByRole('heading',{name:'Проверка фото',level:1})).toBeVisible()
  await expect(page.locator('.reader-hero img')).toHaveCount(0)
  await expect(page.locator('.reader-hero')).not.toHaveClass(/reader-hero--covered/)
  expect(requests.filter(request => request === cover).length).toBeLessThanOrEqual(2)
  expect(requests.filter(request => request === cover).length).toBeGreaterThan(0)
})
