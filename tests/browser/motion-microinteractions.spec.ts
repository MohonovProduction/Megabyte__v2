import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'

test('editorial ink animates only its own color, not inherited icon geometry', async ({page}) => {
  await page.goto('/showcase.html')
  const card = page.locator('.editorial-card[href]').first()
  await card.scrollIntoViewIfNeeded()
  const title = card.locator('.editorial-card__title')
  await expect(title).toHaveCSS('transition-property','color')
  const original = await title.evaluate(node => getComputedStyle(node).color)
  const geometry = await card.boundingBox()
  await card.focus()
  await expect.poll(() => title.evaluate(node => getComputedStyle(node).color)).not.toBe(original)
  expect((await card.boundingBox())!.width).toBeCloseTo(geometry!.width, 1)
  expect((await card.boundingBox())!.height).toBeCloseTo(geometry!.height, 1)
  const icon = page.locator('#base-button-demo .app-icon').first()
  await expect(icon).toHaveCSS('transition-duration','0s')
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(title).toHaveCSS('transition-duration','0s')
})

test('chart number and play glyph never overlap during focus, reversal and touch fallback', async ({page}, testInfo) => {
  await page.goto('/showcase.html')
  const row = page.locator('#showcase-podcast-chart-episodes .podcast-chart__row:not([aria-current]):not([data-action-active])').first()
  const button = row.locator('button.podcast-play-button')
  const number = row.locator('.podcast-chart__row-number')
  const content = button.locator('.motion-control__content')
  await row.scrollIntoViewIfNeeded()
  await page.mouse.move(0,0)
  const precise = await page.evaluate(() => matchMedia('(min-width: 768px) and (hover: hover) and (pointer: fine)').matches)
  await expect(number).toHaveCSS('opacity',precise ? '1' : '0')
  await expect(content).toHaveCSS('opacity',precise ? '0' : '1')
  await expect(row.locator('.podcast-chart__row-control')).toHaveCSS('transition-duration','0.18s')
  const frames = await row.evaluate(async el => {
    // Stretch only the test scope after verifying the production duration.
    // Software-rendered WebKit can deliver very few RAFs in 180ms.
    const control = el.querySelector<HTMLElement>('.podcast-chart__row-control')!
    control.style.setProperty('--motion-content-swap','800ms')
    const button = el.querySelector<HTMLButtonElement>('.podcast-play-button')!
    const number = el.querySelector<HTMLElement>('.podcast-chart__row-number')!
    const ink = button.querySelector<HTMLElement>('.motion-control__content')!
    const initial = button.getBoundingClientRect()
    const result: {n:number;i:number;surface:number;width:number;height:number}[] = []
    const start = performance.now()
    const actions = [() => button.focus({preventScroll:true}), () => button.blur(), () => button.focus({preventScroll:true})]
    let step = 0
    while (performance.now()-start < 1900) {
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
      if (step < actions.length && performance.now()-start > step*260) actions[step++]()
      const box = button.getBoundingClientRect()
      result.push({n:Number(getComputedStyle(number).opacity),i:Number(getComputedStyle(ink).opacity),
        surface:Number(getComputedStyle(button,'::before').opacity),width:box.width-initial.width,height:box.height-initial.height})
    }
    control.style.removeProperty('--motion-content-swap')
    return result
  })
  expect(frames.length).toBeGreaterThan(5)
  expect(frames.every(frame => !(frame.n > .005 && frame.i > .005) &&
    Math.abs(frame.surface-frame.i)<.01 && Math.abs(frame.width)<.1 && Math.abs(frame.height)<.1)).toBe(true)
  if (precise) expect(frames.some(frame => frame.n > .01 && frame.n < .99 || frame.i > .01 && frame.i < .99)).toBe(true)
  await expect(button).toBeFocused()
  await expect(content).toHaveCSS('opacity','1')
  await expect(number).toHaveCSS('opacity','0')
  if (testInfo.project.name === 'desktop') {
    await button.blur()
    await row.hover()
    await expect(content).toHaveCSS('opacity','1')
    await page.mouse.move(0,0)
    await expect(number).toHaveCSS('opacity','1')
  }
  await page.emulateMedia({reducedMotion:'reduce'})
  await button.focus()
  await expect(number).toHaveCSS('opacity','0')
  await expect(content).toHaveCSS('opacity','1')
  await expect(row.locator('.podcast-chart__row-control')).toHaveCSS('transition-duration','0s')
})

