import {expect, test, type Page} from '@playwright/test'

function fixturePdf() {
    const stream = '0.95 0.95 0.95 rg 0 0 300 420 re f\n'
    const objects = [
        '<< /Type /Catalog /Pages 2 0 R >>',
        '<< /Type /Pages /Kids [3 0 R 5 0 R] /Count 2 >>',
        '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 420] /Contents 4 0 R >>',
        `<< /Length ${stream.length} >>\nstream\n${stream}endstream`,
        '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 420] /Contents 6 0 R >>',
        `<< /Length ${stream.length} >>\nstream\n${stream}endstream`,
    ]
    let pdf = '%PDF-1.4\n'
    const offsets = [0]
    for (const [i, body] of objects.entries()) {
        offsets.push(pdf.length)
        pdf += `${i + 1} 0 obj\n${body}\nendobj\n`
    }
    const xref = pdf.length
    pdf += `xref\n0 ${offsets.length}\n0000000000 65535 f \n`
    for (const offset of offsets.slice(1)) pdf += String(offset).padStart(10, '0') + ' 00000 n \n'
    return pdf + `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`
}

// Silent 60-second PCM file, generated only for real browser playback tests.
function silentAudio() {
    const sampleRate = 8000, dataLength = sampleRate * 60 * 2
    const wav = Buffer.alloc(44 + dataLength)
    wav.write('RIFF', 0); wav.writeUInt32LE(wav.length - 8, 4); wav.write('WAVEfmt ', 8)
    wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22)
    wav.writeUInt32LE(sampleRate, 24); wav.writeUInt32LE(sampleRate * 2, 28)
    wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(dataLength, 40)
    return wav
}

async function fixture(page: Page) {
    const paper = {id: 1, title: 'Проверочный выпуск', date: '2026-12-01', type: 'newspaper',
        pdf: 'https://mbradio.ru/fixture-stack.pdf'}
    const series = {id: 1, title: 'Проверочная серия', description: 'Проверочная серия', episodes_count: 1,
        series: [{id: 1, title: 'Проверочный подкаст', releaseDate: '2026-12-01', source: 'https://mbradio.ru/fixture-stack.wav'}]}
    await page.route('https://mbradio.ru/api/**', route => {
        const path = new URL(route.request().url()).pathname
        const json = path === '/api/podcasts/1' ? series : path === '/api/papers/1' ? paper
            : path === '/api/papers/newspaper/' ? {count: 1, next: null, results: [paper]}
                : {count: 0, next: null, results: []}
        return route.fulfill({json, headers: {'Access-Control-Allow-Origin': '*'}})
    })
    await page.route('https://mbradio.ru/fixture-stack.pdf', route => route.fulfill({
        body: fixturePdf(), contentType: 'application/pdf', headers: {'Access-Control-Allow-Origin': '*'},
    }))
    await page.route('https://mbradio.ru/fixture-stack.wav', route => route.fulfill({
        body: silentAudio(), contentType: 'audio/wav', headers: {'Access-Control-Allow-Origin': '*'},
    }))
}

async function navigate(page: Page, text: string) {
    const mobileNav = page.getByRole('button', {name: 'Открыть меню'})
    if (await mobileNav.isVisible()) {
        await mobileNav.click()
        await page.getByRole('navigation', {name: 'Мобильная навигация'}).getByRole('link', {name: text}).click()
    } else await page.getByRole('navigation', {name: 'Основная навигация'}).getByRole('link', {name: text}).click()
}

