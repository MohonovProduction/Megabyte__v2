import {expect, test, type Page} from '@playwright/test'

const cors = {'Access-Control-Allow-Origin': '*'}
const article = {
  id: 1, title: 'Проверочный материал', topic: 'science', published_date: '2026-12-01', generation: 2, tag: [], authors: [],
  body: {blocks: [
    {type: 'header', data: {text: 'Начало', level: 2}},
    {type: 'paragraph', data: {text: 'Текст редакционного материала. '.repeat(80)}},
    {type: 'header', data: {text: 'Продолжение', level: 2}},
    {type: 'paragraph', data: {text: 'Следующий параграф. '.repeat(60)}},
  ]},
}
const author = {id: 1, name: 'Редактор Анна', role: 'Редактор', socials: []}
const series = {id: 1, title: 'Проверочная серия', description: 'Проверка', episodes_count: 1, series: [
  {id: 1, title: 'Первый выпуск', releaseDate: '2026-12-01', source: 'https://fixture.invalid/episode.mp3'},
]}
const list = (items: unknown[]) => ({count: items.length, results: items, next: null})

async function installFixture(page: Page) {
  await page.emulateMedia({reducedMotion: 'reduce'})
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    if (url.hostname === '127.0.0.1') return route.continue()
    if (url.hostname !== 'mbradio.ru' || !url.pathname.startsWith('/api/')) return route.abort()
    const path = url.pathname
    const data = path === '/api/catalog/articles/1' ? article :
      path.endsWith('/recommended/') ? [{...article, id: 2, title: 'Похожий материал'}] :
      path === '/api/catalog/' || path.endsWith('/articles/') ? list([article]) :
      path === '/api/authors/1' ? author : path === '/api/authors/' ? [{name_plural: 'Редакторы', users: [author]}] :
      path === '/api/podcasts/1' ? series : path === '/api/podcasts/' ? list([series]) : list([])
    return route.fulfill({json: data, headers: cors})
  })
}

async function checkHeadings(page: Page, hidden: boolean) {
  const headings = page.locator('.anchor-heading')
  await expect(headings.first()).toBeVisible()
  await expect.poll(() => headings.evaluateAll((nodes, hidden) => nodes.every(node => {
    const button = node.querySelector<HTMLElement>('.anchor-heading__button')!
    const title = node.querySelector<HTMLElement>('.anchor-heading__title')!
    const rect = node.getBoundingClientRect()
    const buttonCSS = getComputedStyle(button)
    return buttonCSS.display === (hidden ? 'none' : 'grid') &&
      (button.getClientRects().length === 0) === hidden && Math.abs(title.getBoundingClientRect().left - rect.left) < 1
  }), hidden)).toBe(true)
  const geometry = await headings.evaluateAll(nodes => nodes.map(node => {
    const button = node.querySelector<HTMLElement>('.anchor-heading__button')!
    const title = node.querySelector<HTMLElement>('.anchor-heading__title')!
    const rect = node.getBoundingClientRect()
    return {display: getComputedStyle(button).display, position: getComputedStyle(button).position,
      leftGap: title.getBoundingClientRect().left - rect.left, tabIndex: (node as HTMLElement).tabIndex,
      id: node.id, label: node.getAttribute('aria-labelledby'), titleId: title.id,
      iconScale: getComputedStyle(button.querySelector('.app-icon')!).scale}
  }))
  for (const m of geometry) {
    expect(m.display).toBe(hidden ? 'none' : 'grid')
    expect(m.position).toBe('absolute')
    expect(Math.abs(m.leftGap)).toBeLessThan(1)
    expect(m.tabIndex).toBe(-1)
    expect(m.id).toBeTruthy()
    expect(m.label).toBe(m.titleId)
    expect(m.iconScale).toBe('none')
  }
  await expect(page.getByRole('button', {name: 'Скопировать ссылку на раздел'})).toHaveCount(hidden ? 0 : geometry.length)
}

test('link icon has no mobile layout, accessibility or tab stop at the content breakpoint', async ({page}) => {
  await installFixture(page)
  await page.goto('/about')
  await expect(page.locator('.anchor-heading')).toHaveCount(4)
  await expect(page.locator('#official')).toHaveCount(0)
  const heading = page.locator('#formats')
  const button = heading.locator('.anchor-heading__button')
  for (const width of [320, 390, 767, 768, 1440]) {
    await page.setViewportSize({width, height: 900})
    await checkHeadings(page, width < 768)
    await heading.focus()
    await page.keyboard.press('Tab')
    if (width < 768) {
      await expect(button).not.toBeFocused()
      await expect(button).not.toBeVisible()
    } else {
      await expect(button).toBeFocused()
      await expect(button).toHaveCSS('opacity', '1')
    }
  }
})

