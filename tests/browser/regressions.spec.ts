import { expect, test } from '@playwright/test'

test('display title keeps its intended weight at the desktop breakpoint', async ({ page }) => {
  await page.goto('/showcase.html')
  for (const width of [1199, 1200, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    const title = page.getByRole('heading', { name: 'Витрина компонентов' })
    await expect(title).toHaveCSS('font-weight', '700')
  }
})

test('article listing keeps visible keyboard focus and does not offer unimplemented tags', async ({ page }) => {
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
  await expect(page.getByRole('button', { name: 'Теги' })).toHaveCount(0)
})
