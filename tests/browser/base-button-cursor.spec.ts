import {expect, test} from '@playwright/test'

test('BaseButton has actionable, disabled and busy cursors in the showcase', async ({page}) => {
  await page.goto('/showcase.html')
  const demo = page.locator('#base-button-demo')
  for (const name of ['Основная кнопка', 'Вторичная кнопка', 'Прозрачная кнопка']) {
    const button = demo.getByRole('button', {name})
    await button.hover()
    await expect(button).toHaveCSS('cursor','pointer')
  }
  const link = demo.getByRole('link', {name: 'Ссылка-кнопка'})
  await link.hover()
  await expect(link).toHaveCSS('cursor','pointer')
  await expect(demo.getByRole('button', {name: 'Недоступная кнопка'})).toHaveCSS('cursor','default')
  await expect(demo.getByRole('button', {name: 'Занятая кнопка'})).toHaveCSS('cursor','progress')
})
