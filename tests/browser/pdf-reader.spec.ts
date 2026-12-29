import { expect, test, type Page } from '@playwright/test'

// Original six-page fixture: ASCII offsets are also exact byte offsets.
function fixturePdf(count = 6, mixed = false) {
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Kids [${Array.from({ length: count }, (_, i) => `${3 + i * 2} 0 R`).join(' ')}] /Count ${count} >>`,
  ]
  for (let i = 0; i < count; i++) {
    const page = 3 + i * 2
    const height = mixed ? [420, 560, 390, 600, 370, 420][i % 6] : 420
    const stream = `0.9 0.9 0.9 rg 0 0 300 ${height} re f\n0.${i + 1} 0.3 0.7 rg 24 ${30 + 40 * i} 252 54 re f\n`
    objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 ${height}] /Contents ${page + 1} 0 R >>`,
      `<< /Length ${stream.length} >>\nstream\n${stream}endstream`)
  }
  let pdf = '%PDF-1.4\n'
  const offsets = [0]
  for (const [i, object] of objects.entries()) {
    offsets.push(pdf.length)
    pdf += `${i + 1} 0 obj\n${object}\nendobj\n`
  }
  const xref = pdf.length
  pdf += `xref\n0 ${offsets.length}\n0000000000 65535 f \n`
  for (const offset of offsets.slice(1)) pdf += `${String(offset).padStart(10, '0')} 00000 n \n`
  return pdf + `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`
}

async function openIssue(page: Page, type: 'newspaper' | 'newton', mixed = false, count = 6) {
  await page.route('https://mbradio.ru/api/papers/1', route => route.fulfill({
    json: { id: 1, title: 'Проверочный выпуск', date: '2026-12-01', type, pdf: 'https://mbradio.ru/fixture-reader.pdf' },
    headers: { 'Access-Control-Allow-Origin': '*' },
  }))
  await page.route('https://mbradio.ru/fixture-reader.pdf', route => route.fulfill({
    body: fixturePdf(count, mixed), contentType: 'application/pdf', headers: { 'Access-Control-Allow-Origin': '*' },
  }))
  await page.goto('/paper-materials/' + (type === 'newton' ? 'newtone' : 'newspaper') + '/1')
  await expect(page.getByRole('group', { name: 'Режим просмотра' })).toBeVisible()
}

for (const type of ['newspaper', 'newton'] as const) {
  test(`${type}: spread lays out cover, pairs and last sheet; retains the active page through mode and viewport changes`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await openIssue(page, type)
    const sheet = (n: number) => page.locator(`[data-pdf-page="${n}"]`)
    const counter = page.locator('.pdf-reader__counter')
    await expect(sheet(1)).toHaveAttribute('aria-busy', 'false', { timeout: 15_000 })
    await expect(page.getByRole('button', { name: 'Одна страница' })).toHaveAttribute('aria-pressed', 'true')
    await page.getByRole('button', { name: 'Две страницы' }).click()
    await expect(page.locator('.pdf-reader__pages')).toHaveClass(/--spread/)
    const [one, two, three, last] = await Promise.all([1, 2, 3, 6].map(n => sheet(n).boundingBox()))
    expect(one && two && three && last).toBeTruthy()
    expect(Math.abs(two!.y - three!.y)).toBeLessThan(1)
    expect(three!.x).toBeGreaterThan(two!.x)
    expect(one!.x).toBeGreaterThan(two!.x)
    expect(Math.abs(one!.x - last!.x)).toBeLessThan(1)
    await page.getByRole('button', { name: 'Следующая страница' }).click()
    await expect(counter).toContainText('2–3 из 6')
    await expect(sheet(3)).toHaveAttribute('aria-busy', 'false', { timeout: 15_000 })
    // A real click now scrolls the in-flow toolbar back into view. Trigger
    // the mode change directly to isolate its position-preservation contract.
    await page.getByRole('button', { name: 'Одна страница' }).evaluate((el: HTMLButtonElement) => el.click())
    await expect(counter).toContainText('Страница 2 из 6')
    await page.getByRole('button', { name: 'Две страницы' }).evaluate((el: HTMLButtonElement) => el.click())
    await expect(counter).toContainText('2–3 из 6')
    await page.setViewportSize({ width: 390, height: 844 })
    await expect(page.locator('.pdf-reader__pages')).not.toHaveClass(/--spread/)
    await expect(counter).toContainText('Страница 2 из 6')
    await expect(page.locator('.pdf-reader__hint')).toHaveCount(0)
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)).toBe(true)
  })
}

test('book mode rotates a real rendered PDF sheet, reveals the next spread and bounds canvas allocation', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await openIssue(page, 'newton')
  await page.getByRole('button', { name: 'Перелистывание' }).click()
  const book = page.getByRole('region', { name: 'Перелистывание выпуска' })
  const next = page.getByRole('button', { name: 'Следующая страница' })
  const prev = page.getByRole('button', { name: 'Предыдущая страница' })
  const counter = page.locator('.pdf-reader__counter')
  await expect(book.locator('[data-pdf-page="1"]')).toHaveAttribute('aria-busy', 'false', { timeout: 15_000 })
  await expect(book.locator('[data-pdf-page="3"]')).toHaveAttribute('aria-busy', 'false', { timeout: 15_000 })
  await expect(prev).toBeDisabled()
  await next.click()
  await expect(book).toHaveAttribute('data-turning', '1')
  await expect(page.locator('.pdf-reader__hint')).toHaveCount(0)
  const leaf = book.locator('.pdf-book__sheet--turn')
  await expect(leaf).toBeAttached()
  const canvas = leaf.locator('canvas')
  expect(await canvas.evaluate((el: HTMLCanvasElement) => el.width > 0 && el.height > 0)).toBe(true)
  expect(await leaf.evaluate(el => getComputedStyle(el).animationName)).toContain('pdf-page-turn-forward')
  await next.evaluate((el: HTMLButtonElement) => el.click())
  await expect(book).not.toHaveAttribute('data-turning')
  await expect(counter).toContainText('2–3 из 6')
  await expect.poll(() => book.locator('canvas').count()).toBeLessThanOrEqual(6)
  await expect(book.locator('.pdf-book__spread--base [data-pdf-page="2"]')).toHaveAttribute('aria-busy', 'false')
  await book.focus()
  await page.keyboard.press('ArrowRight')
  await expect(counter).toContainText('4–5 из 6')
  await page.keyboard.press('ArrowLeft')
  await expect(counter).toContainText('2–3 из 6')
  await page.getByRole('button', { name: 'Одна страница' }).click()
  await expect(counter).toContainText('Страница 2 из 6')
})

