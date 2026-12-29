import {expect, test, type Locator, type Page} from '@playwright/test'

const dates = ['2024-01-03', '2024-01-02', '2024-01-01']
const papers = (type: 'newspaper' | 'newton') => dates.map((date, index) => ({
  id: (type === 'newspaper' ? 100 : 200) + index,
  title: (type === 'newspaper' ? 'Газета' : 'Журнал') + ' ' + (index + 1), type, date,
}))
const series = {
  id: 1, title: 'Проверочная серия', description: 'Проверочная серия', episodes_count: 3,
  series: dates.map((releaseDate, index) => ({
    id: index + 1, title: 'Подкаст ' + (index + 1), releaseDate,
    source: 'https://mbradio.ru/fixture-swipe-' + (index + 1) + '.wav',
  })),
}
const cors = {'Access-Control-Allow-Origin': '*'}

// Silent one-minute PCM fixture for actual, browser-initiated player state.
function silentAudio() {
  const sampleRate = 8000, dataLength = sampleRate * 60 * 2
  const wav = Buffer.alloc(44 + dataLength)
  wav.write('RIFF', 0); wav.writeUInt32LE(wav.length - 8, 4); wav.write('WAVEfmt ', 8)
  wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22)
  wav.writeUInt32LE(sampleRate, 24); wav.writeUInt32LE(sampleRate * 2, 28)
  wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36)
  wav.writeUInt32LE(dataLength, 40)
  return wav
}

async function fixture(page: Page) {
  const issues = [...papers('newspaper'), ...papers('newton')]
  await page.route('https://mbradio.ru/api/**', route => {
    const path = new URL(route.request().url()).pathname
    const list = (items: unknown[]) => ({count: items.length, results: items, next: null})
    const issue = issues.find(item => path === '/api/papers/' + item.id)
    const json = issue ?? (path === '/api/podcasts/1' ? series
      : path === '/api/podcasts/' ? list([series])
      : path.startsWith('/api/papers/newspaper/') ? list(papers('newspaper'))
      : path.startsWith('/api/papers/newton/') ? list(papers('newton'))
      : path.includes('/authors') ? [] : list([]))
    return route.fulfill({json, headers: cors})
  })
  const audioRequests: string[] = []
  await page.route('https://mbradio.ru/fixture-swipe-*.wav', route => {
    audioRequests.push(route.request().url())
    return route.fulfill({body: silentAudio(), contentType: 'audio/wav', headers: cors})
  })
  return audioRequests
}

// The same DOM event path in both engines: WebKit Playwright cannot issue
// native continuous touchscreen moves. Chromium mobile further tests native
// touch scrolling/swipes through CDP below.
async function pointerGesture(art: Locator, gesture: 'left' | 'right' | 'vertical' | 'short' | 'cancel' | 'pinch', attemptedClick = false) {
  await art.evaluate(async (node, {gesture, attemptedClick}) => {
    const target = node.querySelector('.cover-link') ?? node.querySelector('.stack')!
    const pointer = (kind: string, x: number, y: number, id = 19, isPrimary = true) => new PointerEvent(kind, {
      bubbles: true, cancelable: true, pointerType: 'touch', pointerId: id, isPrimary,
      clientX: x, clientY: y, button: 0, buttons: kind === 'pointerup' ? 0 : 1,
    })
    target.dispatchEvent(pointer('pointerdown', 150, 100))
    const dx = gesture === 'right' ? 100 : gesture === 'vertical' ? 12 : gesture === 'short' ? 20 : -100
    const dy = gesture === 'vertical' ? 110 : 5
    target.dispatchEvent(pointer('pointermove', 150 + dx, 100 + dy))
    if (gesture === 'pinch') {
      // The second finger can land anywhere, even outside the carousel.
      document.body.dispatchEvent(pointer('pointerdown', 240, 150, 20, false))
    }
    target.dispatchEvent(pointer(gesture === 'cancel' ? 'pointercancel' : 'pointerup', 150 + dx, 100 + dy))
    await Promise.resolve()
    if (attemptedClick) {
      // Some engines still dispatch a click after a captured pointerup.
      const current = target.isConnected ? target : node.querySelector('.cover-link') ?? node
      current.dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true, detail: 1}))
    }
  }, {gesture, attemptedClick})
}

