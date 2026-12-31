import { expect, test } from '@playwright/test'

test('actual MotionSwap retargets natural height without overshoot and clears constraints', async ({page}) => {
  await page.goto('/showcase.html#motion')
  const sample=page.getByRole('region',{name:/Реальный пространственный переход/})
  const frame=sample.locator('.motion-swap')
  await frame.scrollIntoViewIfNeeded()
  const trace=await sample.evaluate(async el=>{
    const host=el.querySelector<HTMLElement>('.motion-swap')!
    const controls=[...el.querySelectorAll<HTMLButtonElement>('[role="group"] button')]
    const extra=[...el.querySelectorAll<HTMLButtonElement>('button')].find(button=>button.textContent?.includes('Добавить / убрать'))!
    const from=host.getBoundingClientRect().height
    const duration=getComputedStyle(host).getPropertyValue('--motion-spatial-panel').trim()
    // Test scope is prolonged after verifying its production role; slower
    // software WebKit must still sample intermediate layout frames.
    host.style.setProperty('--motion-spatial-panel','800ms')
    controls[2].click()
    const heights:number[]=[]
    let changed=false, minActive=100, maxActive=0
    const start=performance.now()
    while(performance.now()-start<1800) {
      await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()))
      heights.push(host.getBoundingClientRect().height)
      const active=[...host.children].filter(child=>!(child as HTMLElement).inert && getComputedStyle(child).display!=='none')
      minActive=Math.min(minActive,active.length);maxActive=Math.max(maxActive,active.length)
      if(!changed && performance.now()-start>180) { extra.click();changed=true }
    }
    const final=host.getBoundingClientRect().height
    const natural=host.firstElementChild!.getBoundingClientRect().height
    host.style.removeProperty('--motion-spatial-panel')
    return {duration,from,final,natural,heights,minActive,maxActive}
  })
  expect(trace.duration).toBe('400ms')
  expect(trace.final).toBeGreaterThan(trace.from+100)
  expect(trace.heights.length).toBeGreaterThan(5)
  expect(trace.heights.some(height=>height>trace.from+5 && height<trace.final-5)).toBe(true)
  expect(trace.heights.every((height,i)=>height>=trace.from-2&&height<=trace.final+2&&(!i||height>=trace.heights[i-1]-2))).toBe(true)
  expect(trace.minActive).toBe(1)
  expect(trace.maxActive).toBe(1)
  expect(trace.final).toBeCloseTo(trace.natural,0)
  await expect(frame).not.toHaveAttribute('data-spatial-resizing','')
  await expect.poll(()=>frame.evaluate(el=>(el as HTMLElement).style.blockSize)).toBe('')
})

test('keyed and mounted panel swaps keep one accessible surface through interruption and reduced motion', async ({page})=>{
  await page.goto('/showcase.html#motion')
  const sample=page.getByRole('region',{name:/Реальный пространственный переход/})
  const frame=sample.locator('.motion-swap')
  await frame.scrollIntoViewIfNeeded()
  const result=await sample.evaluate(async el=>{
    const host=el.querySelector<HTMLElement>('.motion-swap')!
    const buttons=[...el.querySelectorAll<HTMLButtonElement>('[role="group"] button')]
    host.style.setProperty('--motion-spatial-panel','800ms')
    host.style.setProperty('--motion-spatial-exit','400ms')
    const samples:{active:number;departing:number;exposed:number}[]=[]
    const start=performance.now()
    const states=[2,1,0,2]
    let step=0
    while(performance.now()-start<900) {
      await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()))
      if(step<states.length && performance.now()-start>step*70) {
        buttons[states[step++]].click()
        await Promise.resolve()
      }
      const panels=[...host.children] as HTMLElement[]
      samples.push({active:panels.filter(p=>!p.inert).length,
        departing:panels.filter(p=>p.inert&&getComputedStyle(p).visibility!=='hidden').length,
        exposed:panels.filter(p=>p.inert&&p.getAttribute('aria-hidden')!=='true').length})
    }
    return samples
  })
  expect(result.every(s=>s.active===1 && s.departing<=1 && s.exposed===0)).toBe(true)
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(frame).not.toHaveAttribute('data-spatial-resizing','')
  await expect.poll(()=>frame.evaluate(el=>(el as HTMLElement).style.blockSize)).toBe('')
  await expect(frame.locator(':scope > *')).toHaveCount(1)

  const rail=page.locator('#podcast-rail-demo')
  const tabs=rail.getByRole('group',{name:'Подкасты'})
  const panels=rail.locator('.motion-swap').first()
  await tabs.getByRole('button',{name:'Серии'}).click()
  await expect(panels.locator(':scope > [inert]')).toHaveCount(1)
  await expect(panels.locator(':scope > [inert]')).toHaveAttribute('aria-hidden','true')
  await expect(panels.locator(':scope > *')).toHaveCount(2)
  await tabs.getByRole('button',{name:'Свежие выпуски'}).click()
  await expect(panels.locator(':scope > *')).toHaveCount(2)
  await expect(panels.locator(':scope > [inert]')).toHaveCount(1)
})