test('book mode supports narrow touch swipes, reduced motion and first/last page constraints', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openIssue(page, 'newspaper')
  await page.getByRole('button', { name: 'Перелистывание' }).click()
  const book = page.getByRole('region', { name: 'Перелистывание выпуска' })
  const next = page.getByRole('button', { name: 'Следующая страница' })
  const prev = page.getByRole('button', { name: 'Предыдущая страница' })
  const counter = page.locator('.pdf-reader__counter')
  await expect(prev).toBeDisabled()
  await book.dispatchEvent('pointerdown', { pointerType: 'touch', isPrimary: true, pointerId: 7, clientX: 280, clientY: 210 })
  await book.dispatchEvent('pointerup', { pointerType: 'touch', isPrimary: true, pointerId: 7, clientX: 130, clientY: 214 })
  await expect(counter).toContainText('Страница 2 из 6')
  await expect(book).not.toHaveAttribute('data-turning')
  await expect.poll(() => book.locator('canvas').count()).toBeLessThanOrEqual(3)
  for (let n = 3; n <= 6; n++) {
    await next.click()
    await expect(counter).toContainText(`Страница ${n} из 6`)
  }
  await expect(next).toBeDisabled()
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)).toBe(true)
})

test('showcase offers a local multipage issue for the three reading modes', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/showcase.html')
  const demo = page.locator('#pdf-reader-demo')
  await demo.getByRole('button', { name: 'Открыть выпуск (6 страниц)' }).click()
  await demo.getByRole('button', { name: 'Перелистывание' }).click()
  await expect(demo.getByRole('region', { name: 'Перелистывание выпуска' })).toBeVisible()
  await demo.getByRole('button', { name: 'Следующая страница' }).click()
  await expect(demo.locator('.pdf-reader__counter')).toContainText('2–3 из 6')
})


test('reader toolbar is in flow; local Material Symbols and toggle states use the shared icon button', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openIssue(page, 'newspaper')
  const toolbar = page.locator('.pdf-reader__toolbar')
  const modes = page.getByRole('group', { name: 'Режим просмотра' })
  const buttons = modes.getByRole('button')
  await expect(toolbar).toHaveCSS('position', 'static')
  await expect(toolbar).toHaveCSS('box-shadow', 'none')
  await expect(toolbar.locator('.pdf-reader__hint')).toHaveCount(0)
  await expect(buttons).toHaveCount(3)
  for (const button of await buttons.all()) {
    await expect(button).toHaveCSS('width', '44px')
    await expect(button).toHaveCSS('height', '44px')
    await expect(button.locator('.material-symbols-rounded')).toHaveCount(1)
    expect(await button.evaluate(el => el.innerText.trim())).toBeTruthy()
  }
  // Every symbol must be a loaded ligature, not clipped fallback text.
  const ligatures = await modes.locator('button .material-symbols-rounded').evaluateAll(async icons => {
    await document.fonts.ready
    const canvas = document.createElement('canvas').getContext('2d')!
    return icons.map(el => {
      const style = getComputedStyle(el)
      canvas.font = `${style.fontSize} ${style.fontFamily}`
      return document.fonts.check(canvas.font, el.textContent ?? '') &&
        Math.abs(canvas.measureText(el.textContent ?? '').width - parseFloat(style.fontSize)) < 1
    })
  })
  expect(ligatures).toEqual([true, true, true])
  const single = modes.getByRole('button', { name: 'Одна страница' })
  const spread = modes.getByRole('button', { name: 'Две страницы' })
  await expect(single).toHaveAttribute('aria-pressed', 'true')
  const indicator = modes.locator('.segmented-control__indicator')
  await expect(indicator).toBeVisible()
  const selectedColor = await indicator.evaluate(el => getComputedStyle(el).backgroundColor)
  const unselectedColor = await spread.evaluate(el => getComputedStyle(el, '::before').backgroundColor)
  expect(selectedColor).not.toBe(unselectedColor)
  await spread.focus()
  await page.keyboard.press('Enter')
  await expect(spread).toHaveAttribute('aria-pressed', 'true')
  await expect(single).toHaveAttribute('aria-pressed', 'false')
  await expect.poll(async () => Math.abs((await indicator.boundingBox())!.x - (await spread.boundingBox())!.x)).toBeLessThan(1)
  await expect(indicator).toHaveCSS('background-color', selectedColor)
  await expect.poll(() => single.evaluate(el => getComputedStyle(el, '::before').backgroundColor)).toBe(unselectedColor)
  const before = await toolbar.boundingBox()
  await page.getByRole('button', { name: 'Следующая страница' }).click()
  await expect(page.locator('.pdf-reader__counter')).toContainText('2–3 из 6')
  await expect.poll(async () => (await toolbar.boundingBox())!.y).toBeLessThan(before!.y)
  await expect.poll(async () => {
    const bounds = (await toolbar.boundingBox())!
    return bounds.y + bounds.height
  }).toBeLessThan(0)
})