async function nativeSwipe(page: Page, art: Locator, dx: number, dy: number) {
  const stack = art.locator('.stack')
  await stack.scrollIntoViewIfNeeded()
  const box = (await stack.boundingBox())!
  const start = {x: box.x + box.width / 2, y: box.y + box.height / 2}
  const session = await page.context().newCDPSession(page)
  try {
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchStart', touchPoints: [{...start, id: 1}],
    })
    for (let step = 1; step <= 5; step++) {
      await session.send('Input.dispatchTouchEvent', {type: 'touchMove',
        touchPoints: [{x: start.x + dx * step / 5, y: start.y + dy * step / 5, id: 1}]})
    }
    await session.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []})
  } finally { await session.detach() }
}

async function waitForTurn(hero: Locator) {
  await expect(hero.locator('.card.leaving')).toHaveCount(0)
}

test('paper carousels swipe both ways, wrap and preserve the selected cover link', async ({page, browserName}, info) => {
  test.setTimeout(60_000)
  await fixture(page)
  const native = browserName === 'chromium' && info.project.name === 'mobile'
  for (const [format, route, title, firstId] of [
    ['newspaper', 'newspaper', 'Газета', 100],
    ['newton', 'newtone', 'Журнал', 200],
  ] as const) {
    await page.goto('/')
    const hero = page.locator('.release-hero--' + format)
    const art = hero.locator('.release-hero__art')
    const selected = (position: number) => hero.getByRole('link', {name: 'Читать выпуск — ' + title + ' ' + position})
    await expect(selected(1)).toBeAttached()
    await art.scrollIntoViewIfNeeded()
    await expect(art).toHaveCSS('touch-action', 'pan-y pinch-zoom')
    // Vertical/short/cancelled/multi-touch gestures must not select or follow
    // a paper. A native vertical drag also actually scrolls the page.
    if (native) {
      await art.locator('.stack').scrollIntoViewIfNeeded()
      const before = await page.evaluate(() => scrollY)
      await nativeSwipe(page, art, 0, -100)
      await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(before + 12)
    } else await pointerGesture(art, 'vertical')
    await pointerGesture(art, 'short')
    await pointerGesture(art, 'cancel', true)
    await pointerGesture(art, 'pinch', true)
    await expect(selected(1)).toBeAttached()
    await expect(page).toHaveURL(/\/$/)

    if (native) await nativeSwipe(page, art, -100, 0)
    else await pointerGesture(art, 'left', true)
    await expect(selected(2)).toBeAttached()
    await expect(page).toHaveURL(/\/$/)
    await waitForTurn(hero)

    // Rapid input is guarded by the same in-progress flip as both arrows.
    const rapid = await art.evaluate(async node => {
      const touch = (dx: number) => {
        const target = node.querySelector('.cover-link')!
        for (const [kind, x] of [['pointerdown', 150], ['pointerup', 150 + dx]] as const) {
          target.dispatchEvent(new PointerEvent(kind, {bubbles:true, cancelable:true, pointerType:'touch',
            pointerId:21, isPrimary:true, clientX:x, clientY:100, buttons:kind==='pointerdown'?1:0}))
        }
      }
      touch(-100)
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
      await Promise.resolve()
      const leaving = node.querySelector('.card.leaving')!
      const anim = leaving.getAnimations().find(animation => (animation as CSSAnimation).animationName?.startsWith('flip'))!
      anim.pause(); anim.currentTime = 100
      const first = node.querySelector('.cover-link')?.getAttribute('aria-label')
      touch(-100)
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
      await Promise.resolve()
      const second = node.querySelector('.cover-link')?.getAttribute('aria-label')
      anim.play()
      return {first, second}
    })
    expect(rapid).toEqual({first: 'Читать выпуск — ' + title + ' 3', second: 'Читать выпуск — ' + title + ' 3'})
    await waitForTurn(hero)

    // Existing arrow and keyboard actions still select through turn().
    await hero.getByRole('button', {name:'Следующий выпуск'}).click()
    await expect(selected(1)).toBeAttached()
    await waitForTurn(hero)
    await hero.getByRole('button', {name:'Следующий выпуск'}).focus()
    await page.keyboard.press('ArrowRight')
    await expect(selected(2)).toBeAttached()
    await waitForTurn(hero)

    // Reduced motion still selects, wraps and allows a subsequent genuine tap.
    await page.emulateMedia({reducedMotion:'reduce'})
    if (native) await nativeSwipe(page, art, 100, 0)
    else await pointerGesture(art, 'right', true)
    await expect(selected(1)).toBeAttached()
    await pointerGesture(art, 'right', true)
    await expect(selected(3)).toBeAttached()
    await expect(hero.locator('.card.leaving')).toHaveCount(0)
    await expect(page).toHaveURL(/\/$/)
    // Use the independent mouse interaction here; a native touch tap is
    // tested separately from the mixed synthetic-pointer stress sequence.
    await selected(3).click()
    await expect(page).toHaveURL(new RegExp('/paper-materials/' + route + '/' + (firstId + 2) + '$'))
    await page.emulateMedia({reducedMotion:'no-preference'})
  }
})