test('pagination retains current visual offset, only one inert snapshot, and snaps on reduced motion', async ({page})=>{
  const articles=Array.from({length:80},(_,i)=>({id:i+1,title:`Статья ${i+1}`,published_date:'2026-12-01',topic:'science'}))
  await page.route('https://mbradio.ru/api/**', route=>{
    const url=new URL(route.request().url()),offset=Number(url.searchParams.get('offset')??0),limit=Number(url.searchParams.get('limit')??10)
    const result=url.pathname==='/api/catalog/'?{count:articles.length,results:articles.slice(offset,offset+limit)}:{count:0,results:[],next:null}
    return route.fulfill({json:result,headers:{'Access-Control-Allow-Origin':'*'}})
  })
  await page.goto('/topics/science')
  const nav=page.getByRole('navigation',{name:'Пагинация — Наука'})
  const next=nav.getByRole('button',{name:'Следующая страница'})
  const grid=page.locator('#topic-list')
  const frame=grid.locator('..')
  await expect(grid.locator('.editorial-card')).not.toHaveCount(0)
  // Seek the real WAAPI animations to an in-progress frame in the browser.
  // Separate Playwright polling/click round trips could consume the positive
  // part of the second snapshot's trajectory on a slower CI renderer.
  const first=await next.evaluate(async (button:HTMLButtonElement)=>{
    const grid=document.querySelector<HTMLElement>('#topic-list')!
    const host=grid.parentElement!
    const production=getComputedStyle(host).getPropertyValue('--motion-pagination').trim()
    host.style.setProperty('--motion-pagination','1200ms')
    button.click()
    for(let i=0;i<120;i++) {
      const outgoing=host.querySelector<HTMLElement>('.editorial-page-snapshot')
      const liveAnimation=grid.getAnimations().find(a=>a.effect instanceof KeyframeEffect && a.effect.getKeyframes().some(k=>k.transform))
      const oldAnimation=outgoing?.getAnimations().find(a=>a.effect instanceof KeyframeEffect && a.effect.getKeyframes().some(k=>k.transform))
      if(liveAnimation&&oldAnimation) {
        liveAnimation.pause();oldAnimation.pause()
        await Promise.all([liveAnimation.ready,oldAnimation.ready])
        liveAnimation.currentTime=240;oldAnimation.currentTime=240
        const offset=new DOMMatrix(getComputedStyle(grid).transform).m41
        return {offset,production,distance:host.clientWidth}
      }
      await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()))
    }
    throw new Error('First pagination animation did not start')
  })
  expect(first.production).toBe('320ms')
  expect(first.offset).toBeGreaterThan(30)
  expect(first.offset).toBeLessThan(first.distance-5)
  await expect(nav.getByRole('button',{name:'Страница 2'})).toHaveAttribute('aria-current','page')
  await expect(frame.locator('.editorial-page-snapshot')).toHaveCount(1)
  await expect(frame.locator('.editorial-page-snapshot')).toHaveAttribute('aria-hidden','true')
  await expect(frame.locator('.editorial-page-snapshot')).toHaveAttribute('inert','')
  const second=await next.evaluate(async (button:HTMLButtonElement)=>{
    const grid=document.querySelector<HTMLElement>('#topic-list')!
    const host=grid.parentElement!
    const before=new DOMMatrix(getComputedStyle(grid).transform).m41
    const old=host.querySelector('.editorial-page-snapshot')
    button.click()
    for(let i=0;i<120;i++) {
      const outgoing=host.querySelector<HTMLElement>('.editorial-page-snapshot')
      const outgoingAnimation=outgoing?.getAnimations().find(a=>a.effect instanceof KeyframeEffect&&a.effect.getKeyframes().some(k=>k.transform))
      const incomingAnimation=grid.getAnimations().find(a=>a.effect instanceof KeyframeEffect&&a.effect.getKeyframes().some(k=>k.transform))
      if(outgoing&&outgoing!==old&&outgoingAnimation&&incomingAnimation) {
        outgoingAnimation.pause();incomingAnimation.pause()
        await Promise.all([outgoingAnimation.ready,incomingAnimation.ready])
        outgoingAnimation.currentTime=0;incomingAnimation.currentTime=0
        return {before,oldOffset:new DOMMatrix(getComputedStyle(outgoing).transform).m41,
          newOffset:new DOMMatrix(getComputedStyle(grid).transform).m41,distance:host.clientWidth}
      }
      await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()))
    }
    throw new Error('Second pagination animation did not start')
  })
  expect(second.before).toBeCloseTo(first.offset,0)
  expect(second.oldOffset).toBeGreaterThan(5)
  expect(second.oldOffset).toBeCloseTo(second.before,0)
  expect(second.newOffset).toBeCloseTo(second.before+second.distance,0)
  await expect(nav.getByRole('button',{name:'Страница 3'})).toHaveAttribute('aria-current','page')
  await expect(frame.locator('.editorial-page-snapshot')).toHaveCount(1)
  await expect(frame.locator('.editorial-page-snapshot [id]')).toHaveCount(0)
  await expect(frame.locator('.editorial-page-snapshot')).toHaveAttribute('inert','')
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(frame.locator('.editorial-page-snapshot')).toHaveCount(0)
  await expect(frame).not.toHaveClass(/editorial-list-frame--changing/)
  await expect(frame).not.toHaveAttribute('data-spatial-resizing','')
  await expect(nav.getByRole('button',{name:'Страница 3'})).toHaveAttribute('aria-current','page')
})

test('native sheet has a real bounded visual exit on both engines and can reopen without stale callbacks', async ({page})=>{
  await page.goto('/showcase.html')
  const opener=page.getByRole('button',{name:'Открыть пример диалога'})
  const dialog=page.locator('dialog[aria-label="Пример панели"]')
  await opener.click()
  await expect(dialog).toHaveAttribute('open','')
  // Native top-layer focus is immediate.
  await expect(dialog.getByRole('button',{name:'Закрыть'})).toBeFocused()
  await expect(dialog).toHaveCSS('opacity','1')
  const result=await dialog.evaluate(async el=>{
    const sheet=el as HTMLDialogElement
    const overlay=CSS.supports('overlay:auto')
    const exitToken=matchMedia('(max-width: 800px)').matches?'--motion-sheet-exit-duration':'--motion-spatial-exit'
    const actual=getComputedStyle(sheet).getPropertyValue(exitToken).trim()
    sheet.style.setProperty(exitToken,'800ms')
    sheet.querySelector<HTMLButtonElement>('button')!.click()
    const samples:{open:boolean;display:string;opacity:number;closing:boolean}[]=[]
    const start=performance.now()
    while(performance.now()-start<1400) {
      await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()))
      const style=getComputedStyle(sheet)
      samples.push({open:sheet.open,display:style.display,opacity:Number(style.opacity),closing:sheet.hasAttribute('data-sheet-closing')})
      if(!sheet.open && style.display==='none')break
    }
    sheet.style.removeProperty(exitToken)
    return {overlay,actual,samples}
  })
  expect(result.actual).toBe((page.viewportSize()?.width??1440)<=800?'400ms':'180ms')
  const intermediate=result.samples.filter(frame=>frame.display!=='none'&&frame.opacity>.01&&frame.opacity<.99)
  expect(intermediate.length).toBeGreaterThan(0)
  expect(intermediate.every(frame=>result.overlay ? !frame.open : frame.open&&frame.closing)).toBe(true)
  expect(result.samples.at(-1)?.open).toBe(false)
  await expect(dialog).not.toHaveAttribute('open','')
  await expect(opener).toBeFocused()
  await expect(dialog).toHaveAttribute('inert','')
  await expect(dialog).toHaveAttribute('aria-hidden','true')
  await opener.evaluate((button:HTMLButtonElement)=>button.click())
  await expect(dialog).toHaveAttribute('open','')
  await expect(dialog).not.toHaveAttribute('inert','')
  await expect(dialog).not.toHaveAttribute('aria-hidden','true')
  await page.waitForTimeout(500)
  await expect(dialog).toHaveAttribute('open','')
  await page.emulateMedia({reducedMotion:'reduce'})
  await dialog.getByRole('button',{name:'Закрыть'}).click()
  await expect(dialog).not.toHaveAttribute('open','')
  await expect(opener).toBeFocused()
})

