import {expect, test, type Page, type Route} from '@playwright/test'

const headers = {'Access-Control-Allow-Origin': '*'}
const cover = 'https://mbradio.ru/test-infinite-cover.svg'
const article = (id: number, title: string) => ({id, title, cover, published_date: '2026-12-01', description: 'Описание материала. '.repeat(5)})
const paper = (id: number, title: string, type = 'newspaper') => ({id, title, cover, date:'2026-12-01', type})
const cases = [
  {path:'/paper-materials/newspaper', endpoint:'/api/papers/newspaper/', list:'#newspapers-list', item: (id:number) => paper(id, `Газета ${id}`), title:'Газета'},
  {path:'/paper-materials/newtone', endpoint:'/api/papers/newton/', list:'#magazine-list', item: (id:number) => paper(id, `Журнал ${id}`, 'newton'), title:'Журнал'},
  {path:'/authors/1', endpoint:'/api/authors/1/articles/', list:'#author-publications', item: (id:number) => article(id, `Публикация ${id}`), title:'Публикация'},
]

function deferred() {
  let release!: () => void
  const wait = new Promise<void>(resolve => { release = resolve })
  return {wait, release}
}
function feed(route: Route, count: number, items: unknown[], next: boolean) {
  return route.fulfill({json:{count, results:items, next:next ? 'http://mbradio.ru/api/next' : null}, headers})
}
async function fixtures(page: Page, handle: (route: Route, url: URL) => Promise<void> | undefined) {
  await page.route('https://mbradio.ru/**', async route => {
    const url = new URL(route.request().url())
    const result = handle(route, url)
    if (result) return result
    if (url.href === cover) return route.fulfill({headers, contentType:'image/svg+xml', body:'<svg xmlns="http://www.w3.org/2000/svg" width="600" height="900"><rect width="600" height="900" fill="#ddd"/></svg>'})
    if (/^\/api\/authors\/\d+$/.test(url.pathname)) return route.fulfill({json:{id:1,name:'Автор Тестовый',description:'Биография. '.repeat(10)}, headers})
    if (url.pathname.startsWith('/api/')) return feed(route, 0, [], false)
    return route.abort()
  })
}

for (const target of cases) {
  test(`${target.title}: infinite feed batches, dedupe, retained DOM, scroll and end`, async ({page}) => {
    await page.emulateMedia({reducedMotion:'reduce'})
    const viewport = page.viewportSize()!
    await page.setViewportSize({...viewport,height:650})
    const first = deferred(), second = deferred(), last = deferred()
    const calls: {offset:number;limit:number}[] = []
    let firstSize = 0
    await fixtures(page, (route,url) => {
      if (url.pathname !== target.endpoint) return
      return (async () => {
        const offset = Number(url.searchParams.get('offset'))
        const limit = Number(url.searchParams.get('limit'))
        calls.push({offset,limit})
        if (offset === 0) {
          firstSize = limit
          await first.wait
          return feed(route, firstSize + 4, Array.from({length:limit}, (_,i)=>target.item(i+1)), true)
        }
        if (offset === firstSize) {
          await second.wait
          // A repeated identity must not add another card, but its API offset
          // still advances by the raw result count, not the number of unique cards.
          return feed(route, firstSize + 4, [target.item(firstSize),target.item(firstSize+1),target.item(firstSize+2)], true)
        }
        await last.wait
        return feed(route, firstSize + 4, [target.item(firstSize+3)], false)
      })()
    })
    await page.goto(target.path)
    const list = page.locator(target.list)
    const cards = list.locator('.editorial-card')
    const size = viewport.width >= 1200 ? 9 : 3
    await expect.poll(()=>calls).toEqual([{offset:0,limit:size}])
    await expect(list.locator('.editorial-skeleton')).toHaveCount(size)
    await expect(list).toHaveAttribute('aria-busy','true')
    first.release()
    await expect(cards).toHaveCount(size)
    await expect(page.locator('.content-pagination')).toHaveCount(0)
    await expect(page.getByRole('button',{name:'Загрузить ещё'})).toHaveCount(0)
    await expect(cards.first().locator('img')).toHaveAttribute('loading','lazy')
    await cards.first().evaluate(el=>el.setAttribute('data-retained-card',''))
    await cards.last().locator('img').scrollIntoViewIfNeeded()
    await expect(cards.last().locator('img')).toHaveClass(/decoded-image--ready/)
    const tail = page.locator('[data-feed-tail]')
    await tail.scrollIntoViewIfNeeded()
    await expect.poll(()=>calls.some(c=>c.offset===size)).toBe(true)
    await expect(cards).toHaveCount(size)
    await expect(list).toHaveAttribute('aria-busy','true')
    const before = await page.evaluate(()=>window.scrollY)
    second.release()
    await expect(cards).toHaveCount(size+2)
    await expect(cards.first()).toHaveAttribute('data-retained-card','')
    expect(Math.abs(await page.evaluate(()=>window.scrollY)-before)).toBeLessThan(3)
    // New rows must move the same sentinel down the actual document, rather
    // than starting a duplicate request for the previous offset.
    await tail.scrollIntoViewIfNeeded()
    await expect.poll(()=>calls.some(c=>c.offset===size+3)).toBe(true)
    last.release()
    await expect(cards).toHaveCount(size+3)
    await expect(list).toHaveAttribute('aria-busy','false')
    const titles = await cards.locator('.editorial-card__title').allTextContents()
    expect(titles).toEqual(Array.from({length:size+3},(_,i)=>`${target.title} ${i+1}`))
    await tail.scrollIntoViewIfNeeded()
    await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight))
    await page.waitForTimeout(200)
    expect(calls).toEqual([{offset:0,limit:size},{offset:size,limit:size},{offset:size+3,limit:size}])
  })
}

