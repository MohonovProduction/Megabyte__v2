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

const team = [
  {name_plural:'Редакторы', users:[
    {id:101,name:'Иванова Анна'}, {id:102,name:'Петров Борис'},
    {id:103,name:'Александрова-Елизарова Александра Константиновна'},
    {id:104,name:'Сидоров Виктор'}, {id:105,name:'Ким Мария'},
  ]},
  {name_plural:'Фотографы', users:[{id:201,name:'Смирнова Ирина'}, {id:202,name:'Орлов Игорь'}]},
  {name_plural:'Дизайнеры', users:[{id:301,name:'Попова Полина'}]},
  {name_plural:'Пустая специальность', users:[]},
]

test('each team specialty spans the reader grid, with 1/2/3 ordered columns of people', async ({page}) => {
  await mockAbout(page, team)
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('/about')
  const section = page.locator('section[aria-labelledby="team"]')
  await expect(section.locator('h3')).toHaveText(['Редакторы','Фотографы','Дизайнеры'])
  const groups = section.locator('.about-panel')
  await expect(groups).toHaveCount(3)
  await expect(groups.nth(0).locator('.about-team__name')).toHaveText([
    'Анна Иванова','Борис Петров','Александрова-Елизарова Александра Константиновна','Виктор Сидоров','Мария Ким',
  ])
  await expect(groups.nth(1).locator('.about-team__name')).toHaveText(['Ирина Смирнова','Игорь Орлов'])
  await expect(groups.nth(2).locator('.about-team__name')).toHaveText(['Полина Попова'])
  await expect(groups.nth(0).getByRole('link',{name:'Анна Иванова'})).toHaveAttribute('href','/authors/101')
  await expect(groups.nth(0).locator('.avatar-image')).toHaveCount(5)
  for (const width of [320, 767, 768, 1024, 1199, 1200, 1440, 1920]) {
    await page.setViewportSize({width,height:900})
    const count = width < 768 ? 1 : width < 1200 ? 2 : 3
    const geometry = await section.evaluate(el => {
      const rect = (node: Element) => {
        const r = node.getBoundingClientRect()
        return {left:r.left, right:r.right, top:r.top, bottom:r.bottom, width:r.width}
      }
      return {bounds:rect(el), viewport:document.documentElement.clientWidth, scroll:document.documentElement.scrollWidth,
        groups:[...el.querySelectorAll('.about-panel')].map(group => {
          const list = group.querySelector('ul')!
          return {bounds:rect(group), heading:rect(group.querySelector('h3')!), list:rect(list),
            tracks:getComputedStyle(list).gridTemplateColumns.split(' ').length,
            people:[...list.children].map(person => ({...rect(person), name:rect(person.querySelector('.about-team__name')!)}))}
        })}
    })
    expect(geometry.scroll, `${width}px overflow`).toBeLessThanOrEqual(geometry.viewport+1)
    for (const [index, group] of geometry.groups.entries()) {
      expect(group.tracks, `${width}px group ${index}`).toBe(count)
      expect(group.bounds.width).toBeCloseTo(geometry.bounds.width,0)
      expect(group.heading.left).toBeCloseTo(group.bounds.left,0)
      expect(group.list.left).toBeCloseTo(group.bounds.left,0)
      expect(group.list.right).toBeCloseTo(group.bounds.right,0)
      if(index) expect(group.bounds.top).toBeGreaterThan(geometry.groups[index-1].bounds.bottom)
      for(const [i, person] of group.people.entries()) {
        expect(person.name.right).toBeLessThanOrEqual(person.right+1)
        if(i%count) {
          expect(person.left).toBeGreaterThan(group.people[i-1].right)
          expect(person.top).toBeCloseTo(group.people[i-1].top,0)
        } else {
          expect(person.left).toBeCloseTo(group.list.left,0)
          if(i) expect(person.top).toBeGreaterThan(Math.max(...group.people.slice(i-count,i).map(p=>p.bottom)))
        }
      }
    }
  }
})

test('team keeps loading, error, retry and empty states independent of static projects', async ({page}) => {
  await mockAbout(page)
  let requests = 0
  let finish: () => void = () => {}
  const gate = new Promise<void>(resolve => {finish = resolve})
  await page.route('https://mbradio.ru/api/authors/', async route => {
    requests++
    if(requests === 1) await gate
    return route.fulfill({status:requests === 1 ? 500 : 200,json:requests === 1 ? {detail:'error'} : [],
      headers:{'Access-Control-Allow-Origin':'*'}})
  })
  await page.goto('/about')
  const section = page.locator('section[aria-labelledby="team"]')
  await expect(section.locator('.editorial-status').getByRole('status')).toHaveText('Загрузка…')
  await expect(page.locator('section[aria-labelledby="projects"] h3')).toHaveCount(5)
  finish()
  await expect(section.locator('.editorial-status').getByRole('status')).toHaveText('Не удалось загрузить материалы.')
  await section.getByRole('button',{name:'Повторить'}).click()
  await expect(section.locator('.editorial-status').getByRole('status')).toHaveText('Материалов пока нет.')
  await expect(section.locator('.about-panel')).toHaveCount(0)
  expect(requests).toBe(2)
})