test('mobile native sheet overshoots above its resting position and anticipates dismissal without scaling', async ({page})=>{
  await page.setViewportSize({width:390,height:844})
  await page.goto('/showcase.html')
  const opener=page.getByRole('button',{name:'Открыть пример диалога'})
  const dialog=page.locator('dialog[aria-label="Пример панели"]')
  await opener.scrollIntoViewIfNeeded()
  const entering=await opener.evaluate(async button=>{
    ;(button as HTMLButtonElement).click()
    const sheet=document.querySelector<HTMLDialogElement>('dialog[aria-label="Пример панели"]')!
    void getComputedStyle(sheet).transform
    const animations=sheet.getAnimations()
    const movement=animations.find(a=>a.effect instanceof KeyframeEffect && a.effect.getKeyframes().length>2 && a.effect.getKeyframes().some(k=>k.transform))!
    if(!movement)throw new Error('No sampled native sheet entrance spring')
    for(const animation of animations)animation.pause()
    await Promise.all(animations.map(a=>a.ready))
    const duration=Number(movement.effect!.getTiming().duration)
    const samples=[]
    for(let i=0;i<=30;i++) {
      movement.currentTime=duration*i/30
      const matrix=new DOMMatrix(getComputedStyle(sheet).transform)
      samples.push({y:matrix.m42,x:matrix.m41,sx:matrix.m11,sy:matrix.m22})
    }
    const height=sheet.getBoundingClientRect().height
    for(const animation of animations)animation.finish()
    return {duration,height,samples}
  })
  await expect(dialog).toHaveAttribute('open','')
  await expect(dialog.getByRole('button',{name:'Закрыть'})).toBeFocused()
  expect(entering.samples[0].y).toBeGreaterThan(entering.height*.95)
  const peak=Math.min(...entering.samples.map(sample=>sample.y))
  expect(peak).toBeLessThan(-1)
  expect(peak).toBeGreaterThanOrEqual(-4.1)
  expect(Math.abs(entering.samples.at(-1)!.y)).toBeLessThan(.5)
  expect(Math.abs(entering.samples[28]!.y/entering.samples[0]!.y)).toBeLessThan(.0015)
  expect(entering.samples.every(s=>s.x===0&&s.sx===1&&s.sy===1)).toBe(true)
  expect(entering.duration).toBeGreaterThan(320)
  expect(entering.duration).toBeLessThan(1000)

  const leaving=await dialog.evaluate(async el=>{
    const sheet=el as HTMLDialogElement
    sheet.querySelector<HTMLButtonElement>('button')!.click()
    void getComputedStyle(sheet).transform
    const animations=sheet.getAnimations()
    const movement=animations.find(a=>(a as CSSTransition).transitionProperty==='transform')!
    if(!movement)throw new Error('No native sheet exit transition')
    for(const animation of animations)animation.pause()
    await Promise.all(animations.map(a=>a.ready))
    const duration=Number(movement.effect!.getTiming().duration)
    const samples=[]
    for(let i=0;i<=30;i++) {
      movement.currentTime=duration*i/30
      const matrix=new DOMMatrix(getComputedStyle(sheet).transform)
      samples.push({y:matrix.m42,x:matrix.m41,sx:matrix.m11,sy:matrix.m22})
    }
    for(const animation of animations)animation.finish()
    return {duration,samples}
  })
  expect(leaving.duration).toBe(400)
  const anticipation=Math.min(...leaving.samples.map(sample=>sample.y))
  const anticipationIndex=leaving.samples.findIndex(sample=>sample.y===anticipation)
  expect(anticipation).toBeLessThan(-1)
  expect(anticipation).toBeGreaterThan(-entering.height*.05)
  expect(anticipationIndex).toBeLessThan(15)
  expect(leaving.samples.at(-1)!.y).toBeGreaterThan(entering.height*.95)
  expect(leaving.samples.every(s=>s.x===0&&s.sx===1&&s.sy===1)).toBe(true)
  await expect(dialog).not.toHaveAttribute('open','')
  await expect(opener).toBeFocused()

  await opener.click()
  await expect(dialog).toHaveCSS('transform','none')
  // Reverse a real in-flight close rather than waiting for its completion.
  await opener.evaluate(async button=>{
    const sheet=document.querySelector<HTMLDialogElement>('dialog[aria-label="Пример панели"]')!
    sheet.querySelector<HTMLButtonElement>('button')!.click()
    await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()))
    ;(button as HTMLButtonElement).click()
  })
  await expect(dialog).toHaveAttribute('open','')
  await expect(dialog).toHaveCSS('transform','none')
  await expect(dialog).not.toHaveAttribute('aria-hidden','true')
  await expect(dialog).not.toHaveAttribute('inert','')
  await expect(dialog.getByRole('button',{name:'Закрыть'})).toBeFocused()
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(dialog).toHaveCSS('transform','none')
  await page.keyboard.press('Escape')
  await expect(dialog).not.toHaveAttribute('open','')
  await expect(opener).toBeFocused()
})

test('native sheet interruption starts exit and reopening at the actual sampled pose', async ({page})=>{
  await page.setViewportSize({width:390,height:844})
  await page.goto('/showcase.html')
  const opener=page.getByRole('button',{name:'Открыть пример диалога'})
  const dialog=page.locator('dialog[aria-label="Пример панели"]')
  await opener.scrollIntoViewIfNeeded()
  const trace=await opener.evaluate(async button=>{
    const sheet=document.querySelector<HTMLDialogElement>('dialog[aria-label="Пример панели"]')!
    const enter=()=>sheet.getAnimations().find(a=>a.effect instanceof KeyframeEffect&&a.effect.getKeyframes().length>2&&a.effect.getKeyframes().some(k=>k.transform))!
    const y=()=>new DOMMatrix(getComputedStyle(sheet).transform).m42
    ;(button as HTMLButtonElement).click()
    const first=enter()
    first.pause()
    await first.ready
    first.currentTime=100
    const before=y()
    sheet.querySelector<HTMLButtonElement>('button')!.click()
    void getComputedStyle(sheet).transform
    const exit=sheet.getAnimations().find(a=>(a as CSSTransition).transitionProperty==='transform')!
    exit.pause()
    await exit.ready
    exit.currentTime=0
    const exitStart=y()
    exit.currentTime=200
    const reverse=y()
    ;(button as HTMLButtonElement).click()
    const second=enter()
    second.pause()
    await second.ready
    second.currentTime=0
    const reopenStart=y()
    second.finish()
    return {before,exitStart,reverse,reopenStart}
  })
  expect(trace.before).toBeGreaterThan(5)
  expect(Math.abs(trace.exitStart-trace.before)).toBeLessThan(1)
  expect(Math.abs(trace.reopenStart-trace.reverse)).toBeLessThan(1)
  await expect(dialog).toHaveCSS('transform','none')
  await expect(dialog.getByRole('button',{name:'Закрыть'})).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(dialog).not.toHaveAttribute('open','')
  await expect(opener).toBeFocused()
  await opener.click()
  await expect(dialog).toHaveAttribute('data-sheet-entering','')
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(dialog).not.toHaveAttribute('data-sheet-entering','')
  await expect(dialog).toHaveCSS('transform','none')
  await page.keyboard.press('Escape')
  await expect(opener).toBeFocused()
})

test('mobile native sheet stays visible through its actual downward slide before top-layer removal', async ({page})=>{
  await page.setViewportSize({width:390,height:844})
  await page.route('https://mbradio.ru/api/**',route=>route.fulfill({
    json:route.request().url().includes('/authors')?[]:{count:0,results:[],next:null},
    headers:{'Access-Control-Allow-Origin':'*'}
  }))
  await page.goto('/articles')
  const opener=page.getByRole('button',{name:'Фильтрация',exact:true})
  const dialog=page.locator('dialog[aria-label="Фильтрация"]')
  await opener.click()
  await expect(dialog).toHaveCSS('transform','none')
  await expect(dialog).toHaveCSS('opacity','1')

  const leaving=await dialog.evaluate(async el=>{
    const sheet=el as HTMLDialogElement
    const height=sheet.getBoundingClientRect().height
    sheet.querySelector<HTMLButtonElement>('button')!.click()
    void getComputedStyle(sheet).transform
    const timings=sheet.getAnimations().filter(a=>['opacity','transform'].includes((a as CSSTransition).transitionProperty))
      .map(a=>Number(a.effect!.getTiming().duration))
    const start=performance.now()
    const samples=[]
    while(performance.now()-start<1400) {
      const style=getComputedStyle(sheet)
      const opacity=Number(style.opacity)
      const backdrop=Number(getComputedStyle(sheet,'::backdrop').opacity)
      const matrix=new DOMMatrix(style.transform)
      samples.push({elapsed:performance.now()-start,y:matrix.m42/height,opacity,backdrop,display:style.display,connected:sheet.isConnected})
      if(!sheet.isConnected||(!sheet.open&&style.display==='none'))break
      await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()))
    }
    return {timings,samples}
  })
  expect(leaving.timings).toEqual([400,400])
  const visible=leaving.samples.filter(s=>s.connected&&s.display!=='none'&&s.opacity>.1)
  // Actual frames, rather than a paused animation sampled at chosen offsets.
  // The old curve had opacity <.025 after moving only 14% of its height.
  const travel=visible.filter(s=>s.y>.15&&s.y<.85)
  expect(travel.length).toBeGreaterThanOrEqual(2)
  expect(visible.some(s=>s.y>.45&&s.opacity>.25)).toBe(true)
  expect(visible.some(s=>s.y>.15&&s.y<.65&&s.backdrop>.25)).toBe(true)
  expect(leaving.samples.at(-1)?.elapsed).toBeGreaterThan(300)
  const final=leaving.samples.at(-1)!
  expect(!final.connected||final.display==='none').toBe(true)
  await expect(dialog).toHaveCount(0)
  await expect(opener).toBeFocused()
})

