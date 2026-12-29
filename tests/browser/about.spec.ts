import {expect, test, type Page} from '@playwright/test'

async function mockAbout(page: Page, team: unknown[] = []) {
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    if (url.hostname === '127.0.0.1') return route.continue()
    if (url.hostname !== 'mbradio.ru' || !url.pathname.startsWith('/api/')) return route.abort()
    return route.fulfill({json: url.pathname === '/api/authors/' ? team : {count:0, results:[], next:null},
      headers:{'Access-Control-Allow-Origin':'*'}})
  })
}

test('About extends the existing projects section without duplicating or inventing links', async ({page}) => {
  await mockAbout(page)
  await page.goto('/about')
  const projects = page.locator('section[aria-labelledby="projects"]')
  await expect(projects).toHaveCount(1)
  await expect(projects.locator('h3')).toHaveText([
    'ScienceMedia AI', 'Медиашкола «Мегабайт» (MBschool)', 'ИТМО КИНО', 'Модуль', 'Megahouse',
  ])
  for (const project of await projects.locator('li').all()) await expect(project.locator('p')).not.toBeEmpty()
  await expect(projects.getByRole('link')).toHaveCount(2)
  await expect(projects.getByRole('link',{name:'Подробнее: ScienceMedia AI'})).toHaveAttribute('href','https://ai.mbradio.ru/')
  await expect(projects.getByRole('link',{name:'Подробнее: Медиашкола «Мегабайт» (MBschool)'})).toHaveAttribute('href','https://story.mbradio.ru/education')
  for (const id of ['formats','team','contacts','official']) await expect(page.locator(`section[aria-labelledby="${id}"]`)).toHaveCount(1)
})