test('audio progress is monotonic outside a gesture and directly tracks a dragged thumb', async ({page}) => {
  await page.goto('/showcase.html')
  const timeline = page.locator('#podcast-covers .podcast-timeline').first()
  const slider = timeline.getByRole('slider')
  const rail = timeline.locator('.podcast-timeline__rail')
  const fill = timeline.locator('.podcast-timeline__fill')
  await slider.scrollIntoViewIfNeeded()
  await slider.press('Home')
  await expect(slider).toHaveAttribute('aria-valuenow','0')
  await expect(fill).toHaveCSS('inline-size','0px')
  const samples = await slider.evaluate(async el => {
    const rail = el.querySelector<HTMLElement>('.podcast-timeline__rail')!
    const fill = rail.querySelector<HTMLElement>('.podcast-timeline__fill')!
    el.dispatchEvent(new KeyboardEvent('keydown',{key:'End',bubbles:true}))
    const values:number[] = []
    const start=performance.now()
    while(performance.now()-start<500) {
      await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()))
      values.push(fill.getBoundingClientRect().width/rail.getBoundingClientRect().width)
    }
    return values
  })
  expect(samples.length).toBeGreaterThan(3)
  expect(samples.every((value,index) => value<=1.002 && value>=0 && (!index || value>=samples[index-1]-.002))).toBe(true)
  expect(samples.at(-1)).toBeCloseTo(1,2)
  await expect(slider).toHaveAttribute('aria-valuenow','3827')

  const box = (await rail.boundingBox())!
  await page.mouse.move(box.x+box.width*.25, box.y+box.height/2)
  await page.mouse.down()
  await expect(timeline).toHaveClass(/podcast-timeline--preview/)
  await expect(fill).toHaveCSS('transition-duration','0s')
  await page.mouse.move(box.x+box.width*.7, box.y+box.height/2)
  await expect.poll(() => fill.evaluate(node => node.getBoundingClientRect().width/node.parentElement!.getBoundingClientRect().width)).toBeCloseTo(.7,1)
  await page.mouse.up()
  await expect(timeline).not.toHaveClass(/podcast-timeline--preview/)
  expect(Number(await slider.getAttribute('aria-valuenow'))/3827).toBeCloseTo(.7,1)
  await page.emulateMedia({reducedMotion:'reduce'})
  await slider.press('Home')
  await expect(fill).toHaveCSS('inline-size','0px')
})

test('timeline shows actual position even when seeking is unavailable', async ({page}) => {
  await page.goto('/showcase.html')
  const timelines = page.locator('#podcast-covers .podcast-timeline')
  const time = (index: number) => timelines.nth(index).locator('.podcast-timeline__time').first()
  await expect(time(1)).toHaveText('00:00')
  await expect(timelines.nth(1).locator('.podcast-timeline__total')).toHaveText('—')
  await expect(timelines.nth(1).getByRole('slider')).toHaveCount(0)
  await expect(time(2)).toHaveText('03:15')
  await expect(timelines.nth(2).getByRole('slider')).toHaveCount(0)
  await expect(timelines.nth(2).locator('.podcast-timeline__total')).toHaveText('—')

  const slider = timelines.first().getByRole('slider')
  await slider.press('Home')
  await expect(time(0)).toHaveText('00:00')
  await slider.press('ArrowRight')
  await expect(time(0)).toHaveText('00:05')
  await slider.press('End')
  await expect(time(0)).toHaveText('1:03:47')
})

