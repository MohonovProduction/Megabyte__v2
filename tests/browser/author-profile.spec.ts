import {expect, test} from '@playwright/test'

test('author profile uses responsive centered composition, hierarchy and matching avatar skeleton', async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  let release!:()=>void
  const pending=new Promise<void>(resolve=>{release=resolve})
  await page.route('https://mbradio.ru/api/**',async route=>{
    const path=new URL(route.request().url()).pathname
    let json:unknown={count:0,results:[],next:null}
    if(path==='/api/authors/1') {
      await pending
      json={id:1,name:'Дынина Екатерина',role:'Редактор',description:'Биография редактора.',socials:[{link:'https://example.com/1',label:'Профиль 1'},{link:'https://example.com/2',label:'Профиль 2'}]}
    } else if(path==='/api/authors/2') json={id:2,name:'Очень длинное имя автора с длинной фамилией',socials:[]}
    return route.fulfill({json,headers:{'Access-Control-Allow-Origin':'*'}})
  })
  await page.goto('/authors/1')
  const profile=page.locator('.author-heading')
  const avatar=profile.locator('.author-heading__avatar')
  await expect(profile).toHaveAttribute('aria-hidden','true')
  await expect(avatar).toBeVisible()
  const loadingSize=await avatar.boundingBox()
  release()
  const title=page.getByRole('heading',{name:'Екатерина Дынина',level:1})
  const publications=page.getByRole('heading',{name:'Публикации',level:2})
  await expect(title).toBeVisible()
  await expect(publications).toBeVisible()
  const readySize=await avatar.boundingBox()
  expect(readySize?.width).toBe(loadingSize?.width)
  expect(readySize?.height).toBe(loadingSize?.height)
  expect(Math.abs(readySize!.x-loadingSize!.x)).toBeLessThan(1)
  expect(Math.abs(readySize!.y-loadingSize!.y)).toBeLessThan(1)
  await expect(profile.getByText('Биография редактора.')).toBeVisible()
  await expect(profile.getByRole('link',{name:'Профиль 1'})).toHaveAttribute('href','https://example.com/1')
  await profile.getByRole('link',{name:'Профиль 2'}).focus()
  await expect(profile.getByRole('link',{name:'Профиль 2'})).toBeFocused()
  for(const width of [390,768,1440]) {
    await page.setViewportSize({width,height:900})
    const g=await profile.evaluate(el=>{
      const r=el.getBoundingClientRect(),a=el.querySelector('.author-heading__avatar')!.getBoundingClientRect()
      const copy=el.querySelector('.author-heading__copy')!,c=copy.getBoundingClientRect()
      return {parent:r.toJSON(),avatar:a.toJSON(),copy:c.toJSON(),name:parseFloat(getComputedStyle(el.querySelector('h1')!).fontSize),section:parseFloat(getComputedStyle(document.querySelector('#author-publications-title')!).fontSize),align:getComputedStyle(copy).textAlign}
    })
    expect(g.name).toBeGreaterThan(g.section)
    if(width<768) {
      expect(g.avatar.bottom).toBeLessThan(g.copy.top)
      expect(g.align).toBe('center')
      expect(Math.abs(g.avatar.x+g.avatar.width/2-(g.parent.x+g.parent.width/2))).toBeLessThan(1)
    } else {
      expect(g.avatar.right).toBeLessThan(g.copy.left)
      expect(g.align).toBe('left')
      expect(Math.abs((g.avatar.left+g.copy.right)/2-(g.parent.left+g.parent.right)/2)).toBeLessThan(1)
    }
  }
  await page.setViewportSize({width:375,height:844})
  await page.goto('/authors/2')
  await expect(page.getByRole('heading',{name:'Очень длинное имя автора с длинной фамилией',level:1})).toBeVisible()
  await expect(profile.locator('.avatar-image .app-icon')).toBeVisible()
  await expect(profile.locator('.author-heading__role,.author-heading__bio,.author-heading__socials')).toHaveCount(0)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1)).toBe(true)
})
