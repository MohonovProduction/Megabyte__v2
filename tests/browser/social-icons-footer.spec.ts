import { expect, test } from '@playwright/test'

const socials = [
  { label: 'Мегабайт во ВКонтакте', href: 'https://vk.com/mb.news', symbol: 'groups', text: 'ВКонтакте' },
  { label: 'Мегабайт на YouTube', href: 'https://www.youtube.com/channel/UCegddXXdbb8UqwLtjkjCTxA', symbol: 'play_circle', text: 'YouTube' },
  { label: 'Мегабайт в Telegram', href: 'https://t.me/megabyte_media', symbol: 'send', text: 'Telegram' },
]

async function mockApi(page: import('@playwright/test').Page) {
  await page.route('https://mbradio.ru/api/**', route =>
    route.fulfill({ json: { count: 0, results: [], next: null }, headers: { 'Access-Control-Allow-Origin': '*' } }))
}

test('social links use local Material Symbols and retain network names and targets', async ({ page }) => {
  await mockApi(page)
  // The navigation intentionally hides social icons at compact widths.
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/articles')
  for (const { label, href, symbol, text } of socials) {
    const link = page.locator('.header').getByRole('link', { name: label })
    await expect(link).toBeVisible()
    await expect(link).toHaveAttribute('href', href)
    const icon = link.locator('.app-icon.material-symbols-rounded')
    await expect(icon).toHaveText(symbol)
    await expect(icon).toHaveAttribute('aria-hidden', 'true')
    // A ligature unavailable in a subset would show clipped plain text.
    const shapedWidth = await icon.evaluate(async element => {
      await document.fonts.ready
      const style = getComputedStyle(element)
      const context = document.createElement('canvas').getContext('2d')!
      context.font = `${style.fontSize} ${style.fontFamily}`
      return context.measureText(element.textContent ?? '').width / parseFloat(style.fontSize)
    })
    expect(shapedWidth).toBeGreaterThan(0.7)
    expect(shapedWidth).toBeLessThan(1.3)
    await expect(page.locator('.footer').getByRole('link', { name: text, exact: true })).toHaveAttribute('href', href)
  }
  await page.setViewportSize({ width: 390, height: 844 })
  for (const { label, text } of socials) {
    await expect(page.locator('.header').getByRole('link', { name: label, includeHidden: true })).toBeHidden()
    await expect(page.locator('.footer').getByRole('link', { name: text, exact: true })).toBeVisible()
  }
})
