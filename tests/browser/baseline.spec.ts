import { expect, test } from '@playwright/test'

test('showcase renders the shared design system and stable fixtures', async ({ page }) => {
  await page.goto('/showcase.html')
  await expect(page.getByRole('heading', { name: 'Витрина компонентов' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'BaseChip · фильтр' })).toBeVisible()
  const chip = page.getByRole('button', { name: 'Наука', exact: true }).first()
  await chip.click()
  await expect(chip).toHaveAttribute('aria-pressed', 'true')
  await chip.click()
  await expect(chip).toHaveAttribute('aria-pressed', 'false')
  const tap = await page.locator('html').evaluate(el => getComputedStyle(el).getPropertyValue('--size-tap').trim())
  expect(tap).toBe('44px')
  const screenshot = test.info().outputPath('showcase-baseline.png')
  await page.screenshot({ path: screenshot, fullPage: false, animations: 'disabled' })
  await test.info().attach('showcase-baseline', { path: screenshot, contentType: 'image/png' })
})