test('placeholder remains during image fade; skeleton animation is viewport-gated and reduced-motion safe', async ({page}) => {
  let release!: () => void
  const gate = new Promise<void>(resolve => { release=resolve })
  const image = 'https://mbradio.ru/fixture-motion-image.png'
  const article = {id:1,title:'Проверка загрузки изображения',generation:2,published_date:'2026-12-01',authors:[],tag:[],
    body:{blocks:[{type:'image',data:{file:{url:image,width:96,height:96},alt:'Изображение'}}]}}
  await page.route('https://mbradio.ru/api/**', route => {
    const path=new URL(route.request().url()).pathname
    return route.fulfill({json:path==='/api/catalog/articles/1'?article:path.endsWith('/recommended/')?[]:{count:0,results:[],next:null},headers:{'Access-Control-Allow-Origin':'*'}})
  })
  await page.route(image, async route => {
    await gate
    await route.fulfill({body:readFileSync(new URL('../../public/favicon-96x96.png',import.meta.url)),
      contentType:'image/png',headers:{'Access-Control-Allow-Origin':'*'}})
  })
  await page.goto('/publication/1', {waitUntil:'domcontentloaded'})
  const figure = page.locator('.reader-prose .reader-figure__media').first()
  try {
    await figure.scrollIntoViewIfNeeded()
    await expect(figure.locator('img')).toHaveClass(/decoded-image--loading/)
    await expect(figure).toHaveAttribute('data-shimmer-visible','')
    const moving = await figure.evaluate(el=>getComputedStyle(el,'::before').animationPlayState)
    expect(moving).toBe('running')
    await expect(figure.locator('img')).toHaveCSS('transition-duration','0.18s')
    const before = await figure.evaluate(el=>{
      el.style.setProperty('--motion-image-reveal','800ms')
      return getComputedStyle(el).backgroundColor
    })
    const trace = figure.evaluate(async el => {
      const frames:{opacity:number;bg:string}[]=[]
      const start=performance.now()
      while(performance.now()-start<2600) {
        await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()))
        frames.push({opacity:Number(getComputedStyle(el.querySelector('img')!).opacity),bg:getComputedStyle(el).backgroundColor})
        el.setAttribute('data-test-sampling','')
        if (frames.length>3 && frames.at(-1)!.opacity===1) break
      }
      return frames
    })
    await expect(figure).toHaveAttribute('data-test-sampling','')
    release()
    await expect(figure.locator('img')).toHaveClass(/decoded-image--ready/)
    const frames = await trace
    const intermediate = frames.filter(frame=>frame.opacity>.02 && frame.opacity<.98)
    expect(intermediate.length).toBeGreaterThan(0)
    expect(intermediate.some(frame=>frame.bg!==before && frame.bg!=='rgba(0, 0, 0, 0)')).toBe(true)
    await expect(figure.locator('img')).toHaveCSS('opacity','1')
    await expect(figure).not.toHaveAttribute('data-shimmer-track','')
    await expect(figure).toHaveCSS('background-color','rgba(0, 0, 0, 0)')
  } finally { release() }
  await page.goto('/showcase.html')
  const skeleton = page.locator('#podcast-covers .editorial-shimmer').first()
  await skeleton.scrollIntoViewIfNeeded()
  await expect(skeleton).toHaveAttribute('data-shimmer-visible','')
  await expect.poll(()=>skeleton.evaluate(el=>getComputedStyle(el,'::before').animationPlayState)).toBe('running')
  await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}))
  await expect(skeleton).not.toHaveAttribute('data-shimmer-visible','')
  await expect.poll(()=>skeleton.evaluate(el=>getComputedStyle(el,'::before').animationPlayState)).toBe('paused')
  await page.emulateMedia({reducedMotion:'reduce'})
  await skeleton.scrollIntoViewIfNeeded()
  await expect.poll(()=>skeleton.evaluate(el=>getComputedStyle(el,'::before').animationName)).toBe('none')
})

