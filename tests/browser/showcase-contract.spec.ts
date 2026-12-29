import { expect, test } from '@playwright/test'
import { readFileSync, readdirSync } from 'node:fs'

test('all central tokens are listed exactly once, registry links resolve and fixture requests stay local', async ({ page }) => {
  const external: string[] = []
  page.on('request', request => {
    if (/^https?:/.test(request.url()) && !request.url().startsWith('http://127.0.0.1:4173')) external.push(request.url())
  })
  await page.goto('/showcase.html')
  const source = new URL('../../src/assets/styles/', import.meta.url)
  const names = [...new Set(readdirSync(source).filter(name => /^tokens.*\.css$/.test(name))
    .flatMap(name => [...readFileSync(new URL(name, source), 'utf8').matchAll(/(--[\w-]+)\s*:/g)].map(match => match[1])))].sort()
  const tokens = page.locator('[data-token]')
  await expect(tokens).toHaveCount(names.length)
  expect((await tokens.evaluateAll(nodes => nodes.map(node => node.getAttribute('data-token')))).sort()).toEqual(names)
  const missing = await page.locator('.registry a[href^="#"]').evaluateAll(links => links.map(link => link.getAttribute('href')!.slice(1)).filter(anchor => !document.getElementById(anchor)))
  expect(missing).toEqual([])
  await expect(page.locator('#article-body-demo .reader-byline li')).toHaveCount(2)
  await expect(page.locator('#hero-tabs-demo .editorial-card--featured')).toBeVisible()
  await page.locator('#hero-tabs-demo').getByRole('button', { name: 'Большие истории' }).click()
  await expect(page.locator('#hero-tabs-demo .story')).toHaveCount(3)
  await expect(page.locator('#hero-tabs-demo .hero-primary__panel:not([inert]) .editorial-card--featured')).toBeVisible()
  await expect(page.locator('#hero-tabs-demo .story .editorial-cover')).toHaveCount(0)
  await page.locator('#podcast-rail-demo').getByRole('button', { name: 'Серии', exact: true }).click()
  await expect(page.locator('#series-list .series-card')).toBeVisible()
  expect(external).toEqual([])
})

test('PDF preview renders a local page, downloads it and recovers from malformed data', async ({ page }) => {
  await page.goto('/showcase.html')
  const sample = page.locator('#pdf-reader-demo')
  await sample.getByRole('button', { name: 'Открыть PDF', exact: true }).click()
  await sample.locator('.pdf-reader .pdf-sheet').scrollIntoViewIfNeeded()
  await expect(sample.locator('canvas')).toBeVisible({ timeout: 15_000 })
  await expect(sample.locator('.pdf-reader .pdf-sheet')).toHaveAttribute('aria-busy', 'false', { timeout: 15_000 })
  const download = page.waitForEvent('download')
  await sample.getByRole('button', { name: 'Скачать PDF' }).click()
  expect((await download).suggestedFilename()).toMatch(/\.pdf$/)
  await sample.getByRole('button', { name: 'Ошибка чтения PDF' }).click()
  await expect(sample.getByRole('alert')).toContainText('Не удалось показать выпуск.')
  await sample.getByRole('button', { name: 'Открыть PDF', exact: true }).click()
  await sample.locator('.pdf-reader .pdf-sheet').scrollIntoViewIfNeeded()
  await expect(sample.locator('.pdf-reader .pdf-sheet')).toHaveAttribute('aria-busy', 'false', { timeout: 15_000 })
})

test('article TOC closes native dialog and transfers focus to selected heading', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.route('https://mbradio.ru/api/**', route => {
    const path = new URL(route.request().url()).pathname
    const response = path.endsWith('/recommended/') ? [] : {
      id: 1, title: 'Проверка оглавления', generation: 2, tag: [], authors: [],
      body: { blocks: [
        { type: 'header', data: { text: 'Начало', level: 2 } },
        { type: 'paragraph', data: { text: 'Первый параграф. '.repeat(80) } },
        { type: 'header', data: { text: 'Продолжение', level: 2 } },
        { type: 'paragraph', data: { text: 'Второй параграф.' } },
      ] },
    }
    return route.fulfill({ json: response, headers: { 'Access-Control-Allow-Origin': '*' } })
  })
  await page.goto('/publication/1')
  const trigger = page.getByRole('button', { name: 'Оглавление', exact: true })
  await trigger.click()
  const dialog = page.getByRole('dialog', { name: 'Оглавление' })
  await expect(dialog).toBeVisible()
  await dialog.getByRole('link', { name: 'Продолжение' }).click()
  await expect(dialog).not.toBeVisible()
  await expect(page.locator('.reader-prose h2[id^="section-"]').nth(1)).toBeFocused()
  await trigger.click()
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
})

test('legacy home remains navigable with shared controls', async ({ page }) => {
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    if (url.hostname === '127.0.0.1') return route.continue()
    if (url.hostname !== 'mbradio.ru' || !url.pathname.startsWith('/api/')) return route.abort()
    const result = Array.from({ length: 4 }, (_, i) => ({ id: i + 1, title: 'Архивный материал ' + (i + 1) }))
    return route.fulfill({ json: { count: 4, results: url.pathname.includes('catalog') ? result : [], next: null }, headers: { 'Access-Control-Allow-Origin': '*' } })
  })
  await page.goto('/?hero=old')
  await expect(page.locator('.editorial-section--hero')).toBeVisible()
  await expect(page.locator('.hero-nav .ds-button')).toHaveCount(4)
  await expect(page.locator('.hero-cards .editorial-card').first()).toBeVisible()
})
