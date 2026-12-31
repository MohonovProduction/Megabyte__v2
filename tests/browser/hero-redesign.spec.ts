import {expect, test, type Page} from '@playwright/test'

const long = 'Длинное описание материала редакции с подробностями и продолжением текста, которое не должно выталкивать главный материал за первый экран. '.repeat(8)
const titles = Array.from({length: 6}, (_, i) => `Статья ${i+1}: ${'длинный редакционный заголовок '.repeat(5)}`)
const articleItems = titles.map((title, i) => ({id: i+1, title, description: long,
  published_date: `2026-12-${20-i}`, topic: 'science', cover: 'https://mbradio.ru/fixture-hero.svg'}))
const podcast = {id: 1, title: 'Проверочная серия', description: 'Серия', episodes_count: 8, cover: 'https://mbradio.ru/fixture-hero.svg',
  series: [0,1,2,3,4,5,6,7].map(i=>({id:i+1, title:`Выпуск ${i+1}: ${'длинный заголовок '.repeat(7)}`, description:long,
    releaseDate:i===7?'2099-12-01':`2026-12-${20-i}`, source:`https://mbradio.ru/fixture-hero-${i+1}.wav`}))}
const cors = {'Access-Control-Allow-Origin': '*'}
const list = (items: unknown[])=>({count:items.length,results:items,next:null})
const audio = () => {
  const rate=8000, length=rate*60*2, wav=Buffer.alloc(44+length)
  wav.write('RIFF',0);wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16)
  wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(rate,24);wav.writeUInt32LE(rate*2,28)
  wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(length,40)
  return wav
}
async function fixture(page:Page, mode:'normal'|'empty'|'error'|'compact'='normal', waitForCatalog?:Promise<void>) {
  let errors=0
  await page.route('https://mbradio.ru/api/**', async route=>{
    const url=new URL(route.request().url()), path=url.pathname
    if(path==='/api/catalog/' && waitForCatalog) await waitForCatalog
    if(mode==='error' && path==='/api/catalog/' && errors++<2) return route.fulfill({status:503,headers:cors,json:{}})
    const offset=Number(url.searchParams.get('offset') ?? 0), limit=Number(url.searchParams.get('limit') ?? 6)
    const records=mode==='compact'?articleItems.map((item,i)=>({...item,title:'Статья '+(i+1),description:i===0?'Краткое описание.':long})):articleItems
    const series=mode==='compact'?{...podcast,series:podcast.series.map((item,i)=>({...item,title:'Выпуск '+(i+1)}))}:podcast
    const payload=path==='/api/catalog/' ? {count:mode==='empty'?0:records.length,results:mode==='empty'?[]:records.slice(offset,offset+limit)} :
      path==='/api/podcasts/' ? list(mode==='empty'?[]:[series]) : path==='/api/podcasts/1' ? series :
      path==='/api/authors/' ? [] : list([])
    return route.fulfill({json:payload,headers:cors})
  })
  await page.route('https://mbradio.ru/fixture-hero.svg', route=>route.fulfill({body:'<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500"><rect width="800" height="500" fill="#ddd"/></svg>',contentType:'image/svg+xml',headers:cors}))
  const audioRequests: string[]=[]
  await page.route('https://mbradio.ru/fixture-hero-*.wav', route=>{
    audioRequests.push(route.request().url())
    return route.fulfill({body:audio(),contentType:'audio/wav',headers:cors})
  })
  await page.route('https://static.tildacdn.com/**',r=>r.abort())
  return audioRequests
}
const hero = (page:Page)=>page.getByRole('region',{name:'Последние материалы'})
const tab = (page:Page,name:string)=>hero(page).getByRole('button',{name,exact:true})
const primary = (page:Page)=>hero(page).locator('.hero-primary__panel:not([inert])')
const side = (page:Page)=>hero(page).locator('.selection:not([inert])')

async function select(page:Page,name:string) {
  await tab(page,name).click()
  await expect(tab(page,name)).toHaveAttribute('aria-pressed','true')
  await expect(primary(page)).toHaveCount(1)
  await expect(side(page)).toHaveCount(1)
}