test('filter popup keeps desktop overlay and animates mobile inline flow without stale interactive panels', async ({page})=>{
  await page.goto('/showcase.html')
  const sample=page.locator('#catalog-filters')
  const mobile=await sample.getByRole('button',{name:'Фильтрация'}).isVisible()
  if(mobile) await sample.getByRole('button',{name:'Фильтрация'}).click()
  const trigger=sample.getByRole('button',{name:'Авторы',exact:true})
  const flow=sample.locator('.filter-pop').first().locator('.filter-panel-flow')
  await trigger.click()
  const panel=flow.locator('.filter-panel')
  await expect(panel).toBeVisible()
  if(mobile) {
    await expect(flow).toHaveAttribute('data-spatial-resizing','')
    await expect(flow).not.toHaveAttribute('data-spatial-resizing','')
    expect(await flow.evaluate(el=>el.getBoundingClientRect().height)).toBeGreaterThan(0)
  } else {
    await expect(flow).toHaveCSS('display','contents')
    await expect(panel).toHaveCSS('position','absolute')
    await expect(flow).not.toHaveAttribute('data-spatial-resizing','')
  }
  await trigger.press('Escape')
  await expect(trigger).toBeFocused()
  await expect(trigger).toHaveAttribute('aria-expanded','false')
  // Check the invariant in one query: the surface may be removed between
  // protocol calls as its exit finishes, but it must never remain interactive
  // or accessible after closure. The next test samples the actual inert exit.
  await expect(flow.locator('.filter-panel:not([inert]), .filter-panel:not([aria-hidden="true"])')).toHaveCount(0)
  await expect(panel).toHaveCount(0)
  await expect(flow).not.toHaveAttribute('data-spatial-resizing','')
  if(mobile) {
    const opener=sample.getByRole('button',{name:'Фильтрация'})
    const dialog=sample.locator('dialog')
    await page.keyboard.press('Escape')
    await expect(sample.locator('dialog[open]')).toHaveCount(0)
    await expect(opener).toBeFocused()
    await opener.evaluate((button:HTMLButtonElement)=>button.click())
    await expect(dialog).toHaveAttribute('open','')
    await page.waitForTimeout(450)
    await expect(dialog).toHaveAttribute('open','')
  }
})

test('filter entrance overshoots down without scaling, retains monotonic layout and settles on interruption', async ({page})=>{
  await page.goto('/showcase.html')
  const sample=page.locator('#catalog-filters')
  const mobile=await sample.getByRole('button',{name:'Фильтрация'}).isVisible()
  if(mobile) {
    await sample.getByRole('button',{name:'Фильтрация'}).click()
    await expect(sample.locator('dialog')).toHaveCSS('opacity','1')
  }
  const trigger=sample.getByRole('button',{name:'Авторы',exact:true})
  await trigger.scrollIntoViewIfNeeded()
  const pop=sample.locator('.filter-pop').first()
  const flow=pop.locator('.filter-panel-flow')
  const panel=flow.locator('.filter-panel')
  const trace=await pop.evaluate(async el=>{
    const root=el as HTMLElement
    const trigger=root.querySelector<HTMLButtonElement>('[data-filter-trigger]')!
    const flow=root.querySelector<HTMLElement>('.filter-panel-flow')!
    const style=getComputedStyle(root)
    const duration=style.getPropertyValue('--motion-surface-reveal-visual-duration').trim()
    const bounce=style.getPropertyValue('--motion-surface-reveal-bounce').trim()
    const offset=style.getPropertyValue('--motion-surface-reveal-offset').trim()
    // Verify real defaults, then prolong only the local test scope to reliably
    // capture the positive spring peak on slow software-rendered WebKit.
    root.style.setProperty('--motion-surface-reveal-visual-duration','650ms')
    root.style.setProperty('--motion-spatial-panel','850ms')
    const samples:{y:number;scaleX:number;scaleY:number;height:number;opacity:number}[]=[]
    trigger.click()
    await Promise.resolve()
    const opening=flow.querySelector<HTMLElement>('.filter-panel:not([inert])')!
    const spring=opening.getAnimations().find(a=>a.effect instanceof KeyframeEffect&&a.effect.getKeyframes().length>2&&a.effect.getKeyframes().some(k=>k.transform))!
    // Seek the real compositor's sampled curve to its first crest, then
    // restart the same opening from 0. Sparse WebKit RAF delivery in CI
    // may skip a complete positive lobe, so do not infer a missing crest
    // from real-time sampling alone. The layout and opacity checks below
    // still follow the live animation and its final handoff.
    spring.pause()
    await spring.ready
    const frames=(spring.effect as KeyframeEffect).getKeyframes()
    const yOf=(keyframe:ComputedKeyframe)=>new DOMMatrix(String(keyframe.transform)).m42
    const crest=frames.reduce((peak,k)=>yOf(k)>yOf(peak)?k:peak)
    spring.currentTime=Number(spring.effect!.getTiming().duration)*crest.computedOffset
    const nativePeak=new DOMMatrix(getComputedStyle(opening).transform).m42
    spring.currentTime=0
    spring.play()
    const start=performance.now()
    while(performance.now()-start<2000) {
      await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()))
      const p=flow.querySelector<HTMLElement>('.filter-panel:not([inert])')
      if(!p)continue
      const cs=getComputedStyle(p),matrix=new DOMMatrix(cs.transform==='none'?undefined:cs.transform)
      samples.push({y:matrix.m42,scaleX:matrix.a,scaleY:matrix.d,height:flow.getBoundingClientRect().height,opacity:Number(cs.opacity)})
    }
    root.style.removeProperty('--motion-surface-reveal-visual-duration')
    root.style.removeProperty('--motion-spatial-panel')
    return {duration,bounce,offset,samples,nativePeak}
  })
  expect(trace.duration).toBe('320ms')
  expect(trace.bounce).toBe('.4')
  expect(trace.offset).toBe('24px')
  expect(trace.samples.length).toBeGreaterThan(5)
  expect(trace.samples.some(frame=>frame.y<-3)).toBe(true)
  expect(trace.nativePeak).toBeGreaterThan(.8)
  expect(Math.max(trace.nativePeak,...trace.samples.map(frame=>frame.y))).toBeLessThan(4)
  expect(trace.samples.every(frame=>Math.abs(frame.scaleX-1)<.001&&Math.abs(frame.scaleY-1)<.001)).toBe(true)
  expect(trace.samples.at(-1)?.y).toBeCloseTo(0,0)
  expect(trace.samples.every((frame,i)=>!i||frame.opacity>=trace.samples[i-1].opacity-.03)).toBe(true)
  if(mobile) {
    const final=trace.samples.at(-1)!.height
    expect(final).toBeGreaterThan(30)
    expect(trace.samples.every((frame,i)=>frame.height<=final+2&&(!i||frame.height>=trace.samples[i-1].height-2))).toBe(true)
  }
  await expect(flow).not.toHaveAttribute('data-spatial-resizing','')
  await expect.poll(()=>panel.evaluate(el=>({transform:(el as HTMLElement).style.transform,opacity:(el as HTMLElement).style.opacity,active:el.getAnimations().length}))).toEqual({transform:'',opacity:'',active:0})
  // Closing is monotone and ends inert, not a second spring.
  const closing=await pop.evaluate(async el=>{
    const root=el as HTMLElement
    root.style.setProperty('--motion-spatial-list','700ms')
    root.style.setProperty('--motion-spatial-exit','700ms')
    root.querySelector<HTMLButtonElement>('[data-filter-trigger]')!.click()
    const values:{y:number;opacity:number}[]=[]
    let inert=true
    const start=performance.now()
    while(performance.now()-start<1000) {
      await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()))
      const p=root.querySelector<HTMLElement>('.filter-panel')
      if(!p)break
      inert &&= p.inert && p.getAttribute('aria-hidden')==='true'
      const style=getComputedStyle(p)
      values.push({y:new DOMMatrix(style.transform==='none'?undefined:style.transform).m42,opacity:Number(style.opacity)})
    }
    root.style.removeProperty('--motion-spatial-list')
    root.style.removeProperty('--motion-spatial-exit')
    return {inert,values}
  })
  expect(closing.inert).toBe(true)
  const visible=closing.values.filter(frame=>frame.opacity>.01)
  expect(visible.some(frame=>frame.y<-.5)).toBe(true)
  expect(visible.every(({y},i)=>y<=.2&&y>=-8.2&&(!i||y<=visible[i-1].y+.3)),JSON.stringify(closing.values)).toBe(true)
  expect(closing.values.every((frame,i)=>!i||frame.opacity<=closing.values[i-1].opacity+.03),JSON.stringify(closing.values)).toBe(true)
  await expect(panel).toHaveCount(0)
  // Interrupt a fresh opening, reopen, then toggle reduced motion live.
  await trigger.evaluate(async el=>{
    const button=el as HTMLButtonElement
    button.click();await new Promise<void>(r=>requestAnimationFrame(()=>r()))
    button.click();await new Promise<void>(r=>requestAnimationFrame(()=>r()))
    button.click()
  })
  await expect(trigger).toHaveAttribute('aria-expanded','true')
  await expect(flow.locator('.filter-panel:not([inert])')).toHaveCount(1)
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(flow.locator('.filter-panel:not([inert])')).toHaveCSS('transform','none')
  await expect(flow).not.toHaveAttribute('data-spatial-resizing','')
  await trigger.press('Escape')
  await expect(panel).toHaveCount(0)
  await expect(trigger).toBeFocused()
  await trigger.click()
  await expect(panel).toHaveCSS('transform','none')
  await expect(panel).toHaveCSS('opacity','1')
  const outside=sample.getByRole('searchbox',{name:'Поиск по статьям'})
  if(mobile) await outside.focus()
  else await outside.click()
  await expect(panel).toHaveCount(0)
  await expect(trigger).toHaveAttribute('aria-expanded','false')
  await page.emulateMedia({reducedMotion:'no-preference'})
  await trigger.click()
  await expect(panel).toHaveCount(1)
  // Compact/desktop changes remount the shell, so no old panel may survive.
  await page.setViewportSize(mobile?{width:1280,height:900}:{width:390,height:844})
  await expect(sample.locator('.filter-panel')).toHaveCount(0)
  await expect(sample.locator('[data-spatial-resizing]')).toHaveCount(0)
})

