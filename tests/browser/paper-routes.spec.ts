import { expect, test } from '@playwright/test'

const newspaper = { id: 291, title: 'Газета 392', type: 'newspaper', date: '2026-11-30' }
const journal = { id: 283, title: 'NewTone 58', type: 'newton', date: '2026-06-15' }

test('canonical paper categories and production URLs resolve to the right archive and issue', async ({page}) => {
  const requests: string[] = []
  await page.route('https://mbradio.ru/api/**', route => {
    const path = new URL(route.request().url()).pathname
    requests.push(path)
    const issue = path === '/api/papers/291' ? newspaper : path === '/api/papers/283' ? journal : undefined
    const list = path.startsWith('/api/papers/newton/') ? [journal] : path.startsWith('/api/papers/newspaper/') ? [newspaper] : []
    const missing = path === '/api/papers/999'
    return route.fulfill({ json: issue ?? { count: list.length, results: list, next: null }, status: missing ? 404 : 200,
      headers: {'Access-Control-Allow-Origin': '*'} })
  })
  for (const [legacy, canonical, title] of [
    ['/newspapers/', '/paper-materials/newspaper', newspaper.title],
    ['/newspapers?tab=newspaper', '/paper-materials/newspaper', newspaper.title],
    ['/newspapers?tab=newtone', '/paper-materials/newtone', journal.title],
  ]) {
    await page.goto(legacy)
    await expect(page).toHaveURL(new RegExp(canonical + '$'))
    await expect(page.getByRole('link', {name: new RegExp(title)})).toBeVisible()
    await expect(page.locator('.switches [aria-current="page"]')).toHaveCount(1)
    await expect(page.locator('main h1')).toHaveCount(1)
    await expect(page.locator('main h1')).toHaveText(canonical.endsWith('/newtone') ? 'Журнал NewTone' : 'Газета')
    await expect(page.locator('main').getByRole('heading', {name: 'На бумаге', exact: true})).toHaveCount(0)
    await expect(page.locator('.header .nav a[href="/paper-materials"]')).toHaveClass(/router-link-active/)
  }
  await page.getByRole('link', {name: 'Газета', exact: true}).first().click()
  await expect(page).toHaveURL(/\/paper-materials\/newspaper$/)
  await page.goBack()
  await expect(page).toHaveURL(/\/paper-materials\/newtone$/)
  for (const [ref, canonical, issue] of [
    ['/newspapers/291', '/paper-materials/newspaper/291', newspaper],
    ['/newspapers/283', '/paper-materials/newtone/283', journal],
    ['/paper-materials/newspaper/283', '/paper-materials/newtone/283', journal],
  ] as const) {
    requests.length = 0
    await page.goto(ref)
    await expect(page).toHaveURL(new RegExp(canonical + '$'))
    await expect(page.getByRole('heading', { name: issue.title })).toBeVisible()
    await expect(page).toHaveTitle(issue.title + ' — Мегабайт')
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', new RegExp(canonical + '$'))
    expect(requests.filter(path => path === '/api/papers/' + issue.id)).toHaveLength(1)
    await expect(page.getByRole('link', {name: 'К архиву'})).toHaveAttribute('href', canonical.slice(0, canonical.lastIndexOf('/')))
    await page.reload()
    await expect(page.getByRole('heading', {name: issue.title})).toBeVisible()
    await expect(page.getByRole('link', {name: 'К архиву'})).toHaveAttribute('href', canonical.slice(0, canonical.lastIndexOf('/')))
  }
  await page.goto('/newspapers/999')
  await expect(page.getByRole('heading', {name: 'Выпуск не найден'})).toBeVisible()
})