test('PDF hot bar stacks behind a playing podcast, previews with hover and swaps in one click/tap', async ({page}, testInfo) => {
    await fixture(page)
    await page.goto('/podcasts/1')
    await page.getByRole('button', {name: 'Слушать последний выпуск: Проверочный подкаст'}).click()
    const stack = page.locator('.floating-panel-stack')
    const playerCard = page.locator('#podcast-panel-card')
    const readerCard = page.locator('.floating-panel-stack__reader')
    const host = page.locator('#pdf-hotbar-host')
    await expect(playerCard.getByRole('button', {name: 'Пауза: Проверочный подкаст'})).toBeVisible({timeout: 15_000})
    await navigate(page, 'На бумаге')
    await page.getByRole('link', {name: /Проверочный выпуск/}).click()
    await expect(page.getByRole('group', {name: 'Режим просмотра'})).toBeVisible()
    await page.locator('.pdf-reader__toolbar').scrollIntoViewIfNeeded()
    await expect(stack).toHaveClass(/floating-panel-stack--shared/)
    await expect(stack).toHaveAttribute('data-front', 'player')
    await expect(readerCard).toHaveAttribute('inert', '')
    await expect(playerCard).not.toHaveAttribute('inert', '')
    await expect(host.getByRole('button', {name: 'Следующая страница'})).toHaveCount(0)
    async function expectRearPeeks(frontId: 'player' | 'reader') {
        await expect.poll(() => stack.evaluate((node, id) => {
            const player = node.querySelector('.floating-panel-stack__player')!.getBoundingClientRect()
            const reader = node.querySelector('.floating-panel-stack__reader')!.getBoundingClientRect()
            const [front, rear] = id === 'player' ? [player, reader] : [reader, player]
            return rear.bottom - front.bottom >= 8 && rear.top >= front.top &&
                rear.left >= front.left && rear.right <= front.right
        }, frontId)).toBe(true)
    }
    await expectRearPeeks('player')
    await testInfo.attach('player-front', {body: await page.screenshot(), contentType: 'image/png'})
    const switchToReader = page.getByRole('button', {name: 'Показать навигацию по PDF'})
    if (testInfo.project.name === 'desktop') {
        await switchToReader.hover()
        await expect(stack).toHaveClass(/floating-panel-stack--preview/)
        await expect.poll(() => playerCard.evaluate(node => new DOMMatrix(getComputedStyle(node).transform).m11)).toBeLessThan(1)
        await switchToReader.click()
    } else await switchToReader.tap()

    await expect(stack).toHaveAttribute('data-front', 'reader')
    await expect(playerCard).toHaveAttribute('inert', '')
    await expect(readerCard).not.toHaveAttribute('inert', '')
    await expect(host.getByRole('button', {name: 'Следующая страница'})).toBeVisible()
    await page.mouse.move(0, 0)
    await expectRearPeeks('reader')
    await testInfo.attach('reader-front', {body: await page.screenshot(), contentType: 'image/png'})
    await expect(playerCard.locator('.mini-player__toggle')).toHaveAttribute('aria-label', 'Пауза: Проверочный подкаст')
    // The disabled rear card is still mounted and the episode is still playing.
    await expect(playerCard.getByRole('button', {name: 'Пауза: Проверочный подкаст'})).toHaveCount(0)
    const switchToPlayer = page.getByRole('button', {name: 'Показать плеер'})
    if (testInfo.project.name === 'desktop') {
        await switchToPlayer.hover()
        await switchToPlayer.click()
    } else await switchToPlayer.tap()
    await expect(stack).toHaveAttribute('data-front', 'player')
    await expect(playerCard.getByRole('button', {name: 'Пауза: Проверочный подкаст'})).toBeVisible()

    await page.getByRole('button', {name: 'На весь экран'}).click()
    await expect(stack).toHaveClass(/floating-panel-stack--fullscreen/)
    await expect(page.getByRole('button', {name: 'Выйти из полноэкранного режима'})).toBeVisible()
    await expect(playerCard.locator('.mini-player__toggle')).toHaveAttribute('aria-label', 'Пауза: Проверочный подкаст')
    await page.getByRole('button', {name: 'Выйти из полноэкранного режима'}).click()
    await expect(stack).not.toHaveClass(/floating-panel-stack--fullscreen/)

    await page.getByRole('link', {name: /К архиву/}).click()
    await expect(stack).not.toHaveClass(/floating-panel-stack--shared/)
    await expect(page.getByRole('button', {name: 'Показать навигацию по PDF'})).toHaveCount(0)
    await expect(playerCard.getByRole('button', {name: 'Пауза: Проверочный подкаст'})).toBeVisible()
    await expect(host).toBeAttached()
})

test('solo hot bar stays centered on narrow and wide screens without crossing the mobile menu', async ({page}) => {
    await fixture(page)
    await page.goto('/paper-materials/newspaper/1')
    const stack = page.locator('.floating-panel-stack')
    const host = page.locator('#pdf-hotbar-host')
    await expect(page.getByRole('group', {name: 'Режим просмотра'})).toBeVisible()
    for (const width of [320, 390, 768, 1440]) {
        await page.setViewportSize({width, height: 900})
        await page.locator('.pdf-reader__toolbar').scrollIntoViewIfNeeded()
        await expect(stack).toHaveClass(/floating-panel-stack--reader-visible/)
        await expect(stack).not.toHaveClass(/floating-panel-stack--shared/)
        await expect(host.getByRole('button', {name: 'Следующая страница'})).toBeVisible()
        await expect.poll(() => host.evaluate(node => {
            const bar = node.getBoundingClientRect()
            const menu = document.querySelector<HTMLElement>('.mobile-menu-button')
            const box = menu?.getBoundingClientRect()
            const overlap = Boolean(menu?.offsetWidth && box && bar.right > box.left && bar.left < box.right &&
                bar.bottom > box.top && bar.top < box.bottom)
            return Math.abs((bar.left + bar.right) / 2 - window.innerWidth / 2) <= 2 &&
                !overlap && document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1
        })).toBe(true)
    }
})