test('search and mobile navigation leave inaccessible surfaces, restoring focus on Escape', async ({page})=>{
  await page.route('https://mbradio.ru/api/**',route=>route.fulfill({json:route.request().url().includes('/authors')?[]:{count:0,results:[],next:null},headers:{'Access-Control-Allow-Origin':'*'}}))
  await page.goto('/articles')
  const header=page.locator('.header')
  const search=header.getByRole('button',{name:'Открыть поиск'})
  await header.evaluate(el=>(el as HTMLElement).style.setProperty('--motion-spatial-exit','600ms'))
  await search.evaluate((button:HTMLButtonElement)=>button.click())
  const outgoing=header.locator('.header-content')
  await expect(outgoing).toHaveAttribute('inert','')
  await expect(outgoing).toHaveAttribute('aria-hidden','true')
  await expect(header.getByRole('button',{name:'Открыть поиск'})).toHaveCount(0)
  const input=header.getByRole('searchbox',{name:'Поиск по статьям'})
  await expect(input).toBeFocused()
  await input.press('Escape')
  const form=header.locator('.header-search')
  await expect(form).toHaveAttribute('inert','')
  await expect(form).toHaveAttribute('aria-hidden','true')
  await expect(search).toBeFocused()
  await expect(form).toHaveCount(0)
  const toggle=page.getByRole('button',{name:'Открыть меню'})
  if(await toggle.isVisible()) {
    await page.locator('.site-shell').evaluate(el=>(el as HTMLElement).style.setProperty('--motion-spatial-exit','600ms'))
    await toggle.click()
    const menu=page.locator('.mobile-menu')
    await expect(menu).toBeVisible()
    await menu.getByRole('link',{name:'Статьи'}).focus()
    await page.keyboard.press('Escape')
    await expect(menu).toHaveAttribute('inert','')
    await expect(menu).toHaveAttribute('aria-hidden','true')
    await expect(toggle).toBeFocused()
    await toggle.click()
    await expect(menu).not.toHaveAttribute('inert','')
    await expect(menu).not.toHaveAttribute('aria-hidden','true')
    await expect(menu.getByRole('link',{name:'Статьи'})).toBeVisible()
  }
})

test('episode sorting uses bounded FLIP movement and retains the actual episode nodes', async ({page})=>{
  const series={id:1,title:'Проверочная серия',description:'Проверка',episodes_count:3,
    series:[1,2,3].map(id=>({id,title:`Эпизод ${id}`,releaseDate:`2026-12-0${id}`,source:`https://fixture.invalid/${id}.wav`}))}
  await page.route('https://mbradio.ru/api/**',route=>route.fulfill({json:new URL(route.request().url()).pathname==='/api/podcasts/1'?series:{count:0,results:[],next:null},headers:{'Access-Control-Allow-Origin':'*'}}))
  await page.route('https://fixture.invalid/**',route=>route.abort())
  await page.goto('/podcasts/1')
  const list=page.locator('.episode-list')
  await expect(list.locator('.episode-card')).toHaveCount(3)
  await list.scrollIntoViewIfNeeded()
  await expect.poll(()=>list.evaluate(el=>el.getAnimations().length)).toBe(0)
  const sort=page.getByRole('group',{name:'Сортировка выпусков'})
  const result=await sort.evaluate(async el=>{
    const list=document.querySelector<HTMLElement>('.episode-list')!
    list.style.setProperty('--motion-spatial-panel','800ms')
    const first=list.firstElementChild as HTMLElement
    const last=list.lastElementChild as HTMLElement
    const a=first.getBoundingClientRect().top,b=last.getBoundingClientRect().top
    const fromIds=[...list.children]
    ;(el.querySelectorAll('button')[1] as HTMLButtonElement).click()
    const values:number[]=[]
    const start=performance.now()
    while(performance.now()-start<1300) {
      await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()))
      values.push(first.getBoundingClientRect().top)
    }
    list.style.removeProperty('--motion-spatial-panel')
    return {a,b,values,retained:fromIds.every(node=>list.contains(node)),reordered:list.lastElementChild===first}
  })
  expect(result.retained&&result.reordered).toBe(true)
  expect(result.values.length).toBeGreaterThan(5)
  expect(result.values.every(value=>value>=result.a-2&&value<=result.b+2)).toBe(true)
  expect(result.values.at(-1)).toBeCloseTo(result.b,0)
  await expect(sort.getByRole('button',{name:'Сначала старые'})).toHaveAttribute('aria-pressed','true')
  await page.emulateMedia({reducedMotion:'reduce'})
  await sort.getByRole('button',{name:'Сначала новые'}).click()
  await expect(list.locator('.episode-card').first()).toContainText('Эпизод 3')
})

