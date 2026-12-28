import {expect, test} from '@playwright/test'

test('turning leaf shadow eases in and out on both covers and internal sheets', async ({page}) => {
  await page.setViewportSize({width: 1440, height: 900})
  await page.goto('/showcase.html')
  const demo = page.locator('#pdf-reader-demo')
  await demo.getByRole('button', {name: 'Открыть выпуск (6 страниц)'}).click()
  await demo.getByRole('button', {name: 'Перелистывание'}).click()
  const book = page.getByRole('region', {name: 'Перелистывание выпуска'})
  // Slow only the test's motion clock so intermediate frames can be sampled.
  await page.addStyleTag({content: '.pdf-book { --motion-flip: 2s; }'})

  for (const [front, back, label] of [
    [1, 2, '2–3'], [3, 4, '4–5'], [5, 6, '6'],
    [6, 5, '4–5'], [4, 3, '2–3'], [2, 1, '1'],
  ] as const) {
    await expect(book.locator(`[data-pdf-page="${front}"]`)).toHaveAttribute('aria-busy', 'false', {timeout: 15_000})
    await expect(book.locator(`[data-pdf-page="${back}"]`)).toHaveAttribute('aria-busy', 'false', {timeout: 15_000})
    const direction = front < back ? 'Следующая страница' : 'Предыдущая страница'
    await page.getByRole('group', {name: 'Навигация по страницам'}).getByRole('button', {name: direction}).evaluate((button: HTMLButtonElement) => button.click())
    await expect(book.locator('.pdf-book__sheet--turn')).toHaveCount(1)
    const result = await book.evaluate(el => {
      const faces = [
        el.querySelector<HTMLElement>('.pdf-book__sheet--turn')!,
        el.querySelector<HTMLElement>('.pdf-book__sheet--reverse')!,
      ]
      const animations = el.getAnimations({subtree: true})
      animations.forEach(animation => animation.pause())
      const shadow = (face: HTMLElement) => getComputedStyle(face, '::after')
      const frames = [0, .1, .25, .4, .5, .6, .75, .9, .99].map(progress => {
        for (const animation of animations) animation.currentTime = Number(animation.effect!.getComputedTiming().duration) * progress
        return faces.map(face => Number.parseFloat(shadow(face).opacity))
      })
      const styles = faces.map(face => ({
        shadow: shadow(face).boxShadow,
        fixedShadow: getComputedStyle(face).boxShadow,
        durationMatches: shadow(face).animationDuration === getComputedStyle(face).animationDuration,
        easingMatches: shadow(face).animationTimingFunction === getComputedStyle(face).animationTimingFunction,
        pointerEvents: shadow(face).pointerEvents,
      }))
      animations.forEach(animation => animation.play())
      return {frames, styles}
    })
    for (const style of result.styles) {
      expect(style.fixedShadow).toBe('none')
      expect(style.shadow).not.toBe('none')
      expect(style.durationMatches).toBe(true)
      expect(style.easingMatches).toBe(true)
      expect(style.pointerEvents).toBe('none')
    }
    const [start, nearStart, growing, full, middle, fading, decreasing, nearEnd, end] = result.frames
    for (let side = 0; side < 2; side++) {
      expect(start[side]).toBe(0)
      expect(nearStart[side]).toBeGreaterThan(0)
      expect(growing[side]).toBeGreaterThan(nearStart[side])
      expect(full[side]).toBeCloseTo(1)
      expect(middle[side]).toBeCloseTo(1)
      expect(fading[side]).toBeCloseTo(1)
      expect(decreasing[side]).toBeLessThan(fading[side])
      expect(nearEnd[side]).toBeLessThan(decreasing[side])
      expect(end[side]).toBeLessThan(.02)
    }
    await expect(book).not.toHaveAttribute('data-turning')
    await expect(page.locator('.pdf-reader__counter')).toContainText(`${label} из 6`)
    await expect(book.locator('.pdf-book__sheet--turn, .pdf-book__sheet--reverse')).toHaveCount(0)
  }
  await expect(page.locator('.pdf-reader__toolbar')).toHaveCSS('box-shadow', 'none')
  await page.emulateMedia({reducedMotion: 'reduce'})
  await page.getByRole('group', {name: 'Навигация по страницам'}).getByRole('button', {name: 'Следующая страница'}).evaluate((button: HTMLButtonElement) => button.click())
  await expect(page.locator('.pdf-reader__counter')).toContainText('2–3 из 6')
  await expect(book).not.toHaveAttribute('data-turning')
  await expect(book.locator('.pdf-book__sheet--turn, .pdf-book__sheet--reverse')).toHaveCount(0)
})

test('compact page turn uses the same shadow envelope with only one face', async ({page}) => {
  await page.setViewportSize({width: 390, height: 844})
  await page.goto('/showcase.html')
  const demo = page.locator('#pdf-reader-demo')
  await demo.getByRole('button', {name: 'Открыть выпуск (6 страниц)'}).click()
  await demo.getByRole('button', {name: 'Перелистывание'}).click()
  const book = page.getByRole('region', {name: 'Перелистывание выпуска'})
  await page.addStyleTag({content: '.pdf-book { --motion-flip: 2s; }'})

  for (const [front, back] of [[1, 2], [2, 1]]) {
    await expect(book.locator(`[data-pdf-page="${front}"]`)).toHaveAttribute('aria-busy', 'false', {timeout: 15_000})
    await expect(book.locator(`[data-pdf-page="${back}"]`)).toHaveAttribute('aria-busy', 'false', {timeout: 15_000})
    await page.getByRole('group', {name: 'Навигация по страницам'}).getByRole('button', {name: front < back ? 'Следующая страница' : 'Предыдущая страница'}).evaluate((button: HTMLButtonElement) => button.click())
    await expect(book.locator('.pdf-book__stage')).toHaveAttribute('data-turn-kind', 'single')
    await expect(book.locator('.pdf-book__sheet--reverse')).toHaveCount(0)
    const frames = await book.evaluate(el => {
      const face = el.querySelector<HTMLElement>('.pdf-book__sheet--turn')!
      const animations = el.getAnimations({subtree: true})
      animations.forEach(animation => animation.pause())
      const opacity = [0, .25, .5, .75, .99].map(progress => {
        for (const animation of animations) animation.currentTime = Number(animation.effect!.getComputedTiming().duration) * progress
        return Number.parseFloat(getComputedStyle(face, '::after').opacity)
      })
      animations.forEach(animation => animation.play())
      return opacity
    })
    expect(frames[0]).toBe(0)
    expect(frames[1]).toBeGreaterThan(0)
    expect(frames[2]).toBeCloseTo(1)
    expect(frames[3]).toBeCloseTo(frames[1])
    expect(frames[4]).toBeLessThan(.02)
    await expect(book).not.toHaveAttribute('data-turning')
    await expect(page.locator('.pdf-reader__counter')).toContainText(`Страница ${back} из 6`)
  }
})