test('hero: all three states have a different featured material, responsive text links, fixed chips and desktop fit',async ({page})=>{
  await fixture(page)
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('/')
  await expect(primary(page).getByRole('heading',{level:1})).toHaveText(titles[0]!)
  for(const [width,height] of [[1200,720],[1280,720],[1440,720],[1440,900],[1920,1080]]) {
    await page.setViewportSize({width,height})
    await page.evaluate(()=>document.fonts.ready)
    const positions: number[][]=[]
    const coverHeights:number[]=[]
    for(const name of ['Статьи','Большие истории','Подкасты']) {
      await select(page,name)
      await expect(primary(page).getByRole('heading',{level:1})).toBeVisible()
      await expect(side(page).getByRole('heading',{level:2})).toHaveCount(name==='Статьи'?5:6)
      await expect(side(page).locator('img,.editorial-cover')).toHaveCount(0)
      if(name==='Статьи') {
        expect(await side(page).getByRole('link').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('href')))).toEqual(['/publication/2','/publication/3','/publication/4','/publication/5','/publication/6'])
        await expect(side(page).locator('.editorial-meta')).toHaveCount(5)
      } else if(name==='Большие истории') {
        await expect(primary(page).getByRole('heading',{level:1})).toHaveText('Waacking. История танцевального движения')
        await expect(side(page).locator('p')).toHaveCount(6)
        await expect(side(page).locator('.editorial-meta')).toHaveCount(0)
        await expect(side(page).getByRole('link').first()).toHaveAttribute('href','https://story.mbradio.ru/windows_xp')
      } else {
        await expect(primary(page).getByRole('heading',{level:1})).toHaveText(podcast.series[0]!.title)
        await expect(side(page).getByRole('button')).toHaveCount(6)
        await expect(side(page).getByRole('heading',{level:2})).toHaveText(podcast.series.slice(1,7).map(x=>x.title))
        await expect(primary(page).locator('.podcast-play-button')).toHaveCount(1)
      }
      const geometry=await hero(page).evaluate(el=>{
        const box=(s:string)=>el.querySelector(s)!.getBoundingClientRect()
        const cover=box('.hero-primary__panel:not([inert]) .editorial-cover')
        const chip=box('.hero-tabs'), right=box('.hero-side')
        const clampOk=[...el.querySelectorAll<HTMLElement>('.hero-primary__panel:not([inert]) .editorial-card__title,.hero-primary__panel:not([inert]) p,.selection:not([inert]) .editorial-card__title,.selection:not([inert]) p')].every(node=>{
          const css=getComputedStyle(node); const count=Number(css.webkitLineClamp);
          return Number.isFinite(count) && count>0 && node.getBoundingClientRect().height<=parseFloat(css.lineHeight)*count+1
        })
        return {bottom:el.getBoundingClientRect().bottom+scrollY,viewport:innerHeight,x:chip.x,y:chip.y+scrollY,rightX:right.x,rightY:right.y+scrollY,clampOk,
          aspect:cover.width/cover.height,coverHeight:cover.height,pageOverflow:document.documentElement.scrollWidth>document.documentElement.clientWidth+1}
      })
      expect(geometry.aspect,`${name} ${width}×${height} aspect`).toBeCloseTo(name==='Подкасты'?1:1.6,2)
      expect(geometry.bottom,`${name} ${width}×${height} bottom`).toBeLessThanOrEqual(height+1)
      expect(geometry.pageOverflow).toBe(false)
      expect(geometry.clampOk).toBe(true)
      positions.push([geometry.x,geometry.y,geometry.rightX,geometry.rightY])
      coverHeights.push(geometry.coverHeight)
    }
    for(const pos of positions.slice(1)) pos.forEach((value,i)=>expect(value).toBeCloseTo(positions[0]![i]!,1))
    for (const height of coverHeights.slice(1)) expect(height).toBeCloseTo(coverHeights[0]!,0)
  }
})