test('mixed-page spread 4–5 survives flip › single › spread without returning to the earlier row', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openIssue(page, 'newton', true)
  const counter = page.locator('.pdf-reader__counter')
  const mode = (name: string) => page.getByRole('button', { name }).evaluate((el: HTMLButtonElement) => el.click())
  const sheet = (n: number) => page.locator(`[data-pdf-page="${n}"]`)
  await page.getByRole('button', { name: 'Две страницы' }).click()
  await page.getByRole('button', { name: 'Следующая страница' }).click()
  await expect(counter).toContainText('2–3 из 6')
  await page.getByRole('button', { name: 'Следующая страница' }).evaluate((el: HTMLButtonElement) => el.click())
  await expect(counter).toContainText('4–5 из 6')
  await expect(sheet(4)).toHaveAttribute('aria-busy', 'false', { timeout: 15_000 })
  await expect(sheet(5)).toHaveAttribute('aria-busy', 'false', { timeout: 15_000 })
  await expect(counter).toContainText('4–5 из 6')
  await mode('Перелистывание')
  const book = page.getByRole('region', { name: 'Перелистывание выпуска' })
  await expect(book.locator('.pdf-book__spread--base [data-pdf-page="4"]')).toHaveAttribute('aria-busy', 'false', { timeout: 15_000 })
  await expect(counter).toContainText('4–5 из 6')
  await mode('Одна страница')
  await expect(sheet(4)).toHaveAttribute('aria-busy', 'false', { timeout: 15_000 })
  await expect(counter).toContainText('Страница 4 из 6')
  await mode('Две страницы')
  await expect(sheet(4)).toHaveAttribute('aria-busy', 'false', { timeout: 15_000 })
  await expect(sheet(5)).toHaveAttribute('aria-busy', 'false', { timeout: 15_000 })
  await expect(counter).toContainText('4–5 из 6')
})

test('front and back covers open and close on a shared spine with both physical faces', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await openIssue(page, 'newton')
  await page.getByRole('button', { name: 'Перелистывание' }).click()
  const book = page.getByRole('region', { name: 'Перелистывание выпуска' })
  const counter = page.locator('.pdf-reader__counter')
  // Slow only the test's motion clock so loaded CI workers cannot miss the intermediate frames.
  await page.addStyleTag({ content: '.pdf-book { --motion-flip: 2s; }' })
  const turns = [
    [1, 2, 'front-cover', -25, 0, '2–3'],
    [3, 4, 'inner', 0, 0, '4–5'],
    [5, 6, 'back-cover', 0, 25, '6'],
    [6, 5, 'back-cover', 25, 0, '4–5'],
    [4, 3, 'inner', 0, 0, '2–3'],
    [2, 1, 'front-cover', 0, -25, '1'],
  ] as const
  for (const [front, back, kind, fromShift, toShift, label] of turns) {
    await expect(book.locator(`[data-pdf-page="${front}"]`)).toHaveAttribute('aria-busy', 'false', { timeout: 15_000 })
    await expect(book.locator(`[data-pdf-page="${back}"]`)).toHaveAttribute('aria-busy', 'false', { timeout: 15_000 })
    await page.getByRole('button', { name: front < back ? 'Следующая страница' : 'Предыдущая страница' }).evaluate((el: HTMLButtonElement) => el.click())
    await expect(book.locator('.pdf-book__stage')).toHaveAttribute('data-turn-kind', kind)
    const result = await book.evaluate(el => {
      const stage = el.querySelector<HTMLElement>('.pdf-book__stage')!
      const a = el.querySelector<HTMLElement>('.pdf-book__sheet--turn')!
      const b = el.querySelector<HTMLElement>('.pdf-book__sheet--reverse')!
      const animations = [stage, a, b].map(node => node.getAnimations()[0])
      animations.forEach(animation => animation.pause())
      const bookBox = el.getBoundingClientRect()
      const frames = [0, .25, .5, .75, .99].map(progress => {
        for (const animation of animations) animation.currentTime = Number(animation.effect!.getComputedTiming().duration) * progress
        const rectA = a.getBoundingClientRect(), rectB = b.getBoundingClientRect()
        return {
          shift: (stage.getBoundingClientRect().x - bookBox.x) / bookBox.width * 100,
          xError: Math.abs(rectA.x - rectB.x), widthError: Math.abs(rectA.width - rectB.width),
          heightA: rectA.height, heightB: rectB.height,
          cosA: new DOMMatrix(getComputedStyle(a).transform).m11,
          cosB: new DOMMatrix(getComputedStyle(b).transform).m11,
        }
      })
      for (const animation of animations) animation.play()
      return { front: Number(a.dataset.pdfPage), back: Number(b.dataset.pdfPage),
        layerA: getComputedStyle(a).backfaceVisibility, layerB: getComputedStyle(b).backfaceVisibility,
        frames, canvases: el.querySelectorAll('canvas').length,
        hiddenBuffers: [...el.querySelectorAll('.pdf-book__spread--buffer')].every(buffer =>
          getComputedStyle(buffer).opacity === '0') }
    })
    expect(result.front).toBe(front)
    expect(result.back).toBe(back)
    expect(result.layerA).toBe('hidden')
    expect(result.layerB).toBe('hidden')
    expect(result.canvases).toBeLessThanOrEqual(6)
    expect(result.hiddenBuffers).toBe(true)
    expect(result.frames[0].shift).toBeCloseTo(fromShift, 0)
    expect(result.frames.at(-1)!.shift).toBeCloseTo(toShift, 0)
    expect(result.frames[2].shift).toBeCloseTo((fromShift + toShift) / 2, 0)
    for (const frame of result.frames) {
      expect(frame.xError).toBeLessThan(2)
      expect(frame.widthError).toBeLessThan(2)
      expect(frame.heightA).toBeCloseTo(result.frames[0].heightA, 0)
      expect(frame.heightB).toBeCloseTo(result.frames[0].heightB, 0)
    }
    expect(result.frames[1].cosA).toBeGreaterThan(0)
    expect(result.frames[1].cosB).toBeLessThan(0)
    expect(result.frames[3].cosA).toBeLessThan(0)
    expect(result.frames[3].cosB).toBeGreaterThan(0)
    await expect(book).not.toHaveAttribute('data-turning')
    await expect(counter).toContainText(`${label} из 6`)
  }
})