test('fractional iframe width follows the actual shared content media query', async ({page}) => {
  await installFixture(page)
  await page.setViewportSize({width: 1440, height: 900})
  await page.goto('/about')
  await page.evaluate(() => {
    const frame = document.createElement('iframe')
    frame.id = 'fractional-content-frame'
    frame.src = '/about'
    frame.style.cssText = 'display:block;width:767.5px;height:600px;border:0'
    document.body.append(frame)
  })
  const frame = page.frameLocator('#fractional-content-frame')
  const heading = frame.locator('#formats')
  await expect(heading).toBeVisible()
  const metrics = await heading.evaluate(node => ({
    frameWidth: window.frameElement!.getBoundingClientRect().width,
    viewportWidth: window.innerWidth,
    compact: matchMedia('(width < 768px)').matches,
    wide: matchMedia('(min-width: 768px)').matches,
    display: getComputedStyle(node.querySelector('.anchor-heading__button')!).display,
  }))
  expect(metrics.frameWidth).toBe(767.5)
  // Browser engines can round an embedded fractional box to an integer
  // CSS viewport. Check the actual content query, not an assumed viewport.
  expect(metrics.compact).toBe(metrics.viewportWidth < 768)
  expect(metrics.wide).toBe(!metrics.compact)
  expect(metrics.display).toBe(metrics.compact ? 'none' : 'grid')
  await page.locator('#fractional-content-frame').evaluate(node => { (node as HTMLElement).style.width = '767px' })
  await expect(heading.locator('.anchor-heading__button')).toHaveCSS('display', 'none')
  await page.locator('#fractional-content-frame').evaluate(node => { (node as HTMLElement).style.width = '768px' })
  await expect(heading.locator('.anchor-heading__button')).toHaveCSS('display', 'grid')
})

test('shared headings keep the same responsive behavior on all production entry points and showcase', async ({page}) => {
  test.setTimeout(60_000)
  await installFixture(page)
  for (const [path, id] of [
    ['/', 'feed-title'], ['/about', 'formats'], ['/legal', 'official'], ['/authors/1', 'author-publications-title'],
    ['/podcasts', 'podcast-series-heading'], ['/podcasts/1', 'episodes'], ['/publication/1', 'related-title'],
    ['/showcase.html', 'anchor-heading-demo'],
  ]) {
    await page.setViewportSize({width: 390, height: 844})
    await page.goto(path)
    await expect(page.locator(`#${id}`)).toBeVisible()
    if (path === '/legal') {
      await expect(page.locator('#cookie-policy-title')).toBeVisible()
      await expect(page.locator('.anchor-heading')).toHaveCount(2)
    }
    await checkHeadings(page, true)
    await page.setViewportSize({width: 1440, height: 900})
    await checkHeadings(page, false)
  }
})

test('title tap on mobile still copies its URL, and fallback/TOC/direct hash preserve the heading target', async ({page}, testInfo) => {
  await installFixture(page)
  await page.addInitScript(() => {
    const state = window as Window & {copiedLink?: string; rejectCopy?: boolean}
    Object.defineProperty(navigator, 'clipboard', {configurable: true, value: {
      writeText: async (url: string) => {
        if (state.rejectCopy) throw new DOMException('Denied', 'NotAllowedError')
        state.copiedLink = url
      },
    }})
  })
  await page.setViewportSize({width: 390, height: 844})
  await page.goto('/publication/1')
  const heading = page.getByRole('heading', {name: 'Продолжение', level: 2})
  await expect(heading).toBeVisible()
  const id = (await heading.getAttribute('id'))!
  const link = new URL(page.url())
  link.hash = encodeURIComponent(id)
  const title = heading.locator('.anchor-heading__title')
  const tap = () => testInfo.project.name === 'mobile' ? title.tap() : title.click()
  await tap()
  await expect.poll(() => page.evaluate(() => (window as Window & {copiedLink?: string}).copiedLink)).toBe(link.href)
  await expect(heading.getByRole('status')).toHaveText('Ссылка скопирована')
  await page.evaluate(() => { (window as Window & {rejectCopy?: boolean}).rejectCopy = true })
  await tap()
  const manual = heading.getByRole('textbox')
  await expect(manual).toBeFocused()
  await expect(manual).toHaveValue(link.href)
  await heading.getByRole('button', {name: 'Закрыть'}).click()
  await expect(manual).toHaveCount(0)
  await expect(heading).toBeFocused()
  const toc = page.getByRole('button', {name: 'Оглавление', exact: true})
  await toc.click()
  const dialog = page.getByRole('dialog', {name: 'Оглавление'})
  const tocLink = dialog.getByRole('link', {name: 'Продолжение'})
  await expect(tocLink).toHaveAttribute('href', '#' + id)
  await tocLink.click()
  await expect(heading).toBeFocused()
  // Load the direct hash from a different route, not from already-scrolled content.
  await page.goto('/about')
  await page.goto(link.href)
  await expect(heading).toBeVisible()
  await expect.poll(() => heading.evaluate(node => node.getBoundingClientRect().top < window.innerHeight && node.getBoundingClientRect().bottom > 0)).toBe(true)
  expect(new URL(page.url()).hash).toBe(link.hash)
  await page.setViewportSize({width: 1440, height: 900})
  const button = heading.getByRole('button', {name: 'Скопировать ссылку на раздел'})
  await button.focus()
  await expect(button).toHaveCSS('opacity', '1')
  await button.click()
  await expect.poll(() => page.evaluate(() => (window as Window & {copiedLink?: string}).copiedLink)).toBe(link.href)
})