test('desktop hero distributes rows to the featured card and adapts description lines',async ({page})=>{
  await fixture(page,'compact')
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.setViewportSize({width:1280,height:720})
  await page.goto('/')
  const read=()=>hero(page).evaluate(el=>{
    const primary=el.querySelector('.hero-primary__panel:not([inert])')!.getBoundingClientRect()
    const list=el.querySelector<HTMLElement>('.selection:not([inert])')!
    const rows=Array.from(list.children).map(row=>row.getBoundingClientRect())
    const gaps=rows.slice(1).map((row,i)=>row.top-rows[i]!.bottom)
    const descriptions=Array.from(list.querySelectorAll('p')).map(p=>Number(getComputedStyle(p).webkitLineClamp))
    return {delta:rows.at(-1)!.bottom-primary.bottom, gaps, descriptions,
      clamp:Number(list.dataset.descriptionLines), bottom:el.getBoundingClientRect().bottom+scrollY}
  })
  const observed=new Set<number>()
  for(const [width,height] of [[1280,720],[1440,900],[1920,1080],[1280,720]]) {
    await page.setViewportSize({width,height})
    await page.evaluate(()=>document.fonts.ready)
    for(const name of ['Статьи','Большие истории','Подкасты']) {
      await select(page,name)
      await expect.poll(async()=>Math.abs((await read()).delta)).toBeLessThanOrEqual(2)
      const g=await read()
      expect(g.bottom).toBeLessThanOrEqual(height+1)
      expect(g.clamp).toBeGreaterThanOrEqual(1)
      expect(g.clamp).toBeLessThanOrEqual(3)
      expect(g.descriptions.every(n=>n===g.clamp)).toBe(true)
      expect(Math.min(...g.gaps)).toBeGreaterThanOrEqual(11.9)
      expect(Math.max(...g.gaps)-Math.min(...g.gaps)).toBeLessThanOrEqual(1)
      observed.add(g.clamp)
    }
  }
  expect(observed.size).toBeGreaterThan(1)
  expect([...observed].some(n=>n>=2)).toBe(true)
  await page.setViewportSize({width:1199,height:900})
  await expect(side(page)).not.toHaveAttribute('data-description-lines',/./)
  await expect(side(page).locator('p').first()).toHaveCSS('-webkit-line-clamp','2')
  await expect(side(page).locator('h2')).toHaveCount(3)
  await page.setViewportSize({width:1440,height:900})
  await page.emulateMedia({reducedMotion:'no-preference'})
  for (const name of ['Статьи','Большие истории','Подкасты']) {
    await select(page,name)
    await expect(hero(page).locator('.panel-swap-leave-active,[data-spatial-resizing]')).toHaveCount(0)
    await expect.poll(async()=>Math.abs((await read()).delta)).toBeLessThanOrEqual(2)
  }
})

test('hero mobile and tablet retain accessible chips, scroll, and stable cover proportions',async ({page})=>{
  await fixture(page)
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('/')
  for(const width of [320,390,767,768,1024,1199,1200,1199,1200,390]) {
    await page.setViewportSize({width,height:844})
    for(const name of ['Статьи','Большие истории','Подкасты']) {
      await select(page,name)
      await expect(primary(page).getByRole('heading',{level:1})).toBeVisible()
      await expect(side(page).getByRole('heading',{level:2})).toHaveCount(width>=1200?(name==='Статьи'?5:6):3)
      const g=await hero(page).evaluate(el=>{
        const rect=(selector:string)=>el.querySelector(selector)!.getBoundingClientRect()
        const chip=rect('.hero-tabs'), feature=rect('.hero-primary'), list=rect('.hero-side'), cover=rect('.hero-primary__panel:not([inert]) .editorial-cover')
        return {chipBottom:chip.bottom,featureTop:feature.top,featureBottom:feature.bottom,listTop:list.top,aspect:cover.width/cover.height}
      })
      if(width<768) {
        expect(g.chipBottom).toBeLessThan(g.featureTop)
        expect(g.featureBottom).toBeLessThan(g.listTop)
      }
      expect(g.aspect).toBeCloseTo(name==='Подкасты'?1:1.6,2)
      await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1)).toBe(true)
    }
  }
})