test('compact flip animates one visible leaf and can be safely interrupted', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await openIssue(page, 'newspaper')
  await page.getByRole('button', { name: 'Перелистывание' }).click()
  const book = page.getByRole('region', { name: 'Перелистывание выпуска' })
  await page.addStyleTag({ content: '.pdf-book { --motion-flip: 2s; }' })
  for (const n of [1, 2]) await expect(book.locator(`[data-pdf-page="${n}"]`)).toHaveAttribute('aria-busy', 'false', { timeout: 15_000 })
  const next = page.getByRole('button', { name: 'Следующая страница' })
  await next.click()
  await expect(book.locator('.pdf-book__stage')).toHaveAttribute('data-turn-kind', 'single')
  await expect(book.locator('.pdf-book__sheet--reverse')).toHaveCount(0)
  await expect(book.locator('.pdf-book__sheet--turn')).toHaveCSS('animation-name', /pdf-page-turn-single-forward/)
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)).toBe(true)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(book).not.toHaveAttribute('data-turning')
  await expect(page.locator('.pdf-reader__counter')).toContainText('Страница 2 из 6')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect(book.locator('[data-pdf-page="3"]')).toHaveAttribute('aria-busy', 'false', { timeout: 15_000 })
  await next.click()
  await expect(book).toHaveAttribute('data-turning', '1')
  await page.getByRole('button', { name: 'Одна страница' }).evaluate((el: HTMLButtonElement) => el.click())
  await expect(book).toHaveCount(0)
  await expect(page.locator('.pdf-reader__counter')).toContainText('Страница 2 из 6')
})

test('navigation uses smooth document scroll, and mode reflow anchors the same physical page', async ({page,browserName}) => {
  await page.setViewportSize({width:1440,height:900})
  await openIssue(page,'newspaper')
  const counter=page.locator('.pdf-reader__counter')
  const sheet=(n:number)=>page.locator(`[data-pdf-page="${n}"]`)
  await expect(sheet(1)).toHaveAttribute('aria-busy','false')
  const initial=await page.evaluate(() => window.scrollY)
  expect(await page.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--motion-panel').trim())).toBe('400ms')
  await page.evaluate(stretch=>{
    // A loaded software-rendered WebKit can coalesce a 400ms scroll into
    // three visible scroll events. Preserve the shipped duration assertion,
    // but give the test-only clock enough time to observe the real path.
    if(stretch)document.documentElement.style.setProperty('--motion-panel','1200ms')
    const samples:number[]=[]
    Object.assign(window,{readerScrollSamples:samples})
    window.addEventListener('scroll',()=>samples.push(window.scrollY),{passive:true})
  },browserName==='webkit')
  await page.getByRole('button',{name:'Следующая страница'}).click()
  await expect(counter).toContainText('Страница 2 из 6')
  const line = () => page.evaluate(() => {
    const header = document.querySelector<HTMLElement>('.header')!
    return (parseFloat(getComputedStyle(header).top)||0)+header.offsetHeight
  })
  await expect.poll(async()=>Math.abs((await sheet(2).boundingBox())!.y-await line())).toBeLessThan(3)
  const trace=await page.evaluate(()=>{
    document.documentElement.style.removeProperty('--motion-panel')
    return {samples:(window as unknown as {readerScrollSamples:number[]}).readerScrollSamples,final:window.scrollY}
  })
  expect(new Set(trace.samples).size).toBeGreaterThan(3)
  // Intermediate coordinates must be part of the actual movement, not
  // duplicate events or a single jump to the final page.
  expect(new Set(trace.samples.filter(y=>y>initial+1&&y<trace.final-1)).size).toBeGreaterThan(2)
  const before=(await sheet(2).boundingBox())!.y
  const activate=(name:string)=>page.getByRole('button',{name}).evaluate((el:HTMLButtonElement)=>el.click())
  await activate('Две страницы')
  await expect(counter).toContainText('2–3 из 6')
  await expect.poll(async()=>Math.abs((await sheet(2).boundingBox())!.y-before)).toBeLessThan(3)
  await activate('Перелистывание')
  await expect(counter).toContainText('2–3 из 6')
  await expect(page.getByRole('region',{name:'Перелистывание выпуска'})).toBeVisible()
  await expect.poll(async()=>Math.abs((await sheet(2).boundingBox())!.y-before)).toBeLessThan(3)
  await expect(page.locator('.pdf-mode-snapshot')).toHaveCount(0,{timeout:5000})
})

test('fullscreen fallback opens by clicking any sheet and restores single-page navigation and focus', async ({page}) => {
  await page.addInitScript(() => Object.defineProperty(document,'fullscreenEnabled',{configurable:true,value:false}))
  await page.setViewportSize({width:390,height:844})
  await openIssue(page,'newspaper')
  const before=page.locator('[data-pdf-page="1"] canvas')
  await expect(before).toBeVisible()
  await before.click()
  const dialog=page.getByRole('dialog',{name:'Просмотр выпуска'})
  await expect(dialog).toBeVisible()
  await expect(dialog.locator('.pdf-reader__toolbar')).toBeHidden()
  const box=(await dialog.boundingBox())!
  expect(Math.abs(box.width-390)).toBeLessThan(1)
  expect(Math.abs(box.height-844)).toBeLessThan(2)
  await expect(dialog.getByRole('button',{name:'Выйти из полноэкранного режима'})).toBeFocused()
  const rows=dialog.locator('.pdf-fullscreen-scroll')
  await expect(rows).toBeVisible()
  const page1=dialog.locator('[data-pdf-page="1"]')
  const rowBox=(await rows.boundingBox())!, sheetBox=(await page1.boundingBox())!
  expect(sheetBox.height).toBeLessThanOrEqual(rowBox.height + 1)
  expect(sheetBox.width).toBeLessThanOrEqual(rowBox.width + 1)
  await dialog.getByRole('button',{name:'Следующая страница'}).click()
  await expect(dialog.locator('.pdf-reader__counter')).toContainText('Страница 2 из 6')
  await expect.poll(()=>rows.evaluate(el=>el.scrollTop)).toBeGreaterThan(200)
  await dialog.getByRole('button',{name:'Выйти из полноэкранного режима'}).click()
  await expect(dialog).toHaveCount(0)
  await expect(page.getByRole('button',{name:'Одна страница'})).toHaveAttribute('aria-pressed','true')
  await expect(page.locator('.pdf-reader__counter')).toContainText('Страница 2 из 6')
  await expect(page.locator('[data-pdf-page="2"] canvas')).toBeVisible()
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth <= document.documentElement.clientWidth+1)).toBe(true)
})

