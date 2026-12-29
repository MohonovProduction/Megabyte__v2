import { expect, test } from '@playwright/test'

test('motion profiles are independently selectable and buttons keep native semantics', async ({page}, testInfo) => {
  await page.goto('/showcase.html#motion')
  const lab = page.locator('#motion')
  const controls = lab.locator('[aria-labelledby="motion-control-title"]')
  const primary = controls.getByRole('button', {name:'Открыть выпуск'})
  await expect(primary).toBeVisible()
  const profile = controls.getByRole('group', {name:'Характер кнопок'})
  await profile.getByRole('button',{name:'Выразительный'}).click()
  await expect(controls).toHaveAttribute('data-motion-profile','lively')
  await expect(lab.locator('[aria-labelledby="motion-segment-title"]')).toHaveAttribute('data-motion-profile','soft')
  await expect(lab.locator('[aria-labelledby="motion-resize-title"]')).toHaveAttribute('data-motion-profile','soft')
  const before = await primary.boundingBox()
  if (testInfo.project.name === 'desktop') {
    await primary.hover()
    const surface = primary.locator('.motion-lab-control__surface')
    await expect.poll(() => surface.evaluate(el => new DOMMatrix(getComputedStyle(el).transform).a)).toBeCloseTo(1.035,2)
    await page.mouse.down()
    await expect.poll(() => surface.evaluate(el => new DOMMatrix(getComputedStyle(el).transform).a)).toBeCloseTo(.95,2)
    expect(await primary.evaluate(el => getComputedStyle(el).backgroundColor)).toBe('rgba(0, 0, 0, 0)')
    const during = await primary.boundingBox()
    expect(during?.width).toBeCloseTo(before!.width,1)
    expect(during?.height).toBeCloseTo(before!.height,1)
    await page.mouse.up()
  } else {
    await primary.tap()
    await expect.poll(() => primary.locator('.motion-lab-control__surface').evaluate(el => new DOMMatrix(getComputedStyle(el).transform).a)).toBeCloseTo(1,2)
  }
  await expect(controls.getByText('Нажатий: 1')).toBeVisible()
  await primary.focus()
  await page.keyboard.press('Space')
  await expect(controls.getByText('Нажатий: 2')).toBeVisible()
  await expect(controls.getByRole('button',{name:'Недоступна'})).toBeDisabled()
  await expect(controls.getByRole('button',{name:'Загрузка'})).toHaveAttribute('aria-disabled','true')
})

test('segmented indicator animates independently and updates selection immediately', async ({page}) => {
  await page.goto('/showcase.html#motion')
  const sample = page.locator('[aria-labelledby="motion-segment-title"]')
  const group = sample.getByRole('group',{name:'Motion: режим PDF'})
  const single = group.getByRole('button',{name:'Одна страница'})
  const last = group.getByRole('button',{name:'Перелистывание'})
  await expect(single).toHaveAttribute('aria-pressed','true')
  await expect(group.locator('.segmented-control__indicator')).toHaveCount(1)
  const before = await single.boundingBox()
  await last.click()
  await expect(last).toHaveAttribute('aria-pressed','true')
  await expect(single).toHaveAttribute('aria-pressed','false')
  await expect.poll(() => group.evaluate(el => {
    const indicator = el.querySelector('.segmented-control__indicator')!.getBoundingClientRect()
    const target = el.querySelector('button[aria-pressed="true"]')!.getBoundingClientRect()
    return Math.abs(indicator.left-target.left)
  })).toBeLessThan(1)
  expect((await single.boundingBox())?.width).toBeCloseTo(before!.width,1)
  await last.focus()
  await page.keyboard.press('ArrowLeft')
  await expect(group.getByRole('button',{name:'Две страницы'})).toHaveAttribute('aria-pressed','true')
})

test('size preview grows with overshoot and shrinks with preparation, then releases sizing', async ({page}) => {
  // Drive the real Motion-v frame loop with a deterministic 60Hz browser clock.
  // A wall-clock rAF sample on loaded WebKit runners can skip the subpixel
  // contraction peak, even with an artificially prolonged spring.
  await page.clock.install()
  await page.goto('/showcase.html#motion')
  const shell = page.locator('[data-motion-size="height"]')
  const button = page.getByRole('button',{name:'Раскрыть контейнер'})
  await expect(shell).toBeVisible()
  await button.scrollIntoViewIfNeeded()
  await page.evaluate(() => document.fonts.ready)
  const scope = page.locator('[aria-labelledby="motion-resize-title"]')
  const profile = scope.getByRole('group',{name:'Характер размера'})
  await profile.getByRole('button',{name:'Без захлёста'}).click()
  await profile.getByRole('button',{name:'Мягкий'}).click()
  const values = await scope.evaluate(el => {
    const css = getComputedStyle(el)
    return ['--motion-resize-visual-duration','--motion-resize-grow-bounce','--motion-resize-bounce']
      .map(token=>css.getPropertyValue(token).trim())
  })
  expect(values).toEqual(['340ms','.35','.16'])
  await expect(scope.getByText(/^340 мс · Рост 0.35 · Сжатие 0.16/)).toBeVisible()
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 500))
  const sample = async () => {
    const start = await shell.evaluate(el => {
      const frames: number[] = []
      const state = window as Window & { resizeFrames?: number[]; resizeFrame?: number }
      state.resizeFrames = frames
      const read = () => {
        frames.push(el.getBoundingClientRect().height)
        state.resizeFrame = requestAnimationFrame(read)
      }
      const before = el.getBoundingClientRect().height
      ;(el.previousElementSibling as HTMLButtonElement).click()
      state.resizeFrame = requestAnimationFrame(read)
      return before
    })
    await page.clock.runFor(1600)
    return shell.evaluate((el, start) => {
      const state = window as Window & { resizeFrames?: number[]; resizeFrame?: number }
      cancelAnimationFrame(state.resizeFrame!)
      const frames = state.resizeFrames!
      delete state.resizeFrame
      delete state.resizeFrames
      return {start, peak:Math.max(...frames), low:Math.min(...frames), end:el.getBoundingClientRect().height,
        target:el.firstElementChild!.getBoundingClientRect().height, inline:(el as HTMLElement).style.height,
        samples:frames.length}
    }, start)
  }
  const growth = await sample()
  expect(growth.samples).toBeGreaterThan(60)
  expect(growth.target).toBeGreaterThan(growth.start)
  expect(growth.peak).toBeGreaterThan(growth.target + 2)
  expect(growth.end).toBeCloseTo(growth.target, 2)
  expect(growth.inline).toBe('')
  const shrink = await sample()
  expect(shrink.samples).toBeGreaterThan(60)
  expect(shrink.peak).toBeGreaterThan(shrink.start)
  expect(shrink.end).toBeLessThan(shrink.start)
  expect(shrink.low).toBeLessThan(shrink.end - .05)
  expect(shrink.end).toBeCloseTo(shrink.target, 2)
  expect(shrink.inline).toBe('')
  await page.clock.resume()
})