test('a release swipe leaves the real cover tap navigable in both motion modes', async ({page, browserName}, info) => {
  await fixture(page)
  const native = browserName === 'chromium' && info.project.name === 'mobile'
  for (const [format, route, title, firstId] of [
    ['newspaper', 'newspaper', 'Газета', 100],
    ['newton', 'newtone', 'Журнал', 200],
  ] as const) {
    await page.emulateMedia({reducedMotion: format === 'newton' ? 'reduce' : 'no-preference'})
    await page.goto('/')
    const hero = page.locator('.release-hero--' + format)
    const art = hero.locator('.release-hero__art')
    await expect(hero.getByRole('link', {name:'Читать выпуск — ' + title + ' 1'})).toBeAttached()
    await art.scrollIntoViewIfNeeded()
    if (native) await nativeSwipe(page, art, -100, 0)
    else await pointerGesture(art, 'left', true)
    const selected = hero.getByRole('link', {name:'Читать выпуск — ' + title + ' 2'})
    await expect(selected).toBeAttached()
    await waitForTurn(hero)
    // CDP synthesizes the next gesture immediately when the reduced-motion
    // flip has no transition. Give Chromium's native gesture recognizer its
    // own settling interval before testing the separate trusted tap.
    if (native && format === 'newton') await page.waitForTimeout(600)
    if (info.project.name === 'mobile') await selected.tap()
    else await selected.click()
    await expect(page).toHaveURL(new RegExp('/paper-materials/' + route + '/' + (firstId + 1) + '$'))
  }
})

test('podcast swipe changes the selected release, not playback or the current queue', async ({page, browserName}, info) => {
  test.setTimeout(60_000)
  const audioRequests = await fixture(page)
  await page.goto('/podcasts')
  const hero = page.locator('.release-hero--podcast')
  const art = hero.locator('.release-hero__art')
  const listen = (position: number) => hero.getByRole('button', {name: 'Слушать: Подкаст ' + position})
  const native = browserName === 'chromium' && info.project.name === 'mobile'
  await expect(listen(1)).toBeAttached()
  await art.scrollIntoViewIfNeeded()
  await expect(art).toHaveCSS('touch-action', 'pan-y pinch-zoom')
  if (native) await nativeSwipe(page, art, -100, 0)
  else await pointerGesture(art, 'left')
  await expect(listen(2)).toBeAttached()
  await waitForTurn(hero)
  await expect(page.locator('.mini-player')).toHaveCount(0)
  expect(audioRequests).toEqual([])

  await listen(2).click()
  const playing = page.locator('.mini-player').getByRole('button', {name: 'Пауза: Подкаст 2'})
  await expect(playing).toBeVisible({timeout:15_000})
  if (native) await nativeSwipe(page, art, -100, 0)
  else await pointerGesture(art, 'left')
  await expect(listen(3)).toBeAttached()
  await waitForTurn(hero)
  await expect(playing).toBeVisible()
  expect(audioRequests.length).toBeGreaterThan(0)
  expect(audioRequests.every(url=>url.endsWith('fixture-swipe-2.wav'))).toBe(true)

  await page.emulateMedia({reducedMotion:'reduce'})
  await pointerGesture(art, 'left')
  await expect(listen(1)).toBeAttached()
  await pointerGesture(art, 'right')
  await expect(listen(3)).toBeAttached()
  await expect(hero.locator('.card.leaving')).toHaveCount(0)
  await expect(playing).toBeVisible()
  expect(audioRequests.every(url=>url.endsWith('fixture-swipe-2.wav'))).toBe(true)
})