test('fullscreen preserves flip mode, centered covers, adaptive sizes and returns on Escape', async ({page}) => {
  await page.addInitScript(() => Object.defineProperty(document,'fullscreenEnabled',{configurable:true,value:false}))
  await page.setViewportSize({width:1440,height:900})
  await openIssue(page,'newton')
  await page.getByRole('button',{name:'Перелистывание'}).click()
  await page.getByRole('button',{name:'На весь экран'}).click()
  const dialog=page.getByRole('dialog',{name:'Просмотр выпуска'})
  const book=dialog.getByRole('region',{name:'Перелистывание выпуска'})
  await expect(book).toBeVisible()
  await expect(book.locator('[data-pdf-page="1"]')).toHaveAttribute('aria-busy','false')
  const bounds=(await book.boundingBox())!,front=(await book.locator('[data-pdf-page="1"]').boundingBox())!
  expect(Math.abs(front.x+front.width/2-(bounds.x+bounds.width/2))).toBeLessThan(2)
  expect(front.height).toBeLessThan(900)
  await book.locator('[data-pdf-page="2"][aria-busy="false"]').waitFor({state:'attached'})
  await dialog.getByRole('button',{name:'Следующая страница'}).click()
  await expect(dialog.locator('.pdf-reader__counter')).toContainText('2–3 из 6')
  await page.setViewportSize({width:390,height:844})
  await expect(dialog.locator('.pdf-reader__counter')).toContainText('Страница 2 из 6')
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(page.getByRole('button',{name:'Перелистывание'})).toHaveAttribute('aria-pressed','true')
  await expect(page.locator('.pdf-reader__counter')).toContainText('Страница 2 из 6')
})