test('paper categories keep the archive shell mounted and swap the real content, not the route surface', async ({page})=>{
  await page.route('https://mbradio.ru/api/**',route=>{
    const url=new URL(route.request().url())
    const isMagazine=url.pathname.startsWith('/api/papers/newton')
    const isPaper=url.pathname.startsWith('/api/papers/')
    const papers=Array.from({length:isMagazine?6:1},(_,i)=>({id:i+1,title:`${isMagazine?'Журнал':'Газета'} ${i+1}`,date:'2026-12-01',type:isMagazine?'newton':'newspaper'}))
    return route.fulfill({json:isPaper?{count:papers.length,results:papers,next:null}:{count:0,results:[],next:null},headers:{'Access-Control-Allow-Origin':'*'}})
  })
  await page.goto('/paper-materials/newspaper')
  const shell=page.locator('.print-catalog')
  await expect(shell.getByRole('heading',{name:'Газета',exact:true})).toBeVisible()
  await expect(shell.locator('#newspapers-list .editorial-card')).toHaveCount(1)
  await shell.evaluate(el=>{
    el.setAttribute('data-test-kept','')
    ;(el.querySelector('.motion-swap') as HTMLElement).style.setProperty('--motion-spatial-panel','800ms')
  })
  const tabs=shell.getByRole('navigation',{name:'Тип издания'})
  await tabs.getByRole('link',{name:'NewTone'}).click()
  await expect(page).toHaveURL(/\/paper-materials\/newtone$/)
  await expect(shell).toHaveAttribute('data-test-kept','')
  await expect(shell.getByRole('heading',{name:'Журнал NewTone'})).toBeVisible()
  await expect(shell.getByRole('heading',{name:'Газета',exact:true})).toHaveCount(0)
  await expect(shell.locator('#magazine-list .editorial-card')).toHaveCount(6)
  await expect(shell.locator('.motion-swap')).not.toHaveAttribute('data-spatial-resizing','')
  await expect(tabs.getByRole('link',{name:'NewTone'})).toHaveAttribute('aria-current','page')
  await tabs.getByRole('link',{name:'Газета'}).click()
  await expect(page).toHaveURL(/\/paper-materials\/newspaper$/)
  await expect(shell).toHaveAttribute('data-test-kept','')
  await expect(shell.getByRole('heading',{name:'Газета',exact:true})).toBeVisible()
})

test('TOC navigation releases the native modal synchronously, including without overlay support', async ({page})=>{
  await page.setViewportSize({width:390,height:844})
  const article={id:1,title:'Проверка оглавления',generation:2,tag:[],authors:[],body:{blocks:[
    {type:'header',data:{text:'Начало',level:2}},
    {type:'paragraph',data:{text:'Первый параграф. '.repeat(80)}},
    {type:'header',data:{text:'Продолжение',level:2}},
    {type:'paragraph',data:{text:'Второй параграф. '.repeat(40)}}
  ]}}
  await page.route('https://mbradio.ru/api/**',route=>route.fulfill({
    json:new URL(route.request().url()).pathname.endsWith('/recommended/')?[]:article,
    headers:{'Access-Control-Allow-Origin':'*'}
  }))
  await page.goto('/publication/1')
  const trigger=page.getByRole('button',{name:'Оглавление',exact:true})
  await trigger.click()
  const dialog=page.getByRole('dialog',{name:'Оглавление'})
  await expect(dialog).toBeVisible()
  const nativeClosed=await dialog.getByRole('link',{name:'Продолжение'}).evaluate(el=>{
    const modal=el.closest('dialog')!
    ;(el as HTMLAnchorElement).click()
    return !modal.open
  })
  expect(nativeClosed).toBe(true)
  await expect(page.getByRole('heading',{name:'Продолжение'})).toBeFocused()
  await expect(trigger).toHaveAttribute('aria-expanded','false')
  await trigger.click()
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
})

test('mobile menu reveals text-only links in sequence without delaying access or replaying on close', async ({page}) => {
  await page.setViewportSize({width:390,height:844})
  await page.route('https://mbradio.ru/api/**',route=>route.fulfill({
    json:route.request().url().includes('/authors')?[]:{count:0,results:[],next:null},
    headers:{'Access-Control-Allow-Origin':'*'}
  }))
  await page.goto('/articles')
  const trigger=page.locator('.mobile-menu-button')
  const menu=page.locator('.mobile-menu')
  const entry=await trigger.evaluate(async button=>{
    // Observe the actual CSS animations in the insertion turn before slow
    // software rendering can skip frames; then sample the common clock at 145ms.
    ;(button as HTMLButtonElement).click()
    await Promise.resolve()
    const nav=document.querySelector<HTMLElement>('.mobile-menu')!
    const links=[...nav.querySelectorAll<HTMLAnchorElement>('a')]
    const animations=links.map(link=>{
      void getComputedStyle(link).opacity
      return link.getAnimations().find(animation=>(animation as CSSAnimation).animationName==='mobile-menu-item-reveal')!
    })
    const timings=animations.map(animation=>animation.effect!.getTiming())
    animations.forEach(animation=>{animation.pause();animation.currentTime=145})
    const sampled=links.map(link=>Number(getComputedStyle(link).opacity))
    links.at(-1)!.focus({preventScroll:true})
    const last=links.at(-1)!
    const focused={focus:document.activeElement===last, visible:last.matches(':focus-visible'),opacity:Number(getComputedStyle(last).opacity)}
    ;(button as HTMLButtonElement).focus({preventScroll:true})
    animations.forEach(animation=>animation.play())
    return {
      names:links.map(link=>link.textContent?.trim()),
      iconCount:nav.querySelectorAll('.app-icon, .material-symbols-rounded, svg').length,
      delays:timings.map(timing=>timing.delay),
      durations:timings.map(timing=>timing.duration),
      sampled, focused,
      isInert:nav.inert,
    }
  })
  expect(entry.names).toEqual(['Статьи','Подкасты','На бумаге','Большие истории','О нас'])
  expect(entry.iconCount).toBe(0)
  expect(entry.delays.map(value=>Math.round(value))).toEqual([80,125,170,215,260])
  expect(Number(entry.delays.at(-1)) + Number(entry.durations.at(-1))).toBe(440)
  expect(entry.durations).toEqual([180,180,180,180,180])
  expect(entry.sampled[0]).toBeGreaterThan(entry.sampled[1]!)
  expect(entry.sampled[1]).toBeGreaterThan(0)
  expect(entry.sampled.slice(2)).toEqual([0,0,0])
  expect(entry.isInert).toBe(false)
  expect(entry.focused.focus).toBe(true)
  if(entry.focused.visible) expect(entry.focused.opacity).toBe(1)
  await expect(trigger.locator('.material-symbols-rounded')).not.toHaveCount(0)
  await expect(menu.getByRole('link',{name:'Статьи'})).toHaveAttribute('aria-current','page')
  await expect(menu).not.toHaveAttribute('data-menu-revealing','')
  const closing=await trigger.evaluate(async button=>{
    ;(button as HTMLButtonElement).click()
    await Promise.resolve()
    const nav=document.querySelector<HTMLElement>('.mobile-menu')!
    return {inert:nav.inert, reveals:nav.getAnimations({subtree:true}).filter(animation=>(animation as CSSAnimation).animationName==='mobile-menu-item-reveal').length}
  })
  expect(closing).toEqual({inert:true,reveals:0})

  // Rapid reopen must not revive the inert outgoing navigation; Escape
  // immediately restores focus and an accessible path through the control.
  await trigger.click()
  await expect(menu).not.toHaveAttribute('inert','')
  await menu.getByRole('link',{name:'О нас'}).focus()
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
  await expect(menu).toHaveCount(0)

  const interrupted=await trigger.evaluate(async button=>{
    ;(button as HTMLButtonElement).click()
    await Promise.resolve()
    const nav=document.querySelector<HTMLElement>('.mobile-menu')!
    const link=nav.querySelectorAll('a')[4]!
    void getComputedStyle(link).opacity
    const reveal=link.getAnimations().find(animation=>(animation as CSSAnimation).animationName==='mobile-menu-item-reveal')!
    reveal.pause()
    reveal.currentTime=45
    const before=getComputedStyle(link).opacity
    ;(button as HTMLButtonElement).click()
    await Promise.resolve()
    const during=getComputedStyle(link).opacity
    const retained=link.getAnimations().includes(reveal)
    reveal.play()
    ;(button as HTMLButtonElement).click()
    await Promise.resolve()
    const newMenu=document.querySelector<HTMLElement>('.mobile-menu')!
    return {before,during,retained,accessible:!newMenu.inert,menus:document.querySelectorAll('.mobile-menu').length}
  })
  expect(interrupted).toEqual({before:'0',during:'0',retained:true,accessible:true,menus:1})
  await trigger.click()
  await expect(menu).toHaveCount(0)

  await page.emulateMedia({reducedMotion:'reduce'})
  await trigger.click()
  const reduced=await menu.evaluate(nav=>({
    reveals:nav.getAnimations({subtree:true}).filter(animation=>(animation as CSSAnimation).animationName==='mobile-menu-item-reveal').length,
    visible:[...nav.querySelectorAll('a')].every(link=>getComputedStyle(link).opacity==='1'),
  }))
  expect(reduced).toEqual({reveals:0,visible:true})
  await menu.getByRole('link',{name:'Подкасты'}).click()
  await expect(page).toHaveURL(/\/podcasts$/)
  await expect(menu).toHaveCount(0)
})

