import { expect, test, type Locator } from '@playwright/test'

async function expectOneFocusRing(input: Locator, wrapper: Locator, inset: boolean) {
  await expect(input).toBeFocused()
  await expect(input).toHaveCSS('outline-style', 'none')
  await expect(wrapper).toHaveCSS('outline-style', 'solid')
  await expect(wrapper).toHaveCSS('outline-width', '2px')
  if (inset) await expect(wrapper).toHaveCSS('outline-offset', '-2px')
}

test('search draws one focus ring in header and catalog on keyboard and pointer focus', async ({ page }) => {
  await page.route('https://mbradio.ru/api/**', route => route.fulfill({
    json: route.request().url().includes('/authors') ? [] : { count: 0, results: [] },
    headers: { 'Access-Control-Allow-Origin': '*' },
  }))
  await page.goto('/articles')
  const header = page.locator('.header')
  const trigger = header.getByRole('button', { name: 'Открыть поиск' })
  await trigger.focus()
  await expect(trigger).toHaveCSS('outline-style', 'solid')
  await trigger.press('Enter')
  const input = header.getByRole('searchbox', { name: 'Поиск по статьям' })
  const wrapper = header.locator('.catalog-search')
  await expectOneFocusRing(input, wrapper, true)
  // Measure layout rather than the transformed bounding box during header animation.
  const layoutSize = () => wrapper.evaluate(el => [(el as HTMLElement).offsetWidth, (el as HTMLElement).offsetHeight])
  const before = await layoutSize()
  await input.press('Tab')
  await expect(header.getByRole('button', { name: 'Найти' })).toBeFocused()
  await expect(wrapper).toHaveCSS('outline-style', 'none')
  await page.keyboard.press('Shift+Tab')
  await expectOneFocusRing(input, wrapper, true)
  expect(await layoutSize()).toEqual(before)
  await input.press('Tab')
  await input.click()
  await expectOneFocusRing(input, wrapper, true)
  await input.press('Escape')
  await expect(trigger).toBeFocused()

  const filter = page.getByRole('button', { name: 'Фильтрация' })
  if (await filter.isVisible()) await filter.click()
  const catalogWrapper = page.locator('.catalog-search:not(.catalog-search--header)')
  const catalogInput = catalogWrapper.getByRole('searchbox', { name: 'Поиск по статьям' })
  await catalogInput.focus()
  await expectOneFocusRing(catalogInput, catalogWrapper, false)
  await catalogInput.press('Tab')
  await expect(catalogWrapper).toHaveCSS('outline-style', 'none')
  await catalogInput.click()
  await expectOneFocusRing(catalogInput, catalogWrapper, false)
})