test('hot bar is only interactive while the PDF area is visible and fades out beyond it', async ({page}) => {
  await page.setViewportSize({width:390,height:420})
  await openIssue(page,'newspaper')
  const stack=page.locator('.floating-panel-stack')
  const area=page.locator('.pdf-reader__pages').first()
  await area.locator('[data-pdf-page="1"]').scrollIntoViewIfNeeded()
  await expect(stack).toHaveClass(/floating-panel-stack--reader-visible/)
  await expect(page.getByRole('group',{name:'Навигация по страницам'})).toBeVisible()
  await page.evaluate(()=>window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'}))
  await expect(stack).not.toHaveClass(/floating-panel-stack--reader-visible/)
  await expect(stack.locator('#pdf-hotbar-host')).toHaveCSS('opacity','0')
  await expect(page.getByRole('group',{name:'Навигация по страницам'})).toHaveCount(0)
})

test('hot bar reserves one stable width across front, internal, double-digit and back pages', async ({page}) => {
  await page.setViewportSize({width:1440,height:900})
  await page.emulateMedia({reducedMotion:'reduce'})
  await openIssue(page,'newton',false,12)
  await page.getByRole('button',{name:'Перелистывание'}).click()
  const nav=page.getByRole('group',{name:'Навигация по страницам'})
  const counter=nav.locator('.pdf-reader__counter')
  await expect(counter).toContainText('Страница 1 из 12')
  const width=(await nav.boundingBox())!.width
  for(const label of ['2–3','4–5','6–7','8–9','10–11','12']){
    await nav.getByRole('button',{name:'Следующая страница'}).click()
    await expect(counter).toContainText(`${label} из 12`)
    expect(Math.abs((await nav.boundingBox())!.width-width)).toBeLessThan(1)
  }
  await nav.getByRole('button',{name:'Предыдущая страница'}).click()
  await expect(counter).toContainText('10–11 из 12')
  expect(Math.abs((await nav.boundingBox())!.width-width)).toBeLessThan(1)
  await page.setViewportSize({width:390,height:844})
  await expect(counter).toContainText('Страница 10 из 12')
  const mobileWidth=(await nav.boundingBox())!.width
  await nav.getByRole('button',{name:'Следующая страница'}).click()
  await expect(counter).toContainText('Страница 11 из 12')
  expect(Math.abs((await nav.boundingBox())!.width-mobileWidth)).toBeLessThan(1)
})

test('normal physical turns retain reading scroll and do not reveal a hidden site header', async ({page}) => {
  await page.setViewportSize({width:1440,height:700})
  await openIssue(page,'newspaper')
  await page.getByRole('button',{name:'Перелистывание'}).click()
  const book=page.getByRole('region',{name:'Перелистывание выпуска'})
  await expect(book.locator('[data-pdf-page="1"]')).toHaveAttribute('aria-busy','false')
  await expect(book.locator('[data-pdf-page="2"]')).toHaveAttribute('aria-busy','false')
  // Begin user scrolling after mode reflow stops owning the scroll position.
  await expect(page.locator('.pdf-mode-snapshot')).toHaveCount(0, {timeout: 5000})
  await page.evaluate(()=>{
    const box=document.querySelector('.pdf-book')!.getBoundingClientRect()
    window.scrollTo({top:window.scrollY+box.top+110,behavior:'instant'})
  })
  const header=page.locator('.header')
  await expect(header).toHaveClass(/header--scroll-hidden/)
  const before=await page.evaluate(()=>window.scrollY)
  const nav=page.getByRole('group',{name:'Навигация по страницам'})
  await nav.getByRole('button',{name:'Следующая страница'}).click()
  await expect(nav.locator('.pdf-reader__counter')).toContainText('2–3 из 6')
  await expect(header).toHaveClass(/header--scroll-hidden/)
  expect(Math.abs(await page.evaluate(()=>window.scrollY)-before)).toBeLessThan(2)
  await nav.getByRole('button',{name:'Предыдущая страница'}).click()
  await expect(nav.locator('.pdf-reader__counter')).toContainText('Страница 1 из 6')
  await expect(header).toHaveClass(/header--scroll-hidden/)
  expect(Math.abs(await page.evaluate(()=>window.scrollY)-before)).toBeLessThan(2)
  // The new counter is committed before the existing three-render-frame
  // position handoff releases the reader's scroll owner. Scroll as a user
  // only after that handoff, not between its compensation frames.
  await page.evaluate(async()=>{
    for(let i=0;i<4;i++) await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()))
    window.scrollBy({top:-90,behavior:'instant'})
  })
  await expect(header).not.toHaveClass(/header--scroll-hidden/)
})

test('fullscreen entry and exit morph the visible page using shared motion timing', async ({page}) => {
  await page.addInitScript(()=>Object.defineProperty(document,'fullscreenEnabled',{configurable:true,value:false}))
  await page.setViewportSize({width:1440,height:900})
  await openIssue(page,'newton')
  await expect(page.locator('[data-pdf-page="1"]')).toHaveAttribute('aria-busy','false')
  await page.addStyleTag({content:'.pdf-reader { --motion-panel: 1.5s; }'})
  await page.getByRole('button',{name:'На весь экран'}).click()
  const dialog=page.getByRole('dialog',{name:'Просмотр выпуска'})
  await expect(dialog).toBeVisible()
  const opening=dialog.locator('.pdf-mode-snapshot').first()
  await expect(opening).toBeAttached()
  expect(await opening.evaluate(el=>el.getAnimations().some(a=>a.effect?.getComputedTiming().duration===1500))).toBe(true)
  await expect(dialog.locator('.pdf-mode-snapshot')).toHaveCount(0,{timeout:5000})
  await dialog.getByRole('button',{name:'Выйти из полноэкранного режима'}).click()
  await expect(dialog).toHaveCount(0)
  await expect(page.locator('.pdf-fullscreen-veil')).toBeAttached()
  await expect(page.locator('.pdf-mode-snapshot').first()).toBeAttached()
  await expect(page.locator('.pdf-fullscreen-veil')).toHaveCount(0,{timeout:5000})
  await expect(page.locator('.pdf-mode-snapshot')).toHaveCount(0,{timeout:5000})
  await expect(page.locator('.pdf-reader__counter')).toContainText('Страница 1 из 6')
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.getByRole('button',{name:'На весь экран'}).click()
  await expect(dialog).toBeVisible()
  await expect(page.locator('.pdf-mode-snapshot')).toHaveCount(0)
  await dialog.getByRole('button',{name:'Выйти из полноэкранного режима'}).click()
  await expect(dialog).toHaveCount(0)
  await expect(page.locator('.pdf-fullscreen-veil')).toHaveCount(0)
})