test('resize keeps loaded items and changes only the next paper batch size', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.setViewportSize({width:1440,height:650})
  const calls: {offset:number;limit:number}[] = []
  await fixtures(page,(route,url)=>{
    if(url.pathname!=='/api/papers/newspaper/') return
    const offset=Number(url.searchParams.get('offset')),limit=Number(url.searchParams.get('limit'))
    calls.push({offset,limit})
    return feed(route,12,Array.from({length:limit},(_,i)=>paper(offset+i+1,`Газета ${offset+i+1}`)),offset===0)
  })
  await page.goto('/paper-materials/newspaper')
  const cards=page.locator('#newspapers-list .editorial-card')
  await expect(cards).toHaveCount(9)
  await cards.first().evaluate(el=>el.setAttribute('data-retained-card',''))
  await page.setViewportSize({width:390,height:650})
  await expect(cards).toHaveCount(9)
  await expect(cards.first()).toHaveAttribute('data-retained-card','')
  await page.locator('[data-feed-tail]').scrollIntoViewIfNeeded()
  await expect(cards).toHaveCount(12)
  await expect(cards.first()).toHaveAttribute('data-retained-card','')
  expect(calls).toEqual([{offset:0,limit:9},{offset:9,limit:3}])
})

test('failed continuation keeps earlier rows, retries once on action, and empty ends', async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.setViewportSize({width:390,height:650})
  const calls:number[]=[]
  let failed=false
  await fixtures(page,(route,url)=>{
    if(url.pathname==='/api/papers/newton/') return feed(route,0,[],false)
    if(url.pathname!=='/api/papers/newspaper/') return
    const offset=Number(url.searchParams.get('offset'))
    calls.push(offset)
    if(offset===0) return feed(route,4,[paper(1,'Газета 1'),paper(2,'Газета 2'),paper(3,'Газета 3')],true)
    if(!failed) {failed=true;return route.fulfill({status:503,json:{},headers})}
    return feed(route,4,[paper(4,'Газета 4')],false)
  })
  await page.goto('/paper-materials/newspaper')
  const cards=page.locator('#newspapers-list .editorial-card')
  await expect(cards).toHaveCount(3)
  await cards.first().evaluate(el=>el.setAttribute('data-retained-card',''))
  await page.locator('[data-feed-tail]').scrollIntoViewIfNeeded()
  const retry=page.getByRole('button',{name:'Повторить'})
  await expect(retry).toBeVisible()
  await expect(cards).toHaveCount(3)
  await page.waitForTimeout(300)
  expect(calls).toEqual([0,3])
  await retry.click()
  await expect(cards).toHaveCount(4)
  await expect(cards.first()).toHaveAttribute('data-retained-card','')
  expect(calls).toEqual([0,3,3])
  await page.getByRole('navigation',{name:'Тип издания'}).getByRole('link',{name:'NewTone'}).click()
  await expect(page.locator('#magazine-list .editorial-card')).toHaveCount(0)
  await expect(page.getByText('Материалов пока нет.')).toBeVisible()
  await expect(page.getByRole('button',{name:'Загрузить ещё'})).toHaveCount(0)
})

