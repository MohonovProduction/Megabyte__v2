import {expect, test} from '@playwright/test'

test('one 404 for unknown paths, absent/invalid resources and production legacy issue URLs',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.route('https://mbradio.ru/api/**',route=>route.fulfill({status:404,json:{detail:'Not found'},headers:{'Access-Control-Allow-Origin':'*'}}))
  for(const path of ['/wrong-address','/publication/999','/authors/999','/podcasts/999','/paper-materials/newspaper/999','/paper-materials/newtone/999','/newspapers/999','/authors/no']) {
    await page.goto(path)
    await expect(page.getByRole('heading',{name:'404',level:1})).toBeVisible()
    await expect(page.getByText('такого байта не существует',{exact:true})).toBeVisible()
    await expect(page.locator('header.header')).toBeVisible()
    await expect(page.locator('footer')).toBeVisible()
    await expect(page.locator('main a, main button')).toHaveCount(0)
    await expect(page).toHaveTitle('404 — Страница не найдена — Мегабайт')
  }
  await page.reload()
  await expect(page.getByRole('heading',{name:'404',level:1})).toBeVisible()
  await page.locator('.footer').getByRole('link',{name:'О нас',exact:true}).click()
  await expect(page).toHaveTitle('О нас — Мегабайт')
  await expect(page.getByRole('heading',{name:'О нас',level:1})).toBeVisible()
})

test('ASCII characters cycle without resizing or changing mask; live reduced motion and offscreen pause',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('/not-a-page')
  const art=page.locator('.not-found-page__art')
  await expect(art).toHaveAttribute('aria-hidden','true')
  const first=(await art.textContent())!
  const mask=(value:string)=>value.replace(/[^\s]/g,'x')
  const dimensions=await art.boundingBox()
  await page.emulateMedia({reducedMotion:'no-preference'})
  await expect.poll(()=>art.textContent()).not.toBe(first)
  const second=(await art.textContent())!
  expect(mask(second)).toBe(mask(first))
  expect(second.split('\n').map(row=>row.length)).toEqual(Array(14).fill(40))
  expect(await art.boundingBox()).toEqual(dimensions)
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect.poll(()=>art.textContent()).toBe(first)
  await page.waitForTimeout(700)
  expect(await art.textContent()).toBe(first)
  await page.emulateMedia({reducedMotion:'no-preference'})
  await expect.poll(()=>art.textContent()).not.toBe(first)
  await page.locator('.footer').scrollIntoViewIfNeeded()
  await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight))
  // On tall screens the decorative region can remain partly in view. Move to
  // a narrow short viewport before asserting the offscreen pause.
  await page.setViewportSize({width:390,height:400})
  await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight))
  await expect.poll(()=>art.evaluate(el=>el.closest('.not-found-page')!.getBoundingClientRect().bottom<=0)).toBe(true)
  await page.waitForTimeout(400)
  const offscreen=await art.textContent()
  await page.waitForTimeout(700)
  expect(await art.textContent()).toBe(offscreen)
  await page.evaluate(()=>window.scrollTo(0,0))
  await expect.poll(()=>art.textContent()).not.toBe(offscreen)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1)).toBe(true)
})

test('a network/server error remains retryable, and empty list is not a 404',async({page})=>{
  let attempt=0
  await page.route('https://mbradio.ru/api/**',route=>{
    const pathname=new URL(route.request().url()).pathname
    if(pathname==='/api/authors/1'&&++attempt===1)return route.fulfill({status:500,json:{detail:'Failed'},headers:{'Access-Control-Allow-Origin':'*'}})
    if(pathname==='/api/authors/1'&&attempt===2)return route.abort('failed')
    if(pathname==='/api/authors/1')return route.fulfill({json:{id:1,name:'Редактор Анна',socials:[]},headers:{'Access-Control-Allow-Origin':'*'}})
    return route.fulfill({json:{count:0,results:[],next:null},headers:{'Access-Control-Allow-Origin':'*'}})
  })
  await page.goto('/authors/1')
  await expect(page.getByRole('button',{name:'Повторить'})).toBeVisible()
  await expect(page.locator('.not-found-page')).toHaveCount(0)
  await page.getByRole('button',{name:'Повторить'}).click()
  await expect.poll(()=>attempt).toBe(2)
  await expect(page.getByRole('button',{name:'Повторить'})).toBeVisible()
  await expect(page.locator('.not-found-page')).toHaveCount(0)
  await page.getByRole('button',{name:'Повторить'}).click()
  await expect(page.getByRole('heading',{name:'Анна Редактор',level:1})).toBeVisible()
  await expect(page.getByRole('heading',{name:'Публикации',level:2})).toBeVisible()
  await expect(page.locator('.not-found-page')).toHaveCount(0)
})
