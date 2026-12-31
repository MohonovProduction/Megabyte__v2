import {expect, test, type Page} from '@playwright/test'

const team = [{name_plural:'Редакторы',users:[{id:1,name:'Иванова Анна'},{id:2,name:'Петров Иван'},{id:3,name:'Александрова-Елизарова Александра Константиновна'}]},
  {name_plural:'Фотографы',users:[{id:4,name:'Смирнова Ирина'}]}]
async function mockApi(page:Page) {
  await page.route('https://mbradio.ru/api/**', route => route.fulfill({
    json: new URL(route.request().url()).pathname === '/api/authors/' ? team : {count:0,results:[],next:null},
    headers:{'Access-Control-Allow-Origin':'*'}
  }))
}

test('about uses five stable circle media containers, group spacing and existing buttons', async ({page}) => {
  await mockApi(page)
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('/about')
  const cards=page.locator('.project-card')
  await expect(cards).toHaveCount(5)
  await expect(page.locator('section[aria-labelledby="team"] .about-grid')).toHaveCSS('row-gap','72px')
  expect(await page.locator('.about-intro h1').evaluate(e=>parseFloat(getComputedStyle(e).fontSize)))
    .toBeLessThan(await page.locator('.about-heading').first().evaluate(e=>parseFloat(getComputedStyle(e).fontSize)))
  for(const width of [320,390,768,1440]){
    await page.setViewportSize({width,height:900})
    for(const card of await cards.all()){
      const media=card.locator('.project-card__media')
      await media.scrollIntoViewIfNeeded()
      await expect.poll(()=>media.locator('img').evaluate(e=>(e as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
      await expect(media).toHaveCSS('border-radius','999px')
      const a=(await media.boundingBox())!, b=(await card.locator('h3').boundingBox())!
      expect(Math.abs(a.width-a.height)).toBeLessThan(1)
      if(width<768) {expect(b.y).toBeGreaterThanOrEqual(a.y+a.height);expect(b.x).toBeCloseTo(a.x,0)}
      else expect(b.x).toBeGreaterThanOrEqual(a.x+a.width)
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1)
  }
  await expect(cards.getByRole('link')).toHaveCount(2)
  await expect(cards.getByRole('link').first()).toHaveClass(/ds-button/)
  const social=page.locator('.about-social').getByRole('link',{name:'Telegram'})
  await social.focus()
  await expect(social).toHaveCSS('color','rgb(181, 43, 29)')
})

test('footer randomly selects a different mask on page navigation and keeps its silhouette stable',async({page})=>{
  await mockApi(page)
  // Deterministic random source makes every variant reachable through the real route watcher.
  await page.addInitScript(()=>{Math.random=()=>0})
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('/articles')
  const footer=page.locator('.footer__inner'), art=footer.locator('.footer-ascii'), pre=art.locator('pre')
  await expect(art).toHaveAttribute('aria-hidden','true')
  await expect(footer).toHaveCSS('overflow','hidden')
  const seen=new Set<string>()
  for(const [i,name] of ['О нас','Большие истории','Газета','Журнал NewTone','Подкасты','О нас','Большие истории','Газета','Журнал NewTone','Подкасты'].entries()){
    const current=(await art.getAttribute('data-art'))!
    seen.add(current)
    // Compare both rectangles in the same frame while native/Lenis navigation settles.
    const geometry=await footer.evaluate(el=>{
      const b=el.getBoundingClientRect(), l=el.querySelector('.footer__brand')!.getBoundingClientRect()
      return {footerRight:b.right,footerBottom:b.bottom,logoRight:l.right,logoBottom:l.bottom}
    })
    expect(geometry.logoRight).toBeLessThanOrEqual(geometry.footerRight+1)
    expect(geometry.logoBottom).toBeLessThanOrEqual(geometry.footerBottom+1)
    if(i===0){
      await footer.scrollIntoViewIfNeeded()
      await pre.scrollIntoViewIfNeeded()
      const initial=(await pre.textContent())!, mask=(x:string)=>x.replace(/[^\s]/g,'x')
      await page.emulateMedia({reducedMotion:'no-preference'})
      await expect.poll(()=>pre.textContent()).not.toBe(initial)
      expect(mask((await pre.textContent())!)).toBe(mask(initial))
      await page.emulateMedia({reducedMotion:'reduce'})
      await expect(pre).toHaveText(initial)
      await page.waitForTimeout(700)
      expect(await pre.textContent()).toBe(initial)
    }
    const nav=footer.getByRole('link',{name,exact:true})
    await nav.click()
    await expect(art).not.toHaveAttribute('data-art',current)
  }
  expect([...seen]).toEqual(Array.from({length:10},(_,i)=>String(i+1)))
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual((page.viewportSize()!).width+1)
})

test('footer pauses outside viewport and hash navigation retains the selected art',async({page})=>{
  await mockApi(page)
  await page.setViewportSize({width:390,height:600})
  await page.goto('/about')
  const art=page.locator('.footer-ascii'), pre=art.locator('pre')
  await pre.scrollIntoViewIfNeeded()
  const first=(await pre.textContent())!
  await expect.poll(()=>pre.textContent()).not.toBe(first)
  await page.evaluate(()=>window.scrollTo(0,0))
  await expect.poll(()=>art.evaluate(e=>e.getBoundingClientRect().top>=innerHeight)).toBe(true)
  await page.waitForTimeout(400)
  const offscreen=await pre.textContent()
  await page.waitForTimeout(700)
  expect(await pre.textContent()).toBe(offscreen)
  const original=await art.getAttribute('data-art')
  await page.locator('.about-intro__contact').click()
  await expect(page).toHaveURL(/#contacts$/)
  await expect(art).toHaveAttribute('data-art',original!)
  await pre.scrollIntoViewIfNeeded()
  await expect.poll(()=>pre.textContent()).not.toBe(offscreen)
})

test('without IntersectionObserver the decorative footer and 404 render static art without errors',async({page})=>{
  const errors:string[]=[]
  page.on('pageerror',error=>errors.push(error.message))
  await mockApi(page)
  await page.addInitScript(()=>Object.defineProperty(window,'IntersectionObserver',{value:undefined,configurable:true}))
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.goto('/not-a-page')
  const errorArt=page.locator('.not-found-page__art')
  await expect(page.getByRole('heading',{name:'404',level:1})).toBeVisible()
  const original=await errorArt.textContent()
  const footer=page.locator('.footer-ascii pre')
  await footer.scrollIntoViewIfNeeded()
  const mask=await footer.textContent()
  expect(original?.trim()).toBeTruthy()
  expect(mask?.trim()).toBeTruthy()
  await page.waitForTimeout(1000)
  expect(await errorArt.textContent()).toBe(original)
  expect(await footer.textContent()).toBe(mask)
  await page.locator('.footer').getByRole('link',{name:'О нас',exact:true}).click()
  await expect(page.getByRole('heading',{name:'О нас',level:1})).toBeVisible()
  expect(errors).toEqual([])
})

test('stories render all descriptions and match paper archive heading typography',async({page})=>{
  await mockApi(page)
  await page.goto('/stories')
  const cards=page.locator('.stories-page .editorial-card')
  await expect(cards).toHaveCount(10)
  await expect(cards.locator('p')).toHaveCount(10)
  for(const item of await cards.locator('p').all()) await expect(item).not.toBeEmpty()
  const typography=await page.locator('#story-selection').evaluate(e=>getComputedStyle(e).font)
  await page.goto('/paper-materials/newspaper')
  const heading=page.getByRole('heading',{name:'Газета',level:1})
  await expect(heading).toBeVisible()
  expect(await heading.evaluate(e=>getComputedStyle(e).font)).toBe(typography)
})

test('catalog centered six-column inline filters, responsive right-aligned icon sorting and mobile-only sheets',async({page})=>{
  await mockApi(page)
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.setViewportSize({width:1440,height:900})
  await page.goto('/articles')
  const controls=page.locator('.catalog-controls')
  const grid=controls.locator('.catalog-wide'), sort=controls.locator('.order')
  for(const width of [768,800,1024,1199,1200,1440,1920]){
    await page.setViewportSize({width,height:900})
    const geometry=await grid.evaluate(e=>{
      const tracks=getComputedStyle(e).gridTemplateColumns.split(' ').map(parseFloat), gap=parseFloat(getComputedStyle(e).columnGap)
      const row=e.querySelector('.selectors')!.getBoundingClientRect(), group=e.querySelector('.order')!, order=group.getBoundingClientRect()
      const buttons=[...group.querySelectorAll('button')].map(button=>button.getBoundingClientRect())
      const search=e.querySelector('.catalog-search')!.getBoundingClientRect()
      return {tracks,gap,width:row.width,right:row.right,top:row.top,bottom:row.bottom,orderLeft:order.left,orderTop:order.top,
        orderRight:order.right,gridLeft:e.getBoundingClientRect().left,gridRight:e.getBoundingClientRect().right,searchLeft:search.left,searchWidth:search.width,rowLeft:row.left,
        buttonRight:Math.max(...buttons.map(b=>b.right)),buttonLeft:Math.min(...buttons.map(b=>b.left)),
        buttonWidths:buttons.map(b=>b.width),innerPad:parseFloat(getComputedStyle(group).paddingRight)}
    })
    expect(geometry.tracks).toHaveLength(width<1200?8:12)
    expect(geometry.width).toBeCloseTo(geometry.tracks.slice(0,6).reduce((a,b)=>a+b,0)+5*geometry.gap,0)
    const start=width<1200?1:3
    expect(geometry.rowLeft).toBeCloseTo(geometry.gridLeft+geometry.tracks.slice(0,start).reduce((a,b)=>a+b,0)+start*geometry.gap,0)
    expect((geometry.rowLeft+geometry.right)/2).toBeCloseTo((geometry.gridLeft+geometry.gridRight)/2,0)
    expect(geometry.searchWidth).toBeCloseTo(geometry.width,0)
    if(width<1200) expect(geometry.orderTop).toBeGreaterThanOrEqual(geometry.bottom+1)
    else {
      expect(geometry.orderLeft).toBeGreaterThanOrEqual(geometry.right+geometry.gap-1)
      expect(geometry.orderTop).toBeCloseTo(geometry.top,0)
    }
    expect(geometry.orderRight).toBeCloseTo(geometry.gridRight,0)
    expect(geometry.searchLeft).toBeCloseTo(geometry.rowLeft,0)
    expect(geometry.buttonRight+geometry.innerPad).toBeCloseTo(geometry.orderRight,0)
    expect(geometry.buttonLeft-geometry.innerPad).toBeCloseTo(geometry.orderLeft,0)
    expect(geometry.buttonWidths).toEqual([44,44])
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1)
  }
  const old=sort.getByRole('button',{name:'Сначала старые'})
  await expect(old.locator('.app-icon')).toHaveText('arrow_upward')
  await old.click()
  await expect(old).toHaveAttribute('aria-pressed','true')
  await old.press('ArrowLeft')
  await expect(sort.getByRole('button',{name:'Сначала новые'})).toHaveAttribute('aria-pressed','true')
  await page.setViewportSize({width:768,height:900})
  const tabletAuthors=grid.getByRole('button',{name:'Авторы',exact:true})
  await tabletAuthors.click()
  await expect(grid.locator('.filter-panel')).toHaveCSS('position','absolute')
  await grid.getByRole('button',{name:'Анна Иванова',exact:true}).click()
  await tabletAuthors.press('Escape')
  await expect(grid.locator('.chosen.people button')).toHaveCount(1)
  for(const width of [768,1440]) {
    await page.setViewportSize({width,height:900})
    const chips=await grid.locator('.chosen.people').boundingBox(), row=await grid.locator('.selectors').boundingBox(), order=await sort.boundingBox()
    expect(chips!.x).toBeCloseTo(row!.x,0)
    expect(chips!.width).toBeCloseTo(row!.width,0)
    expect(chips!.y).toBeGreaterThanOrEqual(row!.y+row!.height)
    if(width<1200) expect(order!.y).toBeGreaterThanOrEqual(chips!.y+chips!.height)
  }
  await expect(tabletAuthors).toBeFocused()
  for(const width of [767,390,320]){
    await page.setViewportSize({width,height:900})
    await expect(controls.locator('.catalog-wide')).toHaveCount(0)
    const filter=controls.getByRole('button',{name:'Фильтрация',exact:true})
    await filter.click()
    const sheet=controls.getByRole('dialog',{name:'Фильтрация'})
    await expect(sheet).toBeVisible()
    const authors=sheet.getByRole('button',{name:'Авторы',exact:true})
    await authors.click()
    await expect(sheet.locator('.filter-panel')).toHaveCSS('position','relative')
    for(const name of ['Анна Иванова','Иван Петров','Александрова-Елизарова Александра Константиновна']){
      const option=sheet.getByRole('button',{name,exact:true})
      if(await option.getAttribute('aria-pressed')==='false') await option.click()
    }
    await page.keyboard.press('Escape')
    const chips=sheet.locator('.chosen.people')
    await expect(chips.locator('button')).toHaveCount(3)
    await expect(chips).toHaveCSS('flex-direction','row')
    await expect(chips).toHaveCSS('flex-wrap','wrap')
    const chip=chips.locator('button').first()
    await expect(chip).toHaveCSS('padding-left','8px')
    await expect(chip).toHaveCSS('padding-top','8px')
    await expect(chip).toHaveCSS('padding-bottom','8px')
    await expect(chip).toHaveCSS('padding-right','16px')
    expect(await sheet.evaluate(e=>e.scrollWidth)).toBeLessThanOrEqual(width+1)
    await page.keyboard.press('Escape')
    await expect(sheet).toHaveCount(0)
    await expect(filter).toBeFocused()
    const sorting=controls.getByRole('button',{name:'Сортировка',exact:true})
    await sorting.click()
    const sortSheet=controls.getByRole('dialog',{name:'Сортировка'})
    await expect(sortSheet.getByRole('button',{name:'Сначала новые'})).toHaveAttribute('aria-pressed','true')
    await page.keyboard.press('Escape')
    await expect(sortSheet).toHaveCount(0)
  }
})

test('footer unifies group spacing and shares editorial details in four desktop columns', async ({page}) => {
  await mockApi(page)
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('/about')
  const footer = page.locator('.footer__inner')
  const details = footer.locator('.footer__details')
  const address = footer.locator('.footer__address')
  await expect(details.locator('dt')).toHaveText(['Учредитель', 'Главный редактор', 'Контакты'])
  await expect(details.locator('dd').nth(0)).toHaveText('Университет ИТМО')
  await expect(details.locator('dd').nth(1)).toHaveText('Алексей Леонидович Итин')
  await expect(address.locator('dt')).toHaveText('Адрес учредителя и редакции')
  await expect(address.locator('dd')).toHaveText('197101, г. Санкт-Петербург, Кронверкский проспект, д.49')
  await expect(footer.locator('.footer__groups nav h2')).toHaveText(['Разделы','Редакция','Соцсети'])
  const contacts = page.locator('section[aria-labelledby="contacts"]')
  const phone = details.getByRole('link',{name:'+7 (812) 480-03-10',exact:true})
  const email = details.getByRole('link',{name:'news@mbradio.ru',exact:true})
  for (const [link, href] of [[phone, 'tel:+78124800310'], [email, 'mailto:news@mbradio.ru']] as const) {
    await expect(link).toHaveAttribute('href', href)
    await expect(contacts.locator(`a[href="${href}"]`)).toHaveText((await link.textContent())!)
    await link.focus()
    await expect(link).toHaveCSS('outline-style','solid')
    await expect(link).toHaveCSS('color','rgb(255, 255, 255)')
  }
  const registration=footer.getByRole('link',{name:/Свидетельство СМИ/})
  await expect(registration).toHaveAttribute('href','/legal#official')
  await expect(registration).toHaveCSS('min-block-size','44px')
  for(const width of [320,390,767,768,1024,1199,1200,1440,1920]){
    await page.setViewportSize({width,height:900})
    const geometry=await footer.evaluate(el=>{
      const details=el.querySelector('.footer__details')!
      const groups=el.querySelector('.footer__groups')!
      const bottom=el.querySelector('.footer__bottom')!
      const address=el.querySelector('.footer__address')!
      const legal=el.querySelector('.footer__legal')!
      const logo=el.querySelector('.footer__brand')!
      const rect=groups.getBoundingClientRect()
      const cells=[...groups.children].map(c=>c.getBoundingClientRect())
      const rows=[...details.children].map(c=>c.getBoundingClientRect())
      const labels=[...el.querySelectorAll('.footer__group')].map(g=>{
        const label=g.firstElementChild!, content=g.children[1]
        return {gap:content.getBoundingClientRect().top-label.getBoundingClientRect().bottom,font:getComputedStyle(label).font}
      })
      const hits=[...groups.querySelectorAll('a')].map(c=>c.getBoundingClientRect())
      return {
        cells:cells.map(c=>({left:c.left,right:c.right,top:c.top,bottom:c.bottom,width:c.width})),
        tracks:getComputedStyle(groups).gridTemplateColumns.split(' ').map(parseFloat),
        columnGap:parseFloat(getComputedStyle(groups).columnGap),
        groupGap:parseFloat(getComputedStyle(groups).rowGap),
        detailGaps:rows.slice(1).map((r,i)=>r.top-rows[i].bottom),
        labels,
        within:cells.every(c=>c.left>=rect.left-1&&c.right<=rect.right+1),
        hitTargets:hits.every(c=>c.height>=44&&c.left>=rect.left-1&&c.right<=rect.right+1),
        lowerGap:address.getBoundingClientRect().top-rect.bottom,
        addressToLegal:legal.getBoundingClientRect().top-address.getBoundingClientRect().bottom,
        addressBelowGrid:address.getBoundingClientRect().top>=rect.bottom&&address.getBoundingClientRect().bottom<=legal.getBoundingClientRect().top,
        logoRight:logo.getBoundingClientRect().right,bottomRight:bottom.getBoundingClientRect().right,
        logoBottom:logo.getBoundingClientRect().bottom,bottomBottom:bottom.getBoundingClientRect().bottom,
        documentFits:document.documentElement.scrollWidth<=document.documentElement.clientWidth+1
      }
    })
    const columnCount=width<768?1:width<1200?2:4
    expect(geometry.tracks,`${width} px columns`).toHaveLength(columnCount)
    expect(geometry.within&&geometry.hitTargets&&geometry.addressBelowGrid&&geometry.documentFits,`${width} px bounds`).toBe(true)
    expect(geometry.groupGap).toBe(24)
    expect(geometry.detailGaps).toEqual([24,24])
    expect(geometry.lowerGap).toBeCloseTo(24,0)
    expect(geometry.addressToLegal).toBeCloseTo(24,0)
    expect(geometry.labels.every(l=>Math.abs(l.gap-8)<1&&l.font===geometry.labels[0].font)).toBe(true)
    expect(geometry.logoRight).toBeCloseTo(geometry.bottomRight,0)
    expect(geometry.logoBottom).toBeCloseTo(geometry.bottomBottom,0)
    for(const [i,cell] of geometry.cells.entries()){
      const row=Math.floor(i/columnCount), col=i%columnCount, first=geometry.cells[row*columnCount]
      expect(cell.top).toBeCloseTo(first.top,0)
      expect(cell.width).toBeCloseTo(geometry.tracks[col],0)
      if(col) expect(cell.left-geometry.cells[i-1].right).toBeCloseTo(geometry.columnGap,0)
      if(row&&col===0){
        const previous=geometry.cells.slice((row-1)*columnCount,row*columnCount)
        expect(cell.top-Math.max(...previous.map(c=>c.bottom))).toBeCloseTo(24,0)
      }
    }
  }
})