test.describe('unacknowledged cookie notice',()=>{
  test.use({storageState:{cookies:[],origins:[]}})
  test('compact centered notice follows the real player through entrance and exit without a gap jump',async({page,browserName})=>{
    await fixture(page)
    await page.goto('/podcasts/1')
    const banner=page.locator('.cookie-banner')
    await expect(banner).toHaveCSS('opacity','1')
    const initial=(await banner.boundingBox())!.y
    // Confirm the real token contract. Software-rendered Linux WebKit can
    // emit only a handful of frames in 320ms; stretch the test's local
    // timing (not production) so the same geometry assertions are sampled.
    const timings=await page.locator('.floating-panel-stack').evaluate(el=>{
      const css=getComputedStyle(el)
      return [css.getPropertyValue('--motion-player-enter').trim(),css.getPropertyValue('--motion-player-leave').trim()]
    })
    expect(timings).toEqual(['400ms','320ms'])
    const sampleDuration=browserName==='webkit'?2200:1000
    if(browserName==='webkit') await page.locator('.floating-panel-stack').evaluate(el=>{
      const style=(el as HTMLElement).style
      style.setProperty('--motion-player-enter','1200ms')
      style.setProperty('--motion-player-leave','1200ms')
    })
    async function record(action: () => Promise<void>) {
      const samples=page.evaluate(async duration=>{
        const samples:{y:number;bottom:number;panelTop:number|null;x:number;width:number;viewport:number}[]=[]
        const start=performance.now()
        while(performance.now()-start<duration) {
          await new Promise<void>(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)))
          const rect=document.querySelector('.cookie-banner')!.getBoundingClientRect()
          const panel=document.querySelector<HTMLElement>('.mini-player--managed')
          const box=panel?.getBoundingClientRect()
          const visible=Boolean(box && Number(getComputedStyle(panel!).opacity)>.01)
          samples.push({y:rect.y,bottom:rect.bottom,panelTop:visible?box!.top:null,x:rect.x,width:rect.width,viewport:innerWidth})
        }
        return samples
      },sampleDuration)
      await action()
      return samples
    }
    const entering=await record(()=>page.getByRole('button',{name:'Слушать последний выпуск: Проверочный подкаст'}).click())
    const raised=(await banner.boundingBox())!.y
    expect(raised).toBeLessThan(initial-16)
    const leaving=await record(()=>page.getByRole('button',{name:'Закрыть плеер'}).click())
    await expect(page.locator('.mini-player--managed')).toHaveCount(0)
    expect((await banner.boundingBox())!.y).toBeCloseTo(initial,0)
    for (const frames of [entering,leaving]) {
      // Many intermediate positions; no independent easing falling behind the
      // real card. The frame sampler runs after animation callbacks.
      const middle=new Set(frames.filter(f=>f.y>raised+1&&f.y<initial-1).map(f=>Math.round(f.y)))
      expect(middle.size).toBeGreaterThan(2)
      expect(frames.every(f=>f.panelTop===null||f.bottom<=f.panelTop+1)).toBe(true)
      expect(frames.every(f=>Math.abs(f.x+f.width/2-f.viewport/2)<=1)).toBe(true)
      expect(frames.every((f,i)=>i===0||(frames===entering?f.y<=frames[i-1]!.y+1:f.y>=frames[i-1]!.y-1))).toBe(true)
    }
  })

  test('notice clears the real player and PDF stack, and hides in fullscreen',async({page})=>{
    await page.emulateMedia({reducedMotion:'reduce'})
    await fixture(page)
    await page.goto('/podcasts/1')
    const banner=page.locator('.cookie-banner')
    await expect(banner).toBeVisible()
    await page.getByRole('button',{name:'Слушать последний выпуск: Проверочный подкаст'}).click()
    const stack=page.locator('.floating-panel-stack')
    await expect(stack).toHaveClass(/floating-panel-stack--has-player/)
    const clears=()=>page.evaluate(()=>{
      const banner=document.querySelector('.cookie-banner')!.getBoundingClientRect()
      const stack=document.querySelector('.floating-panel-stack')!
      const player=stack.querySelector('.floating-panel-stack__player')!.getBoundingClientRect()
      const reader=stack.querySelector('.floating-panel-stack__reader')!.getBoundingClientRect()
      const top=stack.classList.contains('floating-panel-stack--reader-visible')?Math.min(player.top,reader.top):player.top
      return banner.bottom<=top+1
    })
    await expect.poll(clears).toBe(true)
    await navigate(page,'На бумаге')
    await page.getByRole('link',{name:/Проверочный выпуск/}).click()
    await expect(page.getByRole('group',{name:'Режим просмотра'})).toBeVisible()
    await page.locator('.pdf-reader__toolbar').scrollIntoViewIfNeeded()
    await expect(stack).toHaveClass(/floating-panel-stack--shared/)
    await expect.poll(clears).toBe(true)
    await page.getByRole('button',{name:'Показать навигацию по PDF'}).click()
    await expect(stack).toHaveAttribute('data-front','reader')
    await expect.poll(clears).toBe(true)
    await page.getByRole('button',{name:'На весь экран'}).click()
    await expect(banner).toHaveCount(0)
    await page.getByRole('button',{name:'Выйти из полноэкранного режима'}).click()
    await expect(banner).toBeVisible()
    await expect.poll(clears).toBe(true)
  })
})
