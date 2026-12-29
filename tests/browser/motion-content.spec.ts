import { expect, test } from '@playwright/test'

test('actual text playback resizes from its current layout with a stronger growth overshoot', async ({page}) => {
  // The actual production 340ms spring is driven at a deterministic 60Hz.
  // Wall-clock sampling on a loaded runner can miss its brief growth peak.
  await page.clock.install()
  await page.goto('/showcase.html')
  const sample = page.getByRole('region',{name:'PodcastPlayButton · управление выпуском'})
  const control = sample.locator('li.state-matrix__example').first().locator('button').nth(1)
  await expect(control).toHaveAttribute('aria-label',/^Слушать:/)
  await control.scrollIntoViewIfNeeded()
  await page.evaluate(() => document.fonts.ready)
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 500))
  const measure = async () => {
    const before = await control.evaluate(el => {
      const button = el as HTMLButtonElement
      const state = window as Window & { playbackWidths?: number[]; playbackFrame?: number }
      const values: number[] = []
      state.playbackWidths = values
      const read = () => {
        values.push(button.getBoundingClientRect().width)
        state.playbackFrame = requestAnimationFrame(read)
      }
      const before = button.getBoundingClientRect().width
      button.click()
      state.playbackFrame = requestAnimationFrame(read)
      return before
    })
    await page.clock.runFor(1600)
    return control.evaluate((el, before) => {
      const state = window as Window & { playbackWidths?: number[]; playbackFrame?: number }
      cancelAnimationFrame(state.playbackFrame!)
      const values = state.playbackWidths!
      delete state.playbackWidths
      delete state.playbackFrame
      return {before, peak: Math.max(...values), final: el.getBoundingClientRect().width,
        samples: values.length, inline: (el as HTMLElement).style.inlineSize}
    }, before)
  }
  const shrink = await measure()
  await expect(control).toHaveAttribute('aria-label',/^Пауза:/)
  expect(shrink.samples).toBeGreaterThan(60)
  expect(shrink.final).toBeLessThan(shrink.before)
  expect(shrink.peak).toBeGreaterThan(shrink.before+.25)
  expect(shrink.inline).toBe('')
  await expect(control).not.toHaveAttribute('data-content-resizing','')
  const growth = await measure()
  await expect(control).toHaveAttribute('aria-label',/^Слушать:/)
  expect(growth.samples).toBeGreaterThan(60)
  expect(growth.final).toBeGreaterThan(growth.before)
  expect(growth.peak).toBeGreaterThan(growth.final+.65)
  expect(growth.final).toBeCloseTo(shrink.before,1)
  expect(growth.inline).toBe('')
  await expect(control).not.toHaveAttribute('data-content-resizing','')
  await expect(control.locator('.control-content__value')).toHaveCount(1)
  await expect(control.locator('.control-content')).toHaveAttribute('aria-hidden','true')
  await page.clock.resume()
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

test('zero-duration resize cannot write a stale width after cancellation before the next frame', async ({page}) => {
  await page.goto('/showcase.html')
  const control = page.getByRole('region',{name:'PodcastPlayButton · управление выпуском'})
    .locator('li.state-matrix__example').first().locator('button').nth(1)
  await expect(control).toHaveAttribute('aria-label',/^Слушать:/)
  await control.scrollIntoViewIfNeeded()
  const frames = await control.evaluate(async node => {
    const button = node as HTMLButtonElement
    // CSS can resolve reduced-motion tokens before the media-query change
    // listener runs. Model that window without relying on browser event order.
    button.style.setProperty('--motion-resize-visual-duration', '0ms')
    button.style.setProperty('--motion-resize-anticipation-duration', '0ms')
    button.click()
    await Promise.resolve()
    // Cancel in the Vue update turn, before Motion's deferred instant frame.
    window.dispatchEvent(new Event('resize'))
    const samples: string[] = []
    for (let frame = 0; frame < 5; frame++) {
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
      samples.push(button.style.inlineSize)
    }
    button.style.removeProperty('--motion-resize-visual-duration')
    button.style.removeProperty('--motion-resize-anticipation-duration')
    return samples
  })
  await expect(control).toHaveAttribute('aria-label',/^Пауза:/)
  expect(frames).toEqual(['', '', '', '', ''])
  await expect(control).not.toHaveAttribute('data-content-resizing','')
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

// Real route + audio element, with deterministic settlement delays around the
// native play promise. The local PCM fixture contains no external audio.
function silentAudio() {
  const rate = 8000, dataLength = rate * 60 * 2
  const wav = Buffer.alloc(44 + dataLength)
  wav.write('RIFF', 0); wav.writeUInt32LE(wav.length - 8, 4)
  wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16)
  wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22)
  wav.writeUInt32LE(rate, 24); wav.writeUInt32LE(rate * 2, 28)
  wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34)
  wav.write('data', 36); wav.writeUInt32LE(dataLength, 40)
  return wav
}

