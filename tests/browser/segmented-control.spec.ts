import { expect, test } from '@playwright/test'

test('icon segments form one rounded, accessible, exclusively selected toggle group', async ({ page }) => {
  await page.goto('/showcase.html')
  const group = page.getByRole('group', { name: 'Пример режимов чтения' })
  const single = group.getByRole('button', { name: 'Одна страница' })
  const spread = group.getByRole('button', { name: 'Две страницы' })
  const flip = group.getByRole('button', { name: 'Перелистывание' })
  await expect(group.getByRole('button')).toHaveCount(3)
  await expect(group).toHaveCSS('border-radius', '999px')
  await expect(group).toHaveCSS('padding', '4px')
  await expect(group).toHaveCSS('gap', '4px')
  await expect(group).toHaveCSS('width', '148px')
  for (const button of [single, spread, flip]) {
    const icon = button.locator('.app-icon')
    await expect(button).toHaveCSS('width', '44px')
    await expect(button).toHaveCSS('height', '44px')
    await expect(icon).toHaveAttribute('aria-hidden', 'true')
  }
  await expect(single).toHaveAttribute('aria-pressed', 'true')
  await expect(group.getByRole('button', { pressed: true })).toHaveCount(1)
  if (await page.evaluate(() => matchMedia('(hover: hover)').matches)) {
    await spread.hover()
    const activeBackground = await group.locator('.segmented-control__indicator').evaluate(el => getComputedStyle(el).backgroundColor)
    await expect.poll(() => spread.evaluate(button => getComputedStyle(button, '::before').backgroundColor)).not.toBe(activeBackground)
  }
  await single.focus()
  await expect(single).toHaveCSS('outline-style', 'solid')
  // Arrow keys choose an adjacent option and must not reach a surrounding reader.
  await page.locator('#base-button-demo').evaluate(node => {
    node.addEventListener('keydown', () => node.setAttribute('data-bubbled-key', 'true'))
  })
  await single.press('ArrowRight')
  await expect(spread).toBeFocused()
  await expect(spread).toHaveAttribute('aria-pressed', 'true')
  await expect(single).toHaveAttribute('aria-pressed', 'false')
  await expect(page.locator('#base-button-demo')).not.toHaveAttribute('data-bubbled-key', 'true')
  await spread.press('End')
  await expect(flip).toBeFocused()
  await expect(flip).toHaveAttribute('aria-pressed', 'true')
  await flip.press('Home')
  await expect(single).toBeFocused()
  await expect(single).toHaveAttribute('aria-pressed', 'true')
  await flip.click()
  await expect(flip).toHaveAttribute('aria-pressed', 'true')
  await expect(group.getByRole('button', { pressed: true })).toHaveCount(1)
  await expect(group).toHaveCSS('width', '148px')
})

test('icon group skips disabled options and default text group keeps its original contract', async ({ page }) => {
  await page.goto('/showcase.html')
  const icons = page.getByRole('group', { name: 'Пример недоступного режима' })
  const single = icons.getByRole('button', { name: 'Одна страница' })
  const disabled = icons.getByRole('button', { name: 'Две страницы' })
  const flip = icons.getByRole('button', { name: 'Перелистывание' })
  await expect(disabled).toBeDisabled()
  await single.focus()
  await single.press('ArrowRight')
  await expect(flip).toBeFocused()
  await expect(flip).toHaveAttribute('aria-pressed', 'true')
  await expect(disabled).toHaveAttribute('aria-pressed', 'false')

  const text = page.getByRole('group', { name: 'Пример сегментов' })
  await expect(text).toHaveClass(/switches/)
  await expect(text).toHaveCSS('gap', '8px')
  await expect(text.getByRole('button', { name: 'Первый' })).toHaveClass(/base-chip--segment/)
  await expect(text.locator('.icon-button')).toHaveCount(0)
  await text.getByRole('button', { name: 'Второй' }).click()
  await expect(text.getByRole('button', { name: 'Второй' })).toHaveAttribute('aria-pressed', 'true')
  await expect(text.getByRole('button', { name: 'Первый' })).toHaveAttribute('aria-pressed', 'false')
})

test('podcast detail keeps text-only sorting and reorders episodes', async ({ page }) => {
  await page.route('https://mbradio.ru/api/**', route => {
    const path = new URL(route.request().url()).pathname
    const json = path === '/api/podcasts/1' ? {
      id: 1, title: 'Проверочная серия', description: 'Проверка подкастов', episodes_count: 2,
      series: [
        { id: 1, title: 'Новый выпуск', releaseDate: '2026-12-01', source: 'https://fixture.invalid/episode-1.mp3' },
        { id: 2, title: 'Старый выпуск', releaseDate: '2026-11-01', source: 'https://fixture.invalid/episode-2.mp3' },
      ],
    } : { count: 0, results: [], next: null }
    return route.fulfill({ json, headers: { 'Access-Control-Allow-Origin': '*' } })
  })
  await page.route('https://fixture.invalid/**', route => route.abort())
  await page.goto('/podcasts/1')
  const sort = page.getByRole('group', { name: 'Сортировка выпусков' })
  const newest = sort.getByRole('button', { name: 'Сначала новые' })
  const oldest = sort.getByRole('button', { name: 'Сначала старые' })
  await expect(sort).toHaveClass(/switches/)
  await expect(newest).toHaveClass(/base-chip--segment/)
  await expect(newest).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.episode-list .episode-card').first()).toContainText('Новый выпуск')
  await oldest.click()
  await expect(oldest).toHaveAttribute('aria-pressed', 'true')
  await expect(newest).toHaveAttribute('aria-pressed', 'false')
  await expect(page.locator('.episode-list .episode-card').first()).toContainText('Старый выпуск')
})