test('mobile menu has a bounded local upward overshoot and lets the last link finish', async ({page}) => {
  await page.setViewportSize({width:390,height:844})
  await page.route('https://mbradio.ru/api/**',route=>route.fulfill({
    json:route.request().url().includes('/authors')?[]:{count:0,results:[],next:null},
    headers:{'Access-Control-Allow-Origin':'*'},
  }))
  await page.goto('/articles')
  const trigger=page.locator('.mobile-menu-button')
  const menu=page.locator('.mobile-menu')
  const trace=await trigger.evaluate(async button=>{
    ;(button as HTMLButtonElement).click()
    await Promise.resolve()
    const nav=document.querySelector<HTMLElement>('.mobile-menu')!
    const last=nav.querySelectorAll('a')[4]!
    void getComputedStyle(last).opacity
    const reveal=last.getAnimations().find(a=>(a as CSSAnimation).animationName==='mobile-menu-item-reveal')!
    reveal.pause()
    const raf=()=>new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()))
    const start=performance.now()
    const seek=()=>nav.getAnimations().filter(a=>a.effect instanceof KeyframeEffect&&a.effect.getKeyframes().some(k=>k.transform||k.opacity))
    while(seek().length<2 && performance.now()-start<2000) await raf()
    const transitions=seek()
    const timing=transitions.map(a=>[(a.effect as KeyframeEffect).getKeyframes().some(k=>k.transform)?'transform':'opacity',Number(a.effect!.getTiming().duration)])
    const movement=transitions.find(a=>(a.effect as KeyframeEffect).getKeyframes().some(k=>k.transform))!
    const duration=Number(movement.effect!.getTiming().duration)
    const sample=()=>{
      const css=getComputedStyle(nav)
      return {y:new DOMMatrix(css.transform==='none'?undefined:css.transform).m42,opacity:Number(css.opacity)}
    }
    transitions.forEach(a=>a.pause())
    await Promise.all([...transitions,reveal].map(a=>a.ready))
    const frames=[]
    for (const ms of [0,80,160,200,233,250,300,400,500,duration*.9,duration*.95,duration]) {
      transitions.forEach(a=>a.currentTime=ms)
      frames.push(sample())
    }
    reveal.currentTime=400
    transitions.forEach(a=>a.finish())
    const markerStart=performance.now()
    while(nav.style.transform&&performance.now()-markerStart<1000) await raf()
    const held={parentSettled:!nav.style.transform,marker:nav.hasAttribute('data-menu-revealing'),sameAnimation:last.getAnimations().includes(reveal),opacity:Number(getComputedStyle(last).opacity)}
    reveal.finish()
    return {timing,frames,held}
  })
  expect(trace.timing).toContainEqual(['opacity',400])
  expect(Number(trace.timing.find(([key])=>key==='transform')?.[1])).toBeGreaterThan(320)
  expect(Number(trace.timing.find(([key])=>key==='transform')?.[1])).toBeLessThan(1000)
  expect(trace.frames[0]!.y).toBeCloseTo(24,0)
  const peak=Math.min(...trace.frames.map(f=>f.y))
  expect(peak).toBeGreaterThanOrEqual(-4.1)
  expect(peak).toBeLessThan(-2)
  expect(trace.frames.at(-1)!.y).toBeCloseTo(0,0)
  expect(Math.abs(trace.frames.at(-2)!.y)).toBeLessThan(.15)
  expect(trace.frames.every((f,i)=>f.opacity>=0&&f.opacity<=1&&(!i||f.opacity>=trace.frames[i-1]!.opacity-0.01))).toBe(true)
  expect(trace.held).toMatchObject({parentSettled:true,marker:true,sameAnimation:true})
  expect(trace.held.opacity).toBeGreaterThan(0)
  expect(trace.held.opacity).toBeLessThan(1)
  await expect(menu).not.toHaveAttribute('data-menu-revealing','')
  await expect(menu).toHaveCSS('transform','none')
  await expect(menu).toHaveCSS('opacity','1')
  await trigger.click()
  await expect(menu).toHaveCount(0)
})

test('scrolling brings the header back on a bounded native spring and safely interrupts it', async ({page}) => {
  const articles=Array.from({length:80},(_,i)=>({id:i+1,title:`Статья ${i+1}`,published_date:'2026-12-01',topic:'science'}))
  await page.route('https://mbradio.ru/api/**', route=>{
    const url=new URL(route.request().url()),offset=Number(url.searchParams.get('offset')??0),limit=Number(url.searchParams.get('limit')??10)
    const result=url.pathname==='/api/catalog/'?{count:articles.length,results:articles.slice(offset,offset+limit)}:{count:0,results:[],next:null}
    return route.fulfill({json:result,headers:{'Access-Control-Allow-Origin':'*'}})
  })
  await page.goto('/topics/science')
  await expect(page.locator('#topic-list .editorial-card')).not.toHaveCount(0)
  const header=page.locator('.header')
  const scroll=(delta:number)=>page.evaluate(delta=>window.scrollBy({top:delta,behavior:'instant'}),delta)
  await scroll(450)
  await expect(header).toHaveClass(/header--scroll-hidden/)
  await expect.poll(()=>header.evaluate(el=>el.getAnimations().filter(a=>a.playState==='running').length)).toBe(0)
  const trace=await header.evaluate(async el=>{
    const matrix=()=>new DOMMatrixReadOnly(getComputedStyle(el).transform)
    const y=()=>matrix().m42
    const frame=()=>new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()))
    const find=()=>el.getAnimations().find(a=>(a as CSSTransition).transitionProperty==='transform')
    async function start(delta:number,previous?:Animation) {
      const before=y()
      window.scrollBy({top:delta,behavior:'instant'})
      let next:Animation|undefined
      for(let i=0;i<60;i++) {
        await frame()
        void getComputedStyle(el).transform
        const candidate=find()
        if(candidate && candidate!==previous) {next=candidate;break}
      }
      if(!next)throw new Error('Header transform transition did not start')
      next.pause();await next.ready
      next.currentTime=0
      return {before,first:y(),animation:next}
    }
    function sample(a:Animation) {
      const duration=Number(a.effect!.getTiming().duration)
      const values:number[]=[]
      for(let i=0;i<=60;i++) {a.currentTime=duration*i/60;values.push(y())}
      return {duration,values}
    }
    const reveal=await start(-100)
    const entry=sample(reveal.animation)
    const crest=entry.values.indexOf(Math.max(...entry.values))
    reveal.animation.currentTime=entry.duration*crest/60
    const hide=await start(100,reveal.animation)
    const leaving=sample(hide.animation)
    hide.animation.currentTime=leaving.duration*.45
    const showAgain=await start(-100,hide.animation)
    const repeated=sample(showAgain.animation)
    showAgain.animation.finish();await frame()
    return {entry,leaving,repeated,hideJump:Math.abs(hide.before-hide.first),
      showJump:Math.abs(showAgain.before-showAgain.first),settled:y()}
  })
  for(const entry of [trace.entry,trace.repeated]) {
    expect(entry.values[0]).toBeLessThan(-5)
    expect(Math.max(...entry.values)).toBeGreaterThan(.6)
    expect(Math.max(...entry.values)).toBeLessThanOrEqual(4.1)
    expect(entry.values.at(-1)).toBeCloseTo(0,1)
    expect(Math.abs(entry.values.at(-4)!)).toBeLessThan(.5)
  }
  expect(trace.leaving.values.every((value,i)=>!i||value<=trace.leaving.values[i-1]+.2)).toBe(true)
  expect(trace.hideJump).toBeLessThanOrEqual(2)
  expect(trace.showJump).toBeLessThanOrEqual(2)
  expect(trace.settled).toBeCloseTo(0,1)
  await page.emulateMedia({reducedMotion:'reduce'})
  await scroll(100)
  await expect(header).toHaveClass(/header--scroll-hidden/)
  await expect.poll(()=>header.evaluate(el=>new DOMMatrixReadOnly(getComputedStyle(el).transform).m42)).toBeLessThan(-50)
  await scroll(-100)
  await expect(header).not.toHaveClass(/header--scroll-hidden/)
  await expect.poll(()=>header.evaluate(el=>new DOMMatrixReadOnly(getComputedStyle(el).transform).m42)).toBe(0)
  expect(await header.evaluate(el=>el.getAnimations().filter(a=>(a as CSSTransition).transitionProperty==='transform').length)).toBe(0)
})