for (const [path, delay] of [['/podcasts', 80], ['/podcasts', 240], ['/podcasts/1', 700]] as const) {
  test(`first audio play has no transient growth or double ink: ${path}, ${delay}ms`, async ({page}) => {
    await page.addInitScript(ms => {
      const play = HTMLMediaElement.prototype.play
      HTMLMediaElement.prototype.play = function () {
        return play.call(this).then(() => new Promise<void>(resolve => setTimeout(resolve, ms)))
      }
    }, delay)
    const series = { id: 1, title: 'Проверочная серия', description: 'Проверка', episodes_count: 1,
      series: [{id: 1, title: 'Проверочный выпуск', releaseDate: '2026-12-01', source: 'https://mbradio.ru/fixture-motion.wav'}] }
    await page.route('https://mbradio.ru/api/**', route => {
      const path = new URL(route.request().url()).pathname
      return route.fulfill({ json: path === '/api/podcasts/1' ? series :
        path === '/api/podcasts/' ? {count: 1, next: null, results: [series]} : {count: 0, next: null, results: []},
        headers: {'Access-Control-Allow-Origin': '*'} })
    })
    await page.route('https://mbradio.ru/fixture-motion.wav', route => route.fulfill({
      body: silentAudio(), contentType: 'audio/wav', headers: {'Access-Control-Allow-Origin': '*'},
    }))
    await page.goto(path)
    const control = page.getByRole('button', {name: /^Слушать(?: последний выпуск)?: Проверочный выпуск$/})
    await expect(control).toBeVisible()
    await control.scrollIntoViewIfNeeded()
    const samples = control.evaluate(async (button, ms) => {
      const initial = button.getBoundingClientRect().width
      const frames: {width: number; state: string; current: string; visible: number; oldCount: number}[] = []
      const start = performance.now()
      while (performance.now() - start < ms + 1100) {
        await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
        const current = button.querySelector<HTMLElement>('.control-content > .control-content__value')!
        const old = button.querySelector<HTMLElement>('.control-content__snapshot')!
        frames.push({
          width: button.getBoundingClientRect().width,
          state: button.getAttribute('aria-label')!,
          current: current.textContent!.trim(),
          visible: Number(Number(getComputedStyle(current).opacity) > .005) +
            Number(old.childElementCount > 0 && Number(getComputedStyle(old).opacity) > .005),
          oldCount: old.childElementCount,
        })
      }
      return {initial, frames}
    }, delay)
    await control.click()
    const playing = page.getByRole('button', {name: 'Пауза: Проверочный выпуск'}).filter({
      has: page.locator('.control-content__value', {hasText: 'Пауза'}),
    }).first()
    await expect(playing).toBeVisible()
    const {initial, frames} = await samples
    expect(frames.some(frame => frame.state.startsWith('Отменить загрузку:') && frame.current.includes('Отмена'))).toBe(true)
    expect(frames.some(frame => frame.state.startsWith('Пауза:'))).toBe(true)
    expect(Math.max(...frames.map(frame => frame.width))).toBeLessThanOrEqual(initial + 4)
    expect(Math.max(...frames.map(frame => frame.visible))).toBeLessThanOrEqual(1)
    expect(Math.max(...frames.map(frame => frame.oldCount))).toBeLessThanOrEqual(1)
    expect(frames.at(-1)!.current).toContain('Пауза')
    expect(frames.at(-1)!.visible).toBe(1)
    expect(frames.at(-1)!.oldCount).toBe(0)
    await playing.click()
    await expect(control).toBeVisible()
    // Observe the immediate loading update and cancel within that same DOM
    // turn, even when a short native play promise resolves under CI load.
    const cancelled = await control.evaluate(button => new Promise<boolean>(resolve => {
      const observer = new MutationObserver(() => {
        if (button.getAttribute('aria-label')?.startsWith('Отменить загрузку:')) {
          observer.disconnect()
          clearTimeout(timeout)
          ;(button as HTMLButtonElement).click()
          resolve(true)
        }
      })
      const timeout = setTimeout(() => { observer.disconnect(); resolve(false) }, 1000)
      observer.observe(button, { attributes: true, attributeFilter: ['aria-label'] })
      ;(button as HTMLButtonElement).click()
    }))
    expect(cancelled).toBe(true)
    await expect(control).toBeVisible()
    await page.waitForTimeout(delay + 200)
    await expect(control).toBeVisible()
  })
}

test('actual audio failure and retry preserve the action and clear transition layers', async ({page}) => {
  const title = 'Проверочный выпуск'
  const source = 'https://mbradio.ru/fixture-motion-error.wav'
  const series = { id: 1, title: 'Проверочная серия', description: 'Проверка', episodes_count: 1,
    series: [{id: 1, title, releaseDate: '2026-12-01', source}] }
  await page.route('https://mbradio.ru/api/**', route => route.fulfill({
    json: new URL(route.request().url()).pathname === '/api/podcasts/1' ? series : {count: 0, next: null, results: []},
    headers: {'Access-Control-Allow-Origin': '*'}
  }))
  let fail = true
  await page.route(source, route => fail ? route.abort() : route.fulfill({
    body: silentAudio(), contentType: 'audio/wav', headers: {'Access-Control-Allow-Origin': '*'}
  }))
  await page.goto('/podcasts/1')
  await page.getByRole('button', {name: `Слушать последний выпуск: ${title}`}).click()
  const retry = page.getByRole('button', {name: `Попробовать ещё раз: ${title}`})
  await expect(retry).toBeVisible()
  await expect(retry.locator('.control-content > .control-content__value')).toContainText('Попробовать ещё раз')
  await expect.poll(() => retry.locator('.control-content__snapshot').evaluate(node => node.childElementCount)).toBe(0)
  fail = false
  await retry.click()
  const pause = page.getByRole('button', {name: `Пауза: ${title}`}).filter({
    has: page.locator('.control-content__value', {hasText:'Пауза'})
  }).first()
  await expect(pause).toBeVisible()
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(pause.locator('.control-content > .control-content__value')).toHaveCSS('opacity','1')
  await expect(pause.locator('.control-content__snapshot')).toBeEmpty()
  await expect(pause).not.toHaveAttribute('data-content-resizing','')
})