test('departed archive cancels the pending native request and stale data cannot reach the new feed', async ({page})=>{
  await page.setViewportSize({width:390,height:650})
  await page.addInitScript(()=>{
    const urls = new WeakMap<XMLHttpRequest,string>()
    const nativeOpen = XMLHttpRequest.prototype.open
    const nativeAbort = XMLHttpRequest.prototype.abort
    const log:string[]=[]
    Object.defineProperty(window,'__testAbortedFeed',{value:log})
    XMLHttpRequest.prototype.open = function(...args: Parameters<XMLHttpRequest['open']>) {
      urls.set(this,String(args[1]))
      return nativeOpen.apply(this,args)
    }
    XMLHttpRequest.prototype.abort = function() {
      log.push(urls.get(this)??'')
      return nativeAbort.call(this)
    }
  })
  const response = deferred()
  const calls:number[]=[]
  let magazineRequests=0
  await fixtures(page,(route,url)=>{
    if(url.pathname==='/api/papers/newton/') {magazineRequests++;return feed(route,1,[paper(91,'Журнал 91','newton')],false)}
    if(url.pathname!=='/api/papers/newspaper/') return
    const offset=Number(url.searchParams.get('offset'))
    calls.push(offset)
    return (async()=>{
      await response.wait
      // A fulfilled interception may complete despite XHR abort in different
      // engines; the old component must never publish that response anyway.
      await feed(route,4,[paper(1,'Старая выдача')],true).catch(()=>{})
    })()
  })
  await page.goto('/paper-materials/newspaper')
  await expect.poll(()=>calls).toEqual([0])
  await expect(page.locator('#newspapers-list .editorial-skeleton')).toHaveCount(3)
  const shell=page.locator('.print-catalog')
  await shell.evaluate(el=>el.setAttribute('data-retained-shell',''))
  await page.getByRole('navigation',{name:'Тип издания'}).getByRole('link',{name:'NewTone'}).click()
  await expect(page.locator('#magazine-list .editorial-card')).toHaveCount(1)
  await expect(shell).toHaveAttribute('data-retained-shell','')
  await expect.poll(()=>page.evaluate(()=>((window as unknown as {__testAbortedFeed:string[]}).__testAbortedFeed).some(url=>url.includes('/api/papers/newspaper/')))).toBe(true)
  response.release()
  await page.waitForTimeout(200)
  expect(calls).toEqual([0])
  expect(magazineRequests).toBe(1)
  await expect(page.getByText('Старая выдача')).toHaveCount(0)
  await expect(page.getByText('Журнал 91')).toBeVisible()
})

test('numbered routes and home keep their controls', async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await fixtures(page,(route,url)=>{
    if(url.pathname==='/api/papers/newspaper/') return feed(route,10,[paper(1,'Газета 1')],true)
    if(url.pathname==='/api/papers/newton/') return feed(route,10,[paper(2,'Журнал 2')],true)
    if(url.pathname==='/api/catalog/') return feed(route,10,[article(1,'Материал 1')],true)
    return
  })
  await page.goto('/topics/science')
  await expect(page.locator('#topic-list .editorial-card')).toHaveCount(1)
  await expect(page.getByRole('navigation',{name:/Пагинация/})).toBeVisible()
  await expect(page.locator('[data-feed-tail]')).toHaveCount(0)
  // Legacy hero print cards remain intact; home article/story lists still use numbered pages.
  await page.goto('/?hero=old')
  await expect(page.locator('#hero-print .editorial-card--paper').first()).toBeVisible()
  await expect(page.getByRole('navigation',{name:'Пагинация — Лента'})).toBeVisible()
  await expect(page.getByRole('navigation',{name:'Пагинация — Большие истории'})).toBeVisible()
  await expect(page.locator('[data-feed-tail]')).toHaveCount(0)
})

test('without IntersectionObserver the same feed has a manual keyboard-accessible fallback', async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.setViewportSize({width:390,height:650})
  await page.addInitScript(()=>Object.defineProperty(window,'IntersectionObserver',{value:undefined,configurable:true}))
  const calls:number[]=[]
  await fixtures(page,(route,url)=>{
    if(url.pathname!=='/api/authors/1/articles/') return
    const offset=Number(url.searchParams.get('offset'))
    calls.push(offset)
    return feed(route,4,offset ? [article(4,'Публикация 4')] : [article(1,'Публикация 1'),article(2,'Публикация 2'),article(3,'Публикация 3')],offset===0)
  })
  await page.goto('/authors/1')
  const cards=page.locator('#author-publications .editorial-card')
  await expect(cards).toHaveCount(3)
  const more=page.getByRole('button',{name:'Загрузить ещё'})
  await expect(more).toBeVisible()
  await more.scrollIntoViewIfNeeded()
  await page.waitForTimeout(150)
  expect(calls).toEqual([0])
  await more.focus()
  await page.keyboard.press('Enter')
  await expect(cards).toHaveCount(4)
  await expect(more).toHaveCount(0)
  expect(calls).toEqual([0,3])
})
