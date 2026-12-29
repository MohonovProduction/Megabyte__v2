import { expect, test } from '@playwright/test'

test('display title keeps its intended weight at the desktop breakpoint', async ({ page }) => {
  await page.goto('/showcase.html')
  for (const width of [1199, 1200, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    const title = page.getByRole('heading', { name: 'Витрина компонентов' })
    await expect(title).toHaveCSS('font-weight', '700')
  }
})

test('article listing keeps visible keyboard focus and explains unavailable tag filtering', async ({ page }) => {
  await page.route('https://mbradio.ru/api/**', route => {
    const url = new URL(route.request().url())
    const body = url.pathname.includes('/authors') ? [] : { count: 1, results: [{ id: 1, title: 'Проверочная статья', description: 'Текст для проверки', published_date: '2026-12-01', topic: 'science' }] }
    return route.fulfill({ json: body, headers: { 'Access-Control-Allow-Origin': '*' } })
  })
  await page.goto('/articles')
  const article = page.getByRole('link', { name: /Проверочная статья/ })
  await expect(article).toBeVisible()
  await article.focus()
  await expect(article).toHaveCSS('outline-style', 'solid')
  if (await page.getByRole('button', { name: 'Фильтрация' }).isVisible()) {
    await page.getByRole('button', { name: 'Фильтрация' }).click()
  }
  const tags = page.getByRole('button', { name: 'Теги' })
  await expect(tags).toBeVisible()
  await expect(tags).toBeDisabled()
  await expect(tags).toHaveAccessibleDescription('Фильтр по тегам пока недоступен')
  await expect(page.getByText('Фильтр по тегам пока недоступен')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Авторы' })).toBeEnabled()
})

test('semantic accent follows a scoped theme, and catalog filter breakpoint changes at 1200px', async ({ page }) => {
  await page.goto('/showcase.html')
  const result = await page.evaluate(() => {
    const host = document.createElement('div'); host.className = 'reader-page'
    host.style.setProperty('--color-accent', 'rgb(12, 34, 56)')
    const swatch = document.createElement('span'); swatch.style.backgroundColor = 'var(--surface-accent)'
    host.appendChild(swatch); document.body.appendChild(host)
    const color = getComputedStyle(swatch).backgroundColor; host.remove(); return color
  })
  expect(result).toBe('rgb(12, 34, 56)')
  for (const width of [767, 768, 1199, 1200]) {
    await page.setViewportSize({ width, height: 900 })
    const group = page.locator('#catalog-filters .catalog-controls')
    await expect(group.getByRole('button', { name: 'Фильтрация' })).toHaveCount(width < 1200 ? 1 : 0)
  }
})

test('standalone chips, segment and button variants expose consistent states', async ({ page }) => {
  await page.goto('/showcase.html')
  const sample = page.locator('#base-button-demo')
  await expect(sample.getByRole('button', { name: 'Недоступная кнопка' })).toBeDisabled()
  const busy = sample.getByRole('button', { name: 'Занятая кнопка' })
  await expect(busy).toHaveAttribute('aria-busy', 'true')
  await busy.click({ force: true })
  await expect(sample.getByText('Нажатий: 0')).toBeVisible()
  await sample.getByRole('button', { name: 'Основная кнопка' }).click()
  await expect(sample.getByText('Нажатий: 1')).toBeVisible()
  await expect(sample.getByRole('link', { name: 'Ссылка-кнопка' })).toBeVisible()
  const removable = sample.getByRole('button', { name: 'Убрать Тема' })
  await expect(removable).not.toHaveAttribute('aria-pressed', /./)
  await sample.getByRole('button', { name: 'Второй' }).click()
  await expect(sample.getByRole('button', { name: 'Второй' })).toHaveAttribute('aria-pressed', 'true')
  await expect(sample.getByRole('button', { name: 'Первый' })).toHaveAttribute('aria-pressed', 'false')
})

test('card variants and avatar fallback own their geometry', async ({ page }) => {
  await page.goto('/showcase.html')
  const cards = page.locator('#article-card-demo')
  await expect(cards.locator('.editorial-card')).toHaveCount(4)
  await expect(cards.locator('.editorial-card--featured h2')).toBeVisible()
  await expect(cards.locator('.editorial-card--text img')).toHaveCount(0)
  await expect(cards.locator('.editorial-card--text .editorial-cover')).toHaveCount(0)
  const avatars = page.locator('#avatar-demo')
  await expect(avatars.locator('.avatar-image--chip').first()).toHaveCSS('inline-size', '24px')
  await expect(avatars.locator('.avatar-image--option').first()).toHaveCSS('inline-size', '32px')
  await expect(avatars.locator('.avatar-image--portrait').first()).toHaveCSS('inline-size', '48px')
  await expect(avatars.locator('.avatar-image--portrait').last().locator('.app-icon')).toBeVisible()
})

test('default home uses the shared featured and text ArticleCard variants', async ({ page }) => {
  await page.route('https://mbradio.ru/api/**', route => {
    const path = new URL(route.request().url()).pathname
    const results = Array.from({ length: 4 }, (_, i) => ({ id: i + 1, title: `Материал ${i + 1}`, description: 'Описание', published_date: '2026-12-01', topic: 'science' }))
    const payload = path === '/api/catalog/' ? { count: 4, results } : { count: 0, results: [], next: null }
    return route.fulfill({ json: payload, headers: { 'Access-Control-Allow-Origin': '*' } })
  })
  await page.goto('/')
  await expect(page.locator('.split-hero .editorial-card--featured h1#featured-title')).toHaveText('Материал 1')
  await expect(page.locator('.split-hero .editorial-card--text')).toHaveCount(3)
  await expect(page.locator('.split-hero .editorial-card--text img')).toHaveCount(0)
})

test('native dialog restores focus after Escape and close action', async ({ page }) => {
  await page.goto('/showcase.html')
  const opener = page.getByRole('button', { name: 'Открыть пример диалога' })
  await opener.click()
  const sheet = page.getByRole('dialog', { name: 'Пример панели' })
  await expect(sheet).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(sheet).not.toBeVisible()
  await expect(opener).toBeFocused()
  await opener.click()
  await sheet.getByRole('button', { name: 'Закрыть' }).click()
  await expect(sheet).not.toBeVisible()
  await expect(opener).toBeFocused()
})

test('article catalog uses shared status and list on empty response', async ({ page }) => {
  await page.route('https://mbradio.ru/api/**', route => route.fulfill({ json: route.request().url().includes('/authors') ? [] : { count: 0, results: [] }, headers: { 'Access-Control-Allow-Origin': '*' } }))
  await page.goto('/articles')
  await expect(page.locator('#article-catalog-list')).toBeAttached()
  await expect(page.locator('.catalog-tail .editorial-status')).toContainText('Ничего не найдено')
})

test('header search shares the input, restores focus on Escape and navigates to the catalog', async ({ page }) => {
  await page.route('https://mbradio.ru/api/**', route => route.fulfill({ json: route.request().url().includes('/authors') ? [] : { count: 0, results: [] }, headers: { 'Access-Control-Allow-Origin': '*' } }))
  await page.goto('/articles')
  const header = page.locator('.header')
  const trigger = header.getByRole('button', { name: 'Открыть поиск' })
  await trigger.click()
  const input = header.getByRole('searchbox', { name: 'Поиск по статьям' })
  await expect(input).toBeFocused()
  await input.press('Escape')
  await expect(trigger).toBeFocused()
  await trigger.click()
  await input.fill('дизайн')
  await header.getByRole('button', { name: 'Найти' }).click()
  await expect(page).toHaveURL(/\/articles\?q=/)
  const filter = page.getByRole('button', { name: 'Фильтрация' })
  if (await filter.isVisible()) await filter.click()
  await expect(page.locator('.catalog-search input').last()).toHaveValue('дизайн')
})

test('text playback and icon playback share cancel, pause and retry states', async ({ page }) => {
  await page.goto('/showcase.html')
  const sample = page.getByRole('region', { name: 'PodcastPlayButton · управление выпуском' })
  await expect(sample.getByRole('button', { name: /^Попробовать ещё раз:/ })).toBeVisible()
  await expect(sample.getByRole('button', { name: /^Повторить воспроизведение:/ })).toBeVisible()
  await sample.getByRole('button', { name: /^Слушать:/ }).click()
  await expect(sample.getByRole('button', { name: /^Пауза:/ }).first()).toBeVisible()
  await expect(sample.getByRole('button', { name: /^Отменить загрузку:/ })).toHaveCount(2)
})

test('reduced motion turns release cards without animation or pointer tilt', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/showcase.html')
  const section = page.locator('#section-intro-demo .release-hero--podcast')
  await section.getByRole('button', { name: 'Следующий выпуск' }).click()
  await expect(section.locator('.card.leaving')).toHaveCount(0)
  await expect(section.locator('.card').first()).toHaveCSS('animation-name', 'none')
  await section.locator('.stack').hover()
  await expect(section.locator('.stack')).not.toHaveAttribute('style', /--yaw/)
})