test('article contents expands with a real bounded spring, lighter inactive bars and mobile breathing room',async({page})=>{
  const blocks=['Первый раздел','Второй раздел с пояснением','Третий раздел'].flatMap(text=>[
    {type:'header',data:{text,level:2}},
    ...Array.from({length:6},()=>({type:'paragraph',data:{text:'Пример редакционного текста. '.repeat(20)}}))
  ])
  const article={id:1,title:'Проверка раскрытия TOC',published_date:'2026-12-01',generation:2,authors:[],tag:[],body:{blocks}}
  await page.route('https://mbradio.ru/api/**',route=>{
    const path=new URL(route.request().url()).pathname
    return route.fulfill({json:path==='/api/catalog/articles/1'?article:path.endsWith('/recommended/')?[]:{count:0,results:[],next:null},headers:{'Access-Control-Allow-Origin':'*'}})
  })
  await page.goto('/publication/1')
  await expect(page.getByRole('heading',{name:'Первый раздел'})).toBeVisible()
  const toc=page.locator('.toc')
  const desktop=await toc.isVisible()
  const host=desktop?toc:page.locator('.toc-trigger')
  await expect(host.locator('i')).toHaveCount(3)
  const colors=await host.evaluate(el=>{
    const probe=document.createElement('span')
    el.append(probe)
    probe.style.backgroundColor='color-mix(in srgb, var(--color-muted) 50%, var(--color-surface))'
    const expected=getComputedStyle(probe).backgroundColor
    const inactive=getComputedStyle(el.querySelectorAll('i')[2]).backgroundColor
    probe.style.backgroundColor='var(--surface-accent)'
    const active=getComputedStyle(el.querySelectorAll('i')[0]).backgroundColor
    const accent=getComputedStyle(probe).backgroundColor
    probe.remove()
    return {expected,inactive,active,accent,gap:getComputedStyle(el).rowGap}
  })
  expect(colors.inactive).toBe(colors.expected)
  expect(colors.active).toBe(colors.accent)
  if(!desktop) {
    expect(colors.gap).toBe('4px')
    await host.click()
    const dialog=page.getByRole('dialog',{name:'Оглавление'})
    await expect(dialog).toBeVisible()
    const sample=await dialog.evaluate(async el=>{
      const frame=()=>new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()))
      const y=()=>new DOMMatrixReadOnly(getComputedStyle(el).transform).m42
      let animation:Animation|undefined
      for(let i=0;i<30;i++) {
        animation=el.getAnimations().find(a=>a.effect instanceof KeyframeEffect&&a.effect.getKeyframes().some(k=>k.transform))
        if(animation)break
        await frame()
      }
      if(!animation)throw new Error('No native TOC sheet spring')
      animation.pause();await animation.ready
      const duration=Number(animation.effect!.getTiming().duration),values:number[]=[]
      for(let i=0;i<=60;i++){animation.currentTime=duration*i/60;values.push(y())}
      animation.finish();await frame()
      return values
    })
    expect(sample[0]).toBeGreaterThan(0)
    expect(-Math.min(...sample)).toBeGreaterThan(.1)
    expect(-Math.min(...sample)).toBeLessThanOrEqual(4.1)
    expect(sample.at(-1)).toBeCloseTo(0,1)
    await dialog.getByRole('button',{name:'Закрыть оглавление'}).click()
    await expect(dialog).not.toBeVisible()
    await expect(host).toBeFocused()
    return
  }
  const trace=await toc.evaluate(async el=>{
    const width=()=>el.getBoundingClientRect().width
    const frame=()=>new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()))
    const find=()=>el.getAnimations().find(a=>(a as CSSTransition).transitionProperty==='width')
    async function start(type:string,previous?:Animation) {
      const before=width()
      el.dispatchEvent(new MouseEvent(type))
      let a:Animation|undefined
      for(let i=0;i<40;i++) {
        await Promise.resolve();void getComputedStyle(el).width
        const candidate=find()
        if(candidate&&candidate!==previous){a=candidate;break}
        await frame()
      }
      if(!a)throw new Error('No native TOC width transition')
      a.pause();await a.ready;a.currentTime=0
      return {a,before,first:width()}
    }
    function sample(a:Animation) {
      const duration=Number(a.effect!.getTiming().duration)
      const widths:number[]=[],heights:number[]=[]
      for(let i=0;i<=60;i++) {
        a.currentTime=duration*i/60
        widths.push(width());heights.push(el.getBoundingClientRect().height)
      }
      return {duration,widths,heights}
    }
    const enter=await start('mouseenter')
    const entry=sample(enter.a)
    const peak=entry.widths.indexOf(Math.max(...entry.widths))
    enter.a.currentTime=entry.duration*peak/60
    const leave=await start('mouseleave',enter.a)
    const exit=sample(leave.a)
    leave.a.finish();await frame()
    return {entry,exit,jump:Math.abs(leave.before-leave.first),settled:width()}
  })
  const widthCrest=Math.max(...trace.entry.widths)-trace.entry.widths.at(-1)!
  const heightCrest=Math.max(...trace.entry.heights)-trace.entry.heights.at(-1)!
  expect(widthCrest).toBeGreaterThan(.4)
  expect(Math.max(widthCrest,heightCrest)).toBeLessThanOrEqual(4.1)
  expect(trace.entry.widths.at(-1)!).toBeGreaterThan(trace.entry.widths[0]+40)
  expect(trace.exit.widths.every((w,i)=>!i||w<=trace.exit.widths[i-1]+.2)).toBe(true)
  expect(trace.jump).toBeLessThanOrEqual(1.5)
  expect(trace.settled).toBeCloseTo(44,0)
  await page.emulateMedia({reducedMotion:'reduce'})
  await toc.dispatchEvent('mouseenter')
  await expect(toc).toHaveClass(/expanded/)
  await expect(toc).toHaveCSS('transition-duration','0s')
})
