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

test('footer reuses the shared brand logo with light tone and a home link', async ({ page }) => {
  await mockApi(page)
  await page.goto('/articles')
  const headerLogo = page.locator('.header .brand img')
  const brandLink = page.locator('.footer').getByRole('link', { name: 'Мегабайт Медиа', exact: true })
  const logo = brandLink.getByRole('img', { name: 'Мегабайт Медиа', exact: true })
  await expect(brandLink).toHaveAttribute('href', '/')
  await expect(logo).toBeVisible()
  expect(await logo.getAttribute('src')).toEqual(await headerLogo.getAttribute('src'))
  await expect(headerLogo).toHaveCSS('filter', 'brightness(0)')
  await expect(logo).toHaveCSS('filter', 'brightness(0) invert(1)')
  await expect.poll(() => logo.evaluate(element => (element as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
  const footer = page.locator('.footer__inner')
  for (const width of [390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    const logoBox = await logo.boundingBox()
    const footerBox = await footer.boundingBox()
    expect(logoBox).not.toBeNull()
    expect(footerBox).not.toBeNull()
    expect(logoBox!.x).toBeGreaterThanOrEqual(footerBox!.x)
    expect(logoBox!.x + logoBox!.width).toBeLessThanOrEqual(footerBox!.x + footerBox!.width)
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)).toBe(true)
  }
  await brandLink.focus()
  await expect(brandLink).toHaveCSS('outline-style', 'solid')
  await brandLink.press('Enter')
  await expect(page).toHaveURL(/\/$/)
  await expect(page.locator('.footer__brand')).toBeVisible()
})
