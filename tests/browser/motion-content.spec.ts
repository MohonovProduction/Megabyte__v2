import { expect, test } from '@playwright/test'

test('actual text playback resizes from its current layout with a stronger growth overshoot', async ({page}) => {
  await page.goto('/showcase.html')
  const sample = page.getByRole('region',{name:'PodcastPlayButton · управление выпуском'})
  const control = sample.locator('li.state-matrix__example').first().locator('button').nth(1)
  await expect(control).toHaveAttribute('aria-label',/^Слушать:/)
  await control.scrollIntoViewIfNeeded()
  const shrink = await control.evaluate(async el => {
    const button = el as HTMLButtonElement
    const before = button.getBoundingClientRect().width
    const values:number[]=[]
    button.click()
    const t=performance.now()
    while(performance.now()-t<900) {
      await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()))
      values.push(button.getBoundingClientRect().width)
    }
    return {before, peak:Math.max(...values), final:button.getBoundingClientRect().width, low:Math.min(...values)}
  })
  await expect(control).toHaveAttribute('aria-label',/^Пауза:/)
  expect(shrink.final).toBeLessThan(shrink.before)
  expect(shrink.peak).toBeGreaterThan(shrink.before+.25)
  await expect(control).not.toHaveAttribute('data-content-resizing','')
  const growth = await control.evaluate(async el => {
    const button=el as HTMLButtonElement
    const from = button.getBoundingClientRect().width
    const values:number[]=[]
    button.click()
    const t=performance.now()
    while(performance.now()-t<900) {
      await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()))
      values.push(button.getBoundingClientRect().width)
    }
    return {from,final:button.getBoundingClientRect().width, max:Math.max(...values)}
  })
  await expect(control).toHaveAttribute('aria-label',/^Слушать:/)
  expect(growth.final).toBeGreaterThan(growth.from)
  expect(growth.max).toBeGreaterThan(growth.final+.65)
  expect(growth.final).toBeCloseTo(shrink.before,1)
  await expect(control).not.toHaveAttribute('data-content-resizing','')
  await expect(control.locator('.control-content__value')).toHaveCount(1)
  await expect(control.locator('.control-content')).toHaveAttribute('aria-hidden','true')
})

test('interrupted content changes keep one native action and clear constraints on reduced motion', async ({page}) => {
  await page.goto('/showcase.html')
  const sample = page.getByRole('region',{name:'PodcastPlayButton · управление выпуском'})
  const row=sample.locator('li.state-matrix__example').first()
  const text = row.locator('button').nth(1)
  const icon = row.locator('button').first()
  await expect(text).toHaveAttribute('aria-label',/^Слушать:/)
  const iconWidth=(await icon.boundingBox())!.width
  await text.evaluate(async el=>{
    const button=el as HTMLButtonElement
    button.click()
    await new Promise(resolve=>setTimeout(resolve,45))
    button.click()
    await new Promise(resolve=>setTimeout(resolve,45))
    button.click()
  })
  await expect(text).toHaveAttribute('aria-label',/^Пауза:/)
  await expect(icon).toHaveAttribute('aria-label',/^Пауза:/)
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect.poll(()=>text.evaluate(el=>(el as HTMLElement).style.inlineSize)).toBe('')
  await text.click()
  await expect(text).toHaveAttribute('aria-label',/^Слушать:/)
  await expect(icon).toHaveAttribute('aria-label',/^Воспроизвести:/)
  await expect(icon.locator('.control-content__value')).toHaveCount(1)
  expect((await icon.boundingBox())!.width).toBeCloseTo(iconWidth,1)
  await expect(text).not.toHaveAttribute('data-content-resizing','')
})

test('release row title and playback button keep the same immediate action', async ({page}) => {
  await page.goto('/showcase.html')
  const rows=page.locator('#podcast-rail-demo .podcast-chart__row--release')
  await expect(rows).toHaveCount(3)
  const row=rows.nth(1)
  const button=row.locator('button.podcast-play-button')
  await expect(button).toHaveAttribute('aria-label',/^Воспроизвести:/)
  await row.locator('.podcast-chart__title').click()
  await expect(button).toHaveAttribute('aria-label',/^Пауза:/)
  await row.locator('.podcast-chart__title').click()
  await expect(button).toHaveAttribute('aria-label',/^Воспроизвести:/)
  await button.click()
  await expect(button).toHaveAttribute('aria-label',/^Пауза:/)
})
