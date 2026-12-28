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

test('segment ink stays stationary and uses exact semantic colors through a reversal', async ({page}) => {
  await page.goto('/showcase.html')
  for (const name of ['Пример режимов чтения', 'Пример сегментов']) {
    const group = page.getByRole('group', {name})
    await group.scrollIntoViewIfNeeded()
    const result = await group.evaluate(async host => {
      await document.fonts.ready
      const shape = host.querySelector<HTMLElement>('.segmented-control__indicator')!
      const labels = [...host.querySelectorAll<HTMLElement>('.segmented-control__ink-label')]
      const buttons = [...host.querySelectorAll<HTMLButtonElement>('button')]
      const normal = getComputedStyle(buttons[1].querySelector('.motion-control__content')!).color
      const selected = getComputedStyle(shape).color
      const frames: { normal: string[]; selected: string[]; blend: string[]; stationary: boolean; x: number }[] = []
      const start = performance.now()
      buttons.at(-1)!.click()
      let reversed = false
      while (performance.now() - start < 800) {
        await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
        const contents = buttons.map(button => button.querySelector('.app-icon') ?? button.querySelector('.motion-control__content')!)
        frames.push({
          normal: contents.map(node => getComputedStyle(node).color),
          selected: labels.map(label => getComputedStyle(label.querySelector('.app-icon') ?? label).color),
          blend: contents.map(node => getComputedStyle(node).mixBlendMode),
          stationary: labels.every((label, index) => {
            const a = label.getBoundingClientRect(), b = buttons[index].getBoundingClientRect()
            return Math.abs(a.x - b.x) < 1 && Math.abs(a.y - b.y) < 1 &&
              Math.abs(a.width - b.width) < 1 && Math.abs(a.height - b.height) < 1
          }),
          x: shape.getBoundingClientRect().x,
        })
        if (!reversed && performance.now() - start > 100) {
          buttons[0].click()
          reversed = true
        }
      }
      return { normal, selected, frames, clipped: getComputedStyle(shape).overflow === 'hidden',
        decorative: shape.getAttribute('aria-hidden'), count: labels.length, buttons: buttons.length }
    })
    expect(result.normal).not.toBe(result.selected)
    expect(result.clipped).toBe(true)
    expect(result.decorative).toBe('true')
    expect(result.count).toBe(result.buttons)
    expect(result.frames.length).toBeGreaterThan(5)
    expect(result.frames.every(frame => frame.stationary && frame.normal.every(color => color === result.normal) &&
      frame.selected.every(color => color === result.selected) && frame.blend.every(mode => mode === 'normal'))).toBe(true)
    expect(Math.max(...result.frames.map(frame => frame.x)) - Math.min(...result.frames.map(frame => frame.x))).toBeGreaterThan(3)
    await expect(group.getByRole('button', {pressed: true})).toHaveCount(1)
  }
})

test('the rounded indicator paints selected ink over normal ink independently of model', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'})
  await page.goto('/showcase.html')
  const group = page.getByRole('group', {name:'Пример режимов чтения'})
  await group.scrollIntoViewIfNeeded()
  await group.locator('.segmented-control__indicator').waitFor()
  const measured = await group.evaluate(async host => {
    await document.fonts.ready
    const buttons = [...host.querySelectorAll<HTMLButtonElement>('button')]
    const shape = host.querySelector<HTMLElement>('.segmented-control__indicator')!
    const ink = host.querySelector<HTMLElement>('.segmented-control__ink')!
    // Hold the visual indicator at the middle of its path. The model still
    // selects the first button. This makes the pixel assertion deterministic.
    const middle = buttons[1]
    shape.style.transform = `translate(${middle.offsetLeft}px, ${middle.offsetTop}px)`
    ink.style.transform = `translate(${-middle.offsetLeft}px, ${-middle.offsetTop}px)`
    const hostRect = host.getBoundingClientRect()
    const rgb = (color: string) => color.match(/\d+/g)!.slice(0,3).map(Number)
    return {
      expected: [rgb(getComputedStyle(buttons[0].querySelector('.app-icon')!).color),
        rgb(getComputedStyle(shape).color)],
      rects: buttons.map(button => {
        const r = button.querySelector('.app-icon')!.getBoundingClientRect()
        return { x: Math.round(r.x - hostRect.x), y: Math.round(r.y - hostRect.y),
          width: Math.round(r.width), height: Math.round(r.height) }
      }),
    }
  })
  const png = await group.screenshot({ scale: 'css' })
  const pixels = await page.evaluate(async ({png, measured}) => {
    const img = new Image()
    img.src = 'data:image/png;base64,' + png
    await img.decode()
    const canvas = document.createElement('canvas')
    canvas.width = img.width; canvas.height = img.height
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(img, 0, 0)
    return measured.rects.map((rect, index) => {
      const data = ctx.getImageData(rect.x, rect.y, rect.width, rect.height).data
      const color = measured.expected[index === 1 ? 1 : 0]
      let count = 0
      for (let i=0; i<data.length; i+=4) if (color.every((value, j) => Math.abs(value - data[i+j]) <= 12)) count++
      return count
    })
  }, {png: png.toString('base64'), measured})
  // Non-antialiased glyph pixels must be present in both palette roles.
  expect(pixels.every(count => count > 10)).toBe(true)
  await expect(group.getByRole('button', {pressed: true})).toHaveCount(1)
  await expect(group.getByRole('button', {name:'Одна страница'})).toHaveAttribute('aria-pressed','true')
})