test('reduced motion switches immediately with no lingering size constraints', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('/showcase.html#motion')
  const lab = page.locator('#motion')
  await expect(lab.getByText(/Reduced motion: включён/)).toBeVisible()
  const shell = lab.locator('[data-motion-size="height"]')
  await lab.getByRole('button',{name:'Раскрыть контейнер'}).click()
  await expect(lab.getByRole('button',{name:'Свернуть контейнер'})).toHaveAttribute('aria-expanded','true')
  expect(await shell.evaluate(el => (el as HTMLElement).style.height)).toBe('')
  const primary = lab.getByRole('button',{name:'Открыть выпуск'})
  await primary.hover()
  expect(await primary.locator('.motion-lab-control__surface').evaluate(el => new DOMMatrix(getComputedStyle(el).transform).a)).toBe(1)
  const group = lab.getByRole('group',{name:'Motion: режим PDF'})
  await group.getByRole('button',{name:'Перелистывание'}).click()
  await expect.poll(() => group.evaluate(el => {
    const indicator = el.querySelector('.segmented-control__indicator')!.getBoundingClientRect()
    const target = el.querySelector('button[aria-pressed="true"]')!.getBoundingClientRect()
    return Math.abs(indicator.left-target.left)
  })).toBeLessThan(1)
})

test('rapid resize reversals and live reduced-motion changes settle to the latest state', async ({page}) => {
  await page.goto('/showcase.html#motion')
  const shell = page.locator('[data-motion-size="height"]')
  await expect(shell).toBeVisible()
  await shell.evaluate(async el => {
    const trigger = el.previousElementSibling as HTMLButtonElement
    trigger.click()
    await new Promise(resolve => setTimeout(resolve, 70))
    trigger.click()
    await new Promise(resolve => setTimeout(resolve, 40))
    trigger.click()
  })
  await expect(page.getByRole('button',{name:'Свернуть контейнер'})).toHaveAttribute('aria-expanded','true')
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(page.locator('#motion').getByText(/Reduced motion: включён/)).toBeVisible()
  await expect.poll(() => shell.evaluate(el => (el as HTMLElement).style.height)).toBe('')
  await page.getByRole('button',{name:'Свернуть контейнер'}).click()
  await expect(page.getByRole('button',{name:'Раскрыть контейнер'})).toHaveAttribute('aria-expanded','false')
  expect(await shell.evaluate(el => (el as HTMLElement).style.height)).toBe('')
})

test('the text playback preview changes its accessible name and natural width', async ({page}) => {
  await page.goto('/showcase.html#motion')
  const shell = page.locator('[data-motion-size="width"]')
  const play = shell.getByRole('button',{name:'Слушать'})
  await expect(play).toBeVisible()
  const before = (await shell.boundingBox())!.width
  await play.click()
  await expect(shell.getByRole('button',{name:'Пауза'})).toBeVisible()
  await expect.poll(() => shell.evaluate(el => (el as HTMLElement).style.width)).toBe('')
  const after = (await shell.boundingBox())!.width
  expect(after).toBeLessThan(before)
  await shell.getByRole('button',{name:'Пауза'}).click()
  await expect(shell.getByRole('button',{name:'Слушать'})).toBeVisible()
  await expect.poll(() => shell.evaluate(el => (el as HTMLElement).style.width)).toBe('')
  expect((await shell.boundingBox())!.width).toBeCloseTo(before,1)
})

test('motion showcase exercises loading cancellation without external audio', async ({page}) => {
  await page.goto('/showcase.html#motion')
  const section = page.getByRole('region', {name: /Реальный компонент: запуск/})
  const slow = section.getByRole('button', {name:'Слушать: Медленная загрузка'})
  await expect(slow).toBeVisible()
  await slow.click()
  const cancel = section.getByRole('button', {name:'Отменить загрузку: Медленная загрузка'})
  await expect(cancel).toBeVisible()
  await cancel.click()
  await expect(slow).toBeVisible()
  await slow.click()
  await expect(section.getByRole('button', {name:'Пауза: Медленная загрузка'})).toBeVisible()
})