test('hero podcast buttons play the matching release and other tabs never alter playback',async ({page})=>{
  const requests=await fixture(page)
  await page.goto('/')
  await page.emulateMedia({reducedMotion:'reduce'})
  await select(page,'Подкасты')
  const wide=page.viewportSize()!.width>=1200
  await expect(side(page).getByRole('button')).toHaveCount(wide?6:3)
  const chosen=podcast.series[wide?6:1]!
  expect(requests).toEqual([])
  await side(page).getByRole('button',{name:`Воспроизвести: ${chosen.title}`}).click()
  const playing=page.locator('.mini-player').getByRole('button',{name:`Пауза: ${chosen.title}`})
  await expect(playing).toBeVisible({timeout:15000})
  await select(page,'Большие истории')
  await select(page,'Статьи')
  await select(page,'Подкасты')
  await expect(playing).toBeVisible()
  await expect(side(page).getByRole('button',{name:`Пауза: ${chosen.title}`})).toBeVisible()
  expect(requests.length).toBeGreaterThan(0)
  expect(requests.every(url=>url===chosen.source)).toBe(true)
  await page.locator('.mini-player').getByRole('button',{name:'Закрыть плеер'}).click()
  await expect(page.locator('.mini-player')).toHaveCount(0)
  await primary(page).getByRole('button',{name:`Воспроизвести: ${podcast.series[0]!.title}`}).click()
  await expect(page.locator('.mini-player').getByRole('button',{name:`Пауза: ${podcast.series[0]!.title}`})).toBeVisible({timeout:15000})
})

test('hero transitions retain chips and only one accessible set on rapid reversals',async ({page})=>{
  await fixture(page)
  await page.goto('/')
  await expect(primary(page).getByRole('heading',{level:1})).toHaveText(titles[0]!)
  const chip=tab(page,'Подкасты')
  await chip.focus()
  const before=await chip.boundingBox()
  await chip.evaluate(el=> (el as HTMLButtonElement).click())
  await tab(page,'Большие истории').evaluate(el=>(el as HTMLButtonElement).click())
  await tab(page,'Статьи').evaluate(el=>(el as HTMLButtonElement).click())
  await expect(tab(page,'Статьи')).toHaveAttribute('aria-pressed','true')
  await expect(primary(page)).toHaveCount(1)
  await expect(side(page)).toHaveCount(1)
  await expect(primary(page).getByRole('heading',{level:1})).toHaveText(titles[0]!)
  await expect(hero(page).locator('.panel-swap-leave-active')).toHaveCount(0)
  const after=await chip.boundingBox()
  expect(after!.x).toBeCloseTo(before!.x,1)
  expect(after!.y).toBeCloseTo(before!.y,1)
  await expect(chip).toBeFocused()
  await page.emulateMedia({reducedMotion:'reduce'})
  await select(page,'Подкасты')
  await expect(primary(page).getByRole('heading',{level:1})).toHaveText(podcast.series[0]!.title)
  await expect(hero(page).locator('[data-spatial-resizing]')).toHaveCount(0)
})

test('hero empty states stay navigable and are not replaced with mocks',async ({page})=>{
  await fixture(page,'empty')
  await page.goto('/')
  await expect(primary(page).getByRole('status')).toHaveText('Материалов пока нет.')
  await expect(side(page).locator('a')).toHaveCount(0)
  await select(page,'Подкасты')
  await expect(primary(page).getByRole('status')).toHaveText('Материалов пока нет.')
  await select(page,'Большие истории')
  await expect(primary(page).getByRole('heading',{level:1})).toBeVisible()
})


test('hero delays use shape-matched skeletons and API failure offers a working retry',async ({page})=>{
  let release!:()=>void
  const delay=new Promise<void>(resolve=>{release=resolve})
  await fixture(page,'error',delay)
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.setViewportSize({width:1280,height:720})
  try {
    await page.goto('/')
    await expect(hero(page).locator('.editorial-skeleton--hero-landscape')).toBeVisible()
    await expect(hero(page).locator('.editorial-skeleton--hero-text')).toHaveCount(5)
    const skeleton=await hero(page).locator('.editorial-skeleton--hero-landscape .editorial-skeleton__cover').boundingBox()
    expect(skeleton!.width/skeleton!.height).toBeCloseTo(1.6,2)
    expect(await hero(page).evaluate(el=>el.getBoundingClientRect().bottom+scrollY)).toBeLessThanOrEqual(721)
  } finally { release() }
  await expect(primary(page).getByRole('status')).toContainText('Не удалось загрузить материалы.')
  await primary(page).getByRole('button',{name:'Повторить'}).click()
  await expect(primary(page).getByRole('heading',{level:1})).toHaveText(titles[0]!)
  await expect(side(page).getByRole('heading',{level:2})).toHaveCount(5)
  const ready=await primary(page).locator('.editorial-cover').boundingBox()
  expect(ready!.width/ready!.height).toBeCloseTo(1.6,2)
  await side(page).getByRole('link').first().click()
  await expect(page).toHaveURL(/\/publication\/2$/)
})