test('mode and fullscreen morphs never expose the background during the page handoff', async ({page}) => {
  await page.addInitScript(()=>Object.defineProperty(document,'fullscreenEnabled',{configurable:true,value:false}))
  await openIssue(page,'newspaper')
  const cover=page.locator('[data-pdf-page="1"]')
  await expect(cover).toHaveAttribute('aria-busy','false')
  // Stretch the existing motion tokens, to sample multiple intermediate frames
  // even when a CI renderer drops some animation frames.
  await page.addStyleTag({content:':root { --motion-panel: 500ms; --motion-feedback: 600ms; }'})
  for (const label of ['Две страницы','Перелистывание','На весь экран','Выйти из полноэкранного режима','Одна страница']) {
    await page.evaluate(()=>{
      const state={running:true,frames:[] as {snapshot:number;target:number;ready:boolean}[]}
      Object.assign(window,{pdfHandoffState:state})
      const sample=()=>{
        if (!state.running) return
        const image=document.querySelector<HTMLCanvasElement>('.pdf-mode-snapshot')
        const target=document.querySelector<HTMLElement>('[data-pdf-page="1"]')
        if (image && target) {
          const snapshot=Number(getComputedStyle(image).opacity)
          if (snapshot>0.01 && snapshot<0.99) state.frames.push({
            snapshot,target:Number(getComputedStyle(target).opacity),
            ready:target.getAttribute('aria-busy')==='false' &&
              getComputedStyle(target.querySelector('canvas')!).visibility==='visible',
          })
        }
        requestAnimationFrame(sample)
      }
      requestAnimationFrame(sample)
    })
    await page.getByRole('button',{name:label,exact:true}).click()
    await expect(page.locator('.pdf-mode-snapshot').first()).toBeAttached()
    await expect(page.locator('.pdf-mode-snapshot')).toHaveCount(0,{timeout:10_000})
    const frames=await page.evaluate(()=>{
      const state=(window as unknown as {pdfHandoffState:{running:boolean;frames:{snapshot:number;target:number;ready:boolean}[]}}).pdfHandoffState
      state.running=false
      return state.frames
    })
    expect(frames.length,label).toBeGreaterThan(2)
    for (const frame of frames) {
      expect(frame.ready,label).toBe(true)
      expect(frame.target,label).toBe(1)
      // Source-over coverage = alpha(top) + alpha(bottom) * (1-alpha(top)).
      expect(frame.snapshot+(1-frame.snapshot)*frame.target,label).toBeCloseTo(1,5)
    }
    await expect(cover).toHaveAttribute('aria-busy','false')
  }
})

test('morph holds its opaque snapshot beyond the old timeout until a slow PDF sheet is ready', async ({page}) => {
  await page.addInitScript(()=>{
    const Original=window.IntersectionObserver
    const delayState={enabled:false}
    Object.assign(window,{pdfIntersectionDelay:delayState})
    window.IntersectionObserver=class extends Original {
      constructor(callback:IntersectionObserverCallback,options?:IntersectionObserverInit) {
        super((entries,observer)=>{
          // Delay only the lazy PDF sheets, not reader visibility or the shell.
          if (delayState.enabled && options?.rootMargin==='100% 0px') {
            window.setTimeout(()=>callback(entries,observer),3000)
          } else callback(entries,observer)
        },options)
      }
    }
  })
  await openIssue(page,'newton')
  await expect(page.locator('[data-pdf-page="1"]')).toHaveAttribute('aria-busy','false')
  await page.evaluate(()=>{
    (window as unknown as {pdfIntersectionDelay:{enabled:boolean}}).pdfIntersectionDelay.enabled=true
  })
  await page.getByRole('button',{name:'Перелистывание',exact:true}).click()
  const image=page.locator('.pdf-mode-snapshot').first()
  const sheet=page.locator('.pdf-book__spread--base [data-pdf-page="1"]')
  await expect(image).toBeAttached()
  await expect(sheet).toHaveAttribute('aria-busy','true')
  await expect.poll(()=>image.evaluate(el=>el.getAnimations().some(a=>a.playState==='finished'))).toBe(true)
  // The former 800ms fallback would already have removed the captured page.
  await page.waitForTimeout(1000)
  await expect(sheet).toHaveAttribute('aria-busy','true')
  await expect(image).toHaveCSS('opacity','1')
  await expect(sheet).toHaveAttribute('aria-busy','false',{timeout:10_000})
  await expect(page.locator('.pdf-mode-snapshot')).toHaveCount(0,{timeout:10_000})
  await expect(sheet).toHaveCSS('opacity','1')
  await expect(sheet.locator('canvas')).toBeVisible()
})

test('interrupting a delayed morph releases its snapshot and never hides the next destination', async ({page}) => {
  await page.addInitScript(()=>{
    const Original=window.IntersectionObserver
    const delayState={enabled:false}
    Object.assign(window,{pdfIntersectionDelay:delayState})
    window.IntersectionObserver=class extends Original {
      constructor(callback:IntersectionObserverCallback,options?:IntersectionObserverInit) {
        super((entries,observer)=>{
          if (delayState.enabled && options?.rootMargin==='100% 0px') {
            window.setTimeout(()=>callback(entries,observer),1800)
          } else callback(entries,observer)
        },options)
      }
    }
  })
  await openIssue(page,'newspaper')
  await expect(page.locator('[data-pdf-page="1"]')).toHaveAttribute('aria-busy','false')
  await page.evaluate(()=>{
    (window as unknown as {pdfIntersectionDelay:{enabled:boolean}}).pdfIntersectionDelay.enabled=true
  })
  await page.getByRole('button',{name:'Перелистывание',exact:true}).click()
  const image=page.locator('.pdf-mode-snapshot').first()
  await expect(image).toBeAttached()
  await expect.poll(()=>image.evaluate(el=>el.getAnimations().some(a=>a.playState==='finished'))).toBe(true)
  await expect(page.locator('.pdf-book__spread--base [data-pdf-page="1"]')).toHaveAttribute('aria-busy','true')
  await page.getByRole('button',{name:'Одна страница',exact:true}).click()
  await expect(page.locator('.pdf-mode-snapshot')).toHaveCount(0)
  const target=page.locator('[data-pdf-page="1"]')
  await expect(target).toHaveAttribute('aria-busy','false',{timeout:10_000})
  await expect(target).toHaveCSS('opacity','1')
})

