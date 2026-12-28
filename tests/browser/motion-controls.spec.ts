import { expect, test } from '@playwright/test'

test('shared production controls use B on the visual layer while the hit target stays fixed', async ({page}, testInfo) => {
  await page.goto('/showcase.html')
  const demo = page.locator('#base-button-demo')
  const button = demo.getByRole('button',{name:'Основная кнопка'})
  const readScale = () => button.evaluate(el => new DOMMatrix(getComputedStyle(el,'::before').transform).a)
  await expect(button).toBeVisible()
  const box = (await button.boundingBox())!
  if (testInfo.project.name === 'desktop') {
    await button.hover()
    await expect.poll(readScale).toBeCloseTo(1.025,2)
    await page.mouse.down()
    await expect.poll(readScale).toBeCloseTo(.97,2)
    expect((await button.boundingBox())!.width).toBeCloseTo(box.width,1)
    expect((await button.boundingBox())!.height).toBeCloseTo(box.height,1)
    await page.mouse.up()
    await expect.poll(readScale).toBeCloseTo(1.025,2)
    await page.mouse.move(0,0)
    await expect.poll(readScale).toBeCloseTo(1,2)
  } else {
    await button.tap()
    await expect.poll(readScale).toBeCloseTo(1,2)
  }
  await expect(demo.getByText('Нажатий: 1')).toBeVisible()
  await button.focus()
  await page.keyboard.press('Space')
  await expect(demo.getByText('Нажатий: 2')).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(demo.getByText('Нажатий: 3')).toBeVisible()
  await expect(demo.getByRole('button',{name:'Недоступная кнопка'})).toBeDisabled()
  await expect(demo.getByRole('button',{name:'Занятая кнопка'})).toHaveAttribute('aria-disabled','true')
  await page.emulateMedia({reducedMotion:'reduce'})
  await button.hover()
  await expect.poll(readScale).toBe(1)
})

test('production segment groups move a single indicator and never scale the native controls', async ({page}) => {
  await page.goto('/showcase.html')
  const group = page.getByRole('group',{name:'Пример режимов чтения'})
  const other = page.getByRole('group',{name:'Пример недоступного режима'})
  const first = group.getByRole('button',{name:'Одна страница'})
  const last = group.getByRole('button',{name:'Перелистывание'})
  const indicator = group.locator('.segmented-control__indicator')
  await expect(indicator).toBeVisible()
  const firstBox = (await first.boundingBox())!
  const target = (await last.boundingBox())!.x
  const frames = await group.evaluate(async el => {
    const shape=el.querySelector<HTMLElement>('.segmented-control__indicator')!
    const last=el.querySelectorAll('button')[2]
    const before=shape.getBoundingClientRect().x
    const to=last.getBoundingClientRect().x
    last.click()
    const positions:number[]=[]
    const start=performance.now()
    while(performance.now()-start<800) {
      await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()))
      positions.push(shape.getBoundingClientRect().x)
    }
    return {before,to,max:Math.max(...positions),end:positions.at(-1)!}
  })
  expect(frames.before).toBeCloseTo(firstBox.x,1)
  expect(frames.max).toBeGreaterThan(frames.to+.15)
  expect(Math.abs(frames.end-target)).toBeLessThan(1)
  await expect(last).toHaveAttribute('aria-pressed','true')
  await expect(other.getByRole('button',{name:'Одна страница'})).toHaveAttribute('aria-pressed','true')
  expect(await last.evaluate(el => new DOMMatrix(getComputedStyle(el,'::before').transform).a)).toBe(1)
  await expect(group.locator('.segmented-control__indicator')).toHaveCount(1)
  await page.emulateMedia({reducedMotion:'reduce'})
  await first.click()
  await expect(first).toHaveAttribute('aria-pressed','true')
  await expect.poll(async () => Math.abs((await indicator.boundingBox())!.x - (await first.boundingBox())!.x)).toBeLessThan(1)
})
