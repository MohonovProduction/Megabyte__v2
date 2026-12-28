import { expect, test } from '@playwright/test'

test('Tailwind utilities use existing token values and dynamic accents without a second theme', async ({ page }) => {
  await page.goto('/showcase.html')
  const primary = page.locator('#base-button-demo').getByRole('button', { name: 'Основная кнопка' })
  await expect(primary).toHaveCSS('min-block-size', '44px')
  await expect(primary).toHaveCSS('padding-inline-start', '16px')
  await expect(primary).toHaveCSS('border-radius', '999px')
  await expect(primary).toHaveCSS('font-weight', '600')
  await expect(primary).toHaveCSS('font-size', '13px')
  await expect.poll(() => primary.evaluate(el => getComputedStyle(el, '::before').backgroundColor)).toBe('rgb(181, 43, 29)')
  const result = await page.evaluate(() => {
    const parent = document.createElement('div')
    parent.className = 'reader-page'
    parent.style.setProperty('--color-accent', 'rgb(12, 34, 56)')
    const child = document.createElement('div')
    child.className = 'tw:bg-accent tw:min-h-tap tw:rounded-pill tw:px-4 tw:type-body'
    parent.append(child)
    document.body.append(parent)
    const style = getComputedStyle(child)
    const values = { background: style.backgroundColor, minHeight: style.minHeight, radius: style.borderRadius, padding: style.paddingInlineStart, fontSize: style.fontSize }
    parent.remove()
    return values
  })
  expect(result).toEqual({ background: 'rgb(12, 34, 56)', minHeight: '44px', radius: '999px', padding: '16px', fontSize: '16px' })
})
