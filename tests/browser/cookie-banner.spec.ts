import {expect, test} from '@playwright/test'

test.use({storageState:{cookies:[],origins:[]}})

test('first visit displays accessible cookie notice, linked official text and durable acknowledgement',async({page})=>{
  await page.route('https://mbradio.ru/api/**',route=>route.fulfill({json:{count:0,results:[],next:null},headers:{'Access-Control-Allow-Origin':'*'}}))
  await page.goto('/stories')
  const banner=page.getByRole('complementary',{name:'Уведомление о куки'})
  await expect(banner).toBeVisible()
  await expect(banner).toHaveCSS('opacity','1')
  const link=banner.getByRole('link',{name:'куки',exact:true})
  const ack=banner.getByRole('button',{name:'Ок',exact:true})
  await expect(link).toHaveAttribute('href','/legal#cookie-policy-title')
  await link.focus()
  await expect(link).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/legal#cookie-policy-title$/)
  await expect(page.getByRole('heading',{name:'Использование Яндекс Метрики'})).toBeVisible()
  await expect(page.getByRole('link',{name:'блокировщик'})).toHaveAttribute('href','https://yandex.ru/support/metrika/general/opt-out.html')
  await expect(banner).toBeVisible()
  for(const width of [320,375,390,768,1440]) {
    await page.setViewportSize({width,height:844})
    const b=(await banner.boundingBox())!
    expect(b.x).toBeGreaterThanOrEqual(0)
    expect(b.x+b.width).toBeLessThanOrEqual(width+1)
    // Compact at every practical viewport, not a full-width mobile strip.
    expect(b.width).toBeLessThan(width-32)
    if(width<=800) {
      const menu=(await page.getByRole('button',{name:'Открыть меню'}).boundingBox())!
      const gap=await banner.evaluate(el=>Number.parseFloat(getComputedStyle(el).getPropertyValue('--space-4')))
      expect(Math.abs(b.y+b.height-menu.y-menu.height)).toBeLessThanOrEqual(1)
      expect(Math.abs(b.height-menu.height)).toBeLessThanOrEqual(.5)
      expect(b.x+b.width).toBeLessThanOrEqual(menu.x-gap+1)
      expect(Math.abs(b.x+b.width/2-Math.min(width/2,menu.x-gap-b.width/2))).toBeLessThanOrEqual(1)
    } else expect(Math.abs(b.x+b.width/2-width/2)).toBeLessThanOrEqual(1)
  }
  await ack.focus()
  await expect(ack).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(banner).toHaveCount(0)
  expect(await page.evaluate(()=>localStorage.getItem('megabyte-cookie-notice-v1'))).toBe('acknowledged')
  await page.reload()
  await expect(page.getByRole('heading',{name:'Правовая информация',level:1})).toBeVisible()
  await expect(banner).toHaveCount(0)
})

test('blocked storage does not prevent dismissal for the current visit or reduced motion',async({page})=>{
  await page.addInitScript(()=> {
    const get=Storage.prototype.getItem, set=Storage.prototype.setItem
    Storage.prototype.getItem=function(key){if(key==='megabyte-cookie-notice-v1') throw new DOMException('Disabled','SecurityError');return get.call(this,key)}
    Storage.prototype.setItem=function(key,value){if(key==='megabyte-cookie-notice-v1') throw new DOMException('Disabled','SecurityError');return set.call(this,key,value)}
  })
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.route('https://mbradio.ru/api/**',route=>route.fulfill({json:{count:0,results:[],next:null},headers:{'Access-Control-Allow-Origin':'*'}}))
  await page.goto('/stories')
  const banner=page.locator('.cookie-banner')
  await expect(banner).toBeVisible()
  await expect(banner).toHaveCSS('transition-duration','0s')
  await banner.getByRole('button',{name:'Ок'}).click()
  await expect(banner).toHaveCount(0)
  await page.locator('.footer').getByRole('link',{name:'О нас',exact:true}).click()
  await expect(page.getByRole('heading',{name:'О нас',level:1})).toBeVisible()
  await expect(banner).toHaveCount(0)
})

test('cookie entry and departure use native, bounded overshoot and land on the shared floor',async({page})=>{
  await page.addInitScript(()=>{
    const state:{entry?:Animation}={}
    Object.assign(window,{cookieMotionProbe:state})
    const observer=new MutationObserver(()=>{
      const el=document.querySelector<HTMLElement>('.cookie-banner')
      const a=el?.getAnimations().find(a=>a.effect instanceof KeyframeEffect&&a.effect.getKeyframes().some(k=>k.transform))
      if(a){a.pause();state.entry=a;observer.disconnect()}
    })
    observer.observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['style']})
  })
  await page.route('https://mbradio.ru/api/**',route=>route.fulfill({json:{count:0,results:[],next:null},headers:{'Access-Control-Allow-Origin':'*'}}))
  await page.goto('/stories')
  const banner=page.locator('.cookie-banner')
  await expect.poll(()=>page.evaluate(()=>Boolean((window as unknown as {cookieMotionProbe:{entry?:Animation}}).cookieMotionProbe.entry))).toBe(true)
  const entry=await banner.evaluate(async el=>{
    const a=(window as unknown as {cookieMotionProbe:{entry:Animation}}).cookieMotionProbe.entry
    await a.ready
    const frames=(a.effect as KeyframeEffect).getKeyframes()
    const duration=Number(a.effect!.getTiming().duration)
    const ys=[]
    for(const frame of frames){a.currentTime=duration*frame.computedOffset;ys.push(el.getBoundingClientRect().y)}
    a.finish()
    await Promise.allSettled(el.getAnimations().map(anim=>anim.finished))
    return {ys,settled:el.getBoundingClientRect().y}
  })
  expect(entry.ys[0]!-entry.settled).toBeGreaterThan(20)
  expect(entry.settled-Math.min(...entry.ys)).toBeGreaterThan(.6)
  expect(entry.settled-Math.min(...entry.ys)).toBeLessThanOrEqual(4.1)
  const exit=await banner.getByRole('button',{name:'Ок'}).evaluate(async button=>{
    const el=button.closest<HTMLElement>('.cookie-banner')!
    const start=el.getBoundingClientRect().y
    ;(button as HTMLButtonElement).click()
    await Promise.resolve()
    const a=el.getAnimations().find(a=>a.effect instanceof KeyframeEffect&&a.effect.getKeyframes().some(k=>k.transform))!
    a.pause();await a.ready
    const duration=Number(a.effect!.getTiming().duration), ys=[]
    for(let i=0;i<20;i++){a.currentTime=duration*i/20;ys.push(el.getBoundingClientRect().y)}
    const inert=el.inert
    a.finish()
    return {start,ys,inert}
  })
  expect(exit.inert).toBe(true)
  expect(exit.start-Math.min(...exit.ys)).toBeGreaterThan(.5)
  expect(exit.start-Math.min(...exit.ys)).toBeLessThanOrEqual(4.1)
  expect(exit.ys.at(-1)!-exit.start).toBeGreaterThan(15)
  await expect(banner).toHaveCount(0)
})
