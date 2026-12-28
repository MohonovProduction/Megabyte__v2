import { expect, test, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { makeDemoPdf } from '../../src/showcase/pdfFixture'

const newspaperCover = 'https://storage.yandexcloud.net/megabyte-media/pdf_covers/fixture-news.jpg'
const journalCover = 'https://storage.yandexcloud.net/megabyte-media/pdf_covers/fixture-journal.png'
const newspaper = { id: 292, title: 'Проверочная газета', date: '2026-07-01', cover: newspaperCover, type: 'newspaper' }
const journal = { id: 283, title: 'Проверочный журнал', date: '2026-07-01', cover: journalCover, type: 'newton' }
const img = readFileSync(new URL('../../public/favicon-96x96.png', import.meta.url))
const pdfUrl = 'https://storage.yandexcloud.net/megabyte-media/pdf/fixture.pdf'
const cors = { 'Access-Control-Allow-Origin': '*' }

async function mockPapers(page: Page, failOptimizer = false, pdf = false, pdfBody?: Buffer) {
  const requests: string[] = []
  page.on('request', request => requests.push(request.url()))
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (url.hostname === '127.0.0.1') return route.continue()
    if (url.hostname === 'mbradio.ru' && url.pathname === '/_next/image') {
      if (failOptimizer) return route.fulfill({ status: 503 })
      return route.fulfill({ body: img, contentType: 'image/png', headers: cors })
    }
    if (url.href === newspaperCover || url.href === journalCover) {
      return route.fulfill({ body: img, contentType: 'image/png', headers: cors })
    }
    if (url.href === pdfUrl) {
      // Hold the original PDF request so cover loading is independently observable.
      await new Promise(resolve => setTimeout(resolve, 1200))
      return route.fulfill({ body: pdfBody ?? 'invalid PDF fixture', contentType: 'application/pdf', headers: cors })
    }
    if (url.hostname !== 'mbradio.ru' || !url.pathname.startsWith('/api/')) return route.abort()
    const list = (items: unknown[]) => ({ count: items.length, results: items, next: null })
    let json: unknown = list([])
    if (url.pathname === '/api/papers/292') json = { ...newspaper, pdf: pdf ? pdfUrl : undefined }
    else if (url.pathname === '/api/papers/283') json = { ...journal, pdf: pdf ? pdfUrl : undefined }
    else if (url.pathname.startsWith('/api/papers/newspaper')) json = list([newspaper])
    else if (url.pathname.startsWith('/api/papers/newton')) json = list([journal])
    return route.fulfill({ json, headers: cors })
  })
  return requests
}

test('paper archives and home cover stacks load responsive optimizer candidates', async ({ page }) => {
  const requests = await mockPapers(page)
  for (const [path, original] of [['/paper-materials/newspaper', newspaperCover], ['/paper-materials/newtone', journalCover]]) {
    await page.goto(path)
    const cover = page.locator('.editorial-card--paper img').first()
    await cover.scrollIntoViewIfNeeded()
    await expect(cover).toHaveAttribute('srcset', /256w.*384w.*640w.*828w/)
    await expect.poll(() => cover.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
    expect(await cover.evaluate((img: HTMLImageElement) => new URL(img.currentSrc).searchParams.get('url'))).toBe(original)
    await expect(cover).toHaveAttribute('loading', 'lazy')
  }
  await page.goto('/')
  const covers = page.locator('.release-hero--newspaper img, .release-hero--newton img')
  await expect(covers).toHaveCount(2)
  for (const cover of await covers.all()) {
    await cover.scrollIntoViewIfNeeded()
    await expect(cover).toHaveAttribute('sizes', /352px/)
    await expect.poll(() => cover.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
  }
  expect(requests).not.toContain(newspaperCover)
  expect(requests).not.toContain(journalCover)
})

test('archive and release stack gracefully fall back to original cover when optimizer fails', async ({ page }) => {
  await mockPapers(page, true)
  await page.goto('/paper-materials/newtone')
  const cover = page.locator('.editorial-card--paper img').first()
  await page.locator('.editorial-card--paper').first().scrollIntoViewIfNeeded()
  await expect(cover).toHaveAttribute('src', journalCover)
  await expect(cover).not.toHaveAttribute('srcset', /.+/)
  await expect.poll(() => cover.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
  await page.goto('/')
  const hero = page.locator('.release-hero--newspaper img').first()
  await page.locator('.release-hero--newspaper').scrollIntoViewIfNeeded()
  await expect(hero).toHaveAttribute('src', newspaperCover)
  await expect(hero).not.toHaveAttribute('srcset', /.+/)
  await expect.poll(() => hero.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
})

test('reader retains optimized preview and original PDF link after PDF loading failure', async ({ page }) => {
  const requests = await mockPapers(page, false, true)
  await page.goto('/paper-materials/newspaper/292')
  const preview = page.locator('.pdf-sheet--preview img')
  await expect(preview).toHaveAttribute('srcset', /1920w/)
  await expect(preview).toHaveAttribute('fetchpriority', 'high')
  await expect(page.getByRole('alert')).toContainText('Не удалось показать выпуск.')
  await expect(page.getByRole('link', { name: 'Открыть PDF' })).toHaveAttribute('href', pdfUrl)
  await expect.poll(() => preview.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
  expect(requests).not.toContain(newspaperCover)
  expect(requests).toContain(pdfUrl)
})

test('reader keeps fallback when asynchronous reader mounts and PDF fails', async ({ page }) => {
  await mockPapers(page, true, true)
  await page.goto('/paper-materials/newtone/283')
  const preview = page.locator('.pdf-sheet--preview img')
  await expect(preview).toHaveAttribute('src', journalCover)
  await expect(preview).not.toHaveAttribute('srcset', /.+/)
  await expect(page.getByRole('alert')).toContainText('Не удалось показать выпуск.')
  await expect.poll(() => preview.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
})

test('optimized issue preview hands off to the real PDF canvas without downloading original cover', async ({ page }) => {
  const blobUrl = makeDemoPdf()
  const pdfBody = Buffer.from(await (await fetch(blobUrl)).arrayBuffer())
  URL.revokeObjectURL(blobUrl)
  const requests = await mockPapers(page, false, true, pdfBody)
  await page.goto('/paper-materials/newspaper/292')
  await expect(page.locator('.pdf-sheet--preview img')).toHaveAttribute('srcset', /1920w/)
  await expect(page.locator('.pdf-sheet canvas').first()).toBeVisible({ timeout: 15_000 })
  await expect(page.locator('.pdf-sheet').first()).toHaveAttribute('aria-busy', 'false')
  expect(requests).toContain(pdfUrl)
  expect(requests).not.toContain(newspaperCover)
})