test('gallery marker stays inside its token-defined range and selection follows actual slide', async ({page}) => {
  await page.goto('/showcase.html')
  const gallery = page.locator('#article-body-demo .reader-gallery').first()
  const controls = gallery.getByRole('group',{name:'Выбор фотографии'})
  const first = controls.getByRole('button',{name:'Фото 1 из 2'})
  const second = controls.getByRole('button',{name:'Фото 2 из 2'})
  await controls.scrollIntoViewIfNeeded()
  await expect(first).toHaveAttribute('aria-current','true')
  const frames = await controls.evaluate(async el=>{
    const dots = [...el.querySelectorAll<HTMLButtonElement>('button')]
    const widths=()=>dots.map(dot=>parseFloat(getComputedStyle(dot,'::before').width))
    const [max,min]=widths()
    dots[1].click()
    const samples:number[][]=[]
    const start=performance.now()
    while(performance.now()-start<1100) {
      await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()))
      samples.push(widths())
    }
    return {min,max,samples}
  })
  expect(frames.samples.every(values=>values.every(width=>width>=frames.min-.1 && width<=frames.max+.1))).toBe(true)
  await expect(second).toHaveAttribute('aria-current','true')
  await expect(first).not.toHaveAttribute('aria-current','true')
  await page.emulateMedia({reducedMotion:'reduce'})
  await first.click()
  await expect(first).toHaveAttribute('aria-current','true')
  await expect.poll(()=>first.evaluate(el=>getComputedStyle(el,'::before').transitionDuration)).toBe('0s')
})

test('article contents indicator stays bounded and tracks the visible heading', async ({page}) => {
  const blocks = ['Первый раздел','Второй раздел','Третий раздел'].flatMap(text=>[
    {type:'header',data:{text,level:2}},
    ...Array.from({length:10},()=>({type:'paragraph',data:{text:'Пример редакционного текста. '.repeat(20)}}))
  ])
  const article = {id:1,title:'Проверка оглавления',published_date:'2026-12-01',generation:2,authors:[],tag:[],body:{blocks}}
  await page.route('https://mbradio.ru/api/**', route => {
    const path=new URL(route.request().url()).pathname
    return route.fulfill({json:path==='/api/catalog/articles/1'?article:path.endsWith('/recommended/')?[]:{count:0,results:[],next:null},headers:{'Access-Control-Allow-Origin':'*'}})
  })
  await page.goto('/publication/1')
  const second=page.getByRole('heading',{name:'Второй раздел'})
  await expect(second).toBeVisible()
  const toc = page.locator('.toc')
  const desktop = await toc.isVisible()
  const host=desktop?toc:page.locator('.toc-trigger')
  const indicators=host.locator('i')
  await expect(indicators).toHaveCount(3)
  const result=await host.evaluate(async el=>{
    const indicators=[...el.querySelectorAll('i')]
    const widths=()=>indicators.map(dot=>dot.getBoundingClientRect().width)
    const min=Math.min(...widths()),max=Math.max(...widths())
    const heading=document.querySelectorAll<HTMLElement>('.reader-prose h2[id^="section-"]')[1]
    heading.scrollIntoView({block:'start',behavior:'instant'})
    const frames:number[][]=[]
    const start=performance.now()
    while(performance.now()-start<600) {
      await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()))
      frames.push(widths())
    }
    return {min,max,frames}
  })
  expect(result.frames.every(frame=>frame.every(width=>width>=result.min-.1 && width<=result.max+.1))).toBe(true)
  if (desktop) await expect(toc.getByRole('link',{name:'Второй раздел'})).toHaveAttribute('aria-current','location')
  else await expect(indicators.nth(1)).toHaveClass('active')
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(indicators.nth(1)).toHaveCSS('transition-duration','0s')
})
