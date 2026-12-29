import {expect, test} from '@playwright/test'

test('hero chips use the same tokenized spacing and tap geometry as the article feed', async ({page}) => {
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    if (url.hostname === '127.0.0.1') return route.continue()
    if (url.hostname !== 'mbradio.ru' || !url.pathname.startsWith('/api/')) return route.abort()
    const results = url.pathname === '/api/catalog/' ? [
      {id: 1, title:'Материал', description:'Текст', topic:'science', published_date:'2026-12-01'},
    ] : []
    return route.fulfill({json:{count:results.length,results,next:null},headers:{'Access-Control-Allow-Origin':'*'}})
  })
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('/')
  const hero = page.getByRole('group',{name:'Выбор материалов'})
  const feed = page.getByRole('group',{name:'Фильтр по темам'})
  await expect(hero).toBeVisible()
  await expect(feed).toBeVisible()
  for(const width of [320,390,768,959,960,1024,1200,1440]) {
    await page.setViewportSize({width,height:900})
    const getMetrics = (el: Element) => {
      const styles = getComputedStyle(el)
      return {gap:styles.gap, buttons:[...el.querySelectorAll('button')].map(button=>{
        const css = getComputedStyle(button)
        return {inlineStart:css.paddingInlineStart,inlineEnd:css.paddingInlineEnd,blockStart:css.paddingBlockStart,
          blockEnd:css.paddingBlockEnd,minHeight:css.minHeight,height:button.getBoundingClientRect().height,
          overflow:button.getBoundingClientRect().right>el.getBoundingClientRect().right+1}
      })}
    }
    const [h, f] = await Promise.all([hero.evaluate(getMetrics),feed.evaluate(getMetrics)])
    expect(h.gap,`${width}px chip group gap`).toBe(f.gap)
    expect(h.gap).toBe('8px')
    for (const chip of [...h.buttons,...f.buttons]) {
      expect(chip.inlineStart,`${width}px chip padding`).toBe('16px')
      expect(chip.inlineEnd).toBe('16px')
      expect(chip.blockStart).toBe('8px')
      expect(chip.blockEnd).toBe('8px')
      expect(chip.minHeight).toBe('44px')
      expect(chip.height).toBeGreaterThanOrEqual(44)
      expect(chip.overflow).toBe(false)
    }
    await expect.poll(() => page.evaluate(()=>document.documentElement.scrollWidth <= document.documentElement.clientWidth+1), {message:`${width}px settled horizontal overflow`}).toBe(true)
  }
  await hero.getByRole('button',{name:'Большие истории'}).click()
  await expect(hero.getByRole('button',{name:'Большие истории'})).toHaveAttribute('aria-pressed','true')
  await expect(hero.getByRole('button',{name:'Статьи'})).toHaveAttribute('aria-pressed','false')
  await hero.getByRole('button',{name:'Статьи'}).click()
  await expect(hero.getByRole('button',{name:'Статьи'})).toHaveAttribute('aria-pressed','true')
})