test('fullscreen masks the destination before an asynchronous native request settles without resetting its bar or background', async ({page}) => {
  await page.addInitScript(()=>{
    // Widen the real browser's asynchronous fullscreen window; if native
    // fullscreen is unavailable, exercise the same pending-request path.
    const original=HTMLElement.prototype.requestFullscreen
    Object.defineProperty(document,'fullscreenEnabled',{configurable:true,value:true})
    HTMLElement.prototype.requestFullscreen=function(options?:FullscreenOptions) {
      const request=original ? original.call(this,options) : Promise.resolve()
      const delay=()=>new Promise<void>(resolve=>window.setTimeout(resolve,700))
      return request.then(delay,error=>delay().then(()=>{throw error}))
    }
  })
  await openIssue(page,'newton')
  await expect(page.locator('[data-pdf-page="1"]')).toHaveAttribute('aria-busy','false')
  await page.addStyleTag({content:':root { --motion-panel: 500ms; }'})
  await page.getByRole('button',{name:'На весь экран'}).click()
  const dialog=page.getByRole('dialog',{name:'Просмотр выпуска'})
  const rows=dialog.locator('.pdf-fullscreen-scroll')
  const bar=dialog.getByRole('group',{name:'Навигация по страницам'})
  await expect(dialog).toHaveClass(/fullscreen-preparing/)
  await expect(dialog.locator('.pdf-mode-snapshot').first()).toBeAttached()
  await expect(rows).toHaveCSS('opacity','0')
  await expect(bar).toHaveCSS('opacity','1')
  await expect(dialog).toHaveCSS('background-color','rgb(255, 255, 255)')
  const frames=await page.evaluate(async()=>{
    const host=document.querySelector<HTMLElement>('.pdf-reader--fullscreen')!
    const values:{bar:number;background:string;gate:boolean;destination:number}[]=[]
    const start=performance.now()
    while(performance.now()-start<1400) {
      const bar=host.querySelector<HTMLElement>('.pdf-reader__navigation')!
      const rows=host.querySelector<HTMLElement>('.pdf-fullscreen-scroll')!
      values.push({bar:Number(getComputedStyle(bar).opacity),background:getComputedStyle(host).backgroundColor,
        gate:host.classList.contains('pdf-reader--fullscreen-preparing'),
        destination:Number(getComputedStyle(rows).opacity)})
      await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()))
    }
    return values
  })
  expect(frames.some(frame=>frame.gate)).toBe(true)
  expect(frames.some(frame=>!frame.gate)).toBe(true)
  expect(frames.every(frame=>frame.bar===1 && frame.background==='rgb(255, 255, 255)')).toBe(true)
  expect(frames.filter(frame=>frame.gate).every(frame=>frame.destination===0)).toBe(true)
  await expect(rows).toHaveCSS('opacity','1')
  await expect(dialog.locator('.pdf-mode-snapshot')).toHaveCount(0,{timeout:10_000})
  await dialog.getByRole('button',{name:'Выйти из полноэкранного режима'}).click()
  await expect(dialog).toHaveCount(0)
})

test('fallback fades its background only once and holds the outgoing bar above the exit veil', async ({page}) => {
  await page.addInitScript(()=>Object.defineProperty(document,'fullscreenEnabled',{configurable:true,value:false}))
  await openIssue(page,'newspaper')
  await expect(page.locator('[data-pdf-page="1"]')).toHaveAttribute('aria-busy','false')
  await page.addStyleTag({content:':root { --motion-panel: 650ms; --motion-feedback: 350ms; }'})
  await page.evaluate(()=>{
    const state={active:true,frames:[] as {alpha:number;bar:number}[]}
    Object.assign(window,{pdfFullscreenSurfaceFrames:state})
    const loop=()=>{
      if (!state.active) return
      const host=document.querySelector<HTMLElement>('.pdf-reader--fullscreen')
      const bar=host?.querySelector<HTMLElement>('.pdf-reader__navigation')
      if (host&&bar){
        const alpha=getComputedStyle(host).backgroundColor.match(/^rgba\(.+, ([\d.]+)\)$/)?.[1]
        state.frames.push({alpha:alpha===undefined?1:Number(alpha),bar:Number(getComputedStyle(bar).opacity)})
      }
      requestAnimationFrame(loop)
    }
    requestAnimationFrame(loop)
  })
  await page.getByRole('button',{name:'На весь экран'}).click()
  const dialog=page.getByRole('dialog',{name:'Просмотр выпуска'})
  await expect(dialog.locator('.pdf-mode-snapshot').first()).toBeAttached()
  await expect(dialog.locator('.pdf-mode-snapshot')).toHaveCount(0,{timeout:10_000})
  const frames=await page.evaluate(()=>{
    const state=(window as unknown as {pdfFullscreenSurfaceFrames:{active:boolean;frames:{alpha:number;bar:number}[]}}).pdfFullscreenSurfaceFrames
    state.active=false
    return state.frames
  })
  expect(frames.some(frame=>frame.alpha>0&&frame.alpha<1)).toBe(true)
  expect(frames.every(frame=>frame.bar===1)).toBe(true)
  for(let i=1;i<frames.length;i++) expect(frames[i].alpha+0.01).toBeGreaterThanOrEqual(frames[i-1].alpha)
  await dialog.getByRole('button',{name:'Выйти из полноэкранного режима'}).click()
  await expect(dialog).toHaveCount(0)
  const copy=page.locator('.pdf-fullscreen-bar-snapshot')
  const veil=page.locator('.pdf-fullscreen-veil')
  await expect(veil).toBeAttached()
  await expect(copy).toHaveCSS('opacity','1')
  await expect(copy).toHaveAttribute('aria-hidden','true')
  await expect(copy).toHaveAttribute('inert','')
  expect(await copy.evaluate(el=>Number(getComputedStyle(el).zIndex))).toBeGreaterThan(await veil.evaluate(el=>Number(getComputedStyle(el).zIndex)))
  await expect(page.getByRole('group',{name:'Навигация по страницам'})).toHaveCount(1)
  await expect(veil).toHaveCount(0,{timeout:10_000})
  await expect(copy).toHaveCount(0,{timeout:10_000})
  await expect(page.getByRole('group',{name:'Навигация по страницам'})).toBeVisible()
})
