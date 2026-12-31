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
            const player = node.querySelector('.mini-player--managed')!.getBoundingClientRect()
            const reader = node.querySelector('#pdf-hotbar-host')!.getBoundingClientRect()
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

test('solo hot bar shares the mobile menu baseline, stays centered whenever it fits and never crosses the toggle', async ({page}) => {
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
            const gap=Number.parseFloat(getComputedStyle(node).getPropertyValue('--space-4'))
            const target=menu?.offsetWidth&&box?Math.min(window.innerWidth/2,box.left-gap-bar.width/2):window.innerWidth/2
            return Math.abs((bar.left + bar.right) / 2 - target) <= 2 &&
                !overlap && (!menu?.offsetWidth || !box || Math.abs(bar.height-box.height)<=.5 && Math.abs(bar.bottom-box.bottom)<=.5) &&
                document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1
        })).toBe(true)
    }
})

/** An entering surface can pass its final position once by the local
 * motion token. Real-time compositing may skip the crest; native seeks below
 * also prove that the crest exists and settles back to the exact target. */
function expectBoundedEntry(values:number[], required=false) {
  const minimum=Math.min(...values)
  const crest=values.indexOf(minimum)
  const settled=values.at(-1)!
  expect(minimum).toBeGreaterThanOrEqual(settled-(required?4.1:5))
  if(required) expect(minimum).toBeLessThan(settled-2)
  expect(values.slice(0,crest+1).every((y,i)=>i===0||y<=values[i-1]!+1)).toBe(true)
  expect(values.slice(crest).every((y,i,tail)=>i===0||y>=tail[i-1]!-1)).toBe(true)
}

test.describe('unacknowledged cookie notice',()=>{
  test.use({storageState:{cookies:[],origins:[]}})
  test('compact centered notice follows the real player through entrance and exit without a gap jump',async({page,browserName})=>{
    await fixture(page)
    await page.goto('/podcasts/1')
    const banner=page.locator('.cookie-banner')
    await expect(banner).toHaveCSS('opacity','1')
    const baseline=(await banner.boundingBox())!
    const initial=baseline.y
    // Confirm the real token contract. Software-rendered Linux WebKit can
    // emit only a handful of frames in 320ms; stretch the test's local
    // timing (not production) so the same geometry assertions are sampled.
    const timings=await page.locator('.floating-panel-stack').evaluate(el=>{
      const css=getComputedStyle(el)
      return [css.getPropertyValue('--motion-surface-reveal-visual-duration').trim(),css.getPropertyValue('--motion-player-leave').trim()]
    })
    expect(timings).toEqual(['320ms','320ms'])
    if(browserName==='webkit') await page.locator('.floating-panel-stack').evaluate(el=>{
      const style=(el as HTMLElement).style
      style.setProperty('--motion-surface-reveal-visual-duration','650ms')
      style.setProperty('--motion-player-leave','1200ms')
    })
    async function record(action: () => Promise<void>, entering: boolean) {
      const sampled=page.evaluate(async entering=>{
        const samples:{y:number;bottom:number;panelTop:number|null;x:number;width:number;viewport:number}[]=[]
        const start=performance.now()
        let finalFrames=0
        while(performance.now()-start<6000) {
          await new Promise<void>(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)))
          const rect=document.querySelector('.cookie-banner')!.getBoundingClientRect()
          const panel=document.querySelector<HTMLElement>('.mini-player--managed')
          const box=panel?.getBoundingClientRect()
          const opacity=panel?Number(getComputedStyle(panel).opacity):0
          samples.push({y:rect.y,bottom:rect.bottom,panelTop:box&&opacity>.01?box.top:null,x:rect.x,width:rect.width,viewport:innerWidth})
          // Follow actual completion rather than a fixed window that starts
          // before the input action. Keep several real frames after handoff.
          const complete=entering?Boolean(panel&&!panel.hasAttribute('data-player-motion')&&opacity===1):!panel
          finalFrames=complete?finalFrames+1:0
          if(finalFrames===5)break
        }
        return {samples,complete:finalFrames===5}
      },entering)
      await action()
      const result=await sampled
      expect(result.complete).toBe(true)
      return result.samples
    }
    const entering=await record(()=>page.getByRole('button',{name:'Слушать последний выпуск: Проверочный подкаст'}).click(),true)
    const raised=(await banner.boundingBox())!.y
    expect(raised).toBeLessThan(initial-16)
    const leaving=await record(()=>page.getByRole('button',{name:'Закрыть плеер'}).click(),false)
    await expect(page.locator('.mini-player--managed')).toHaveCount(0)
    expect((await banner.boundingBox())!.y).toBeCloseTo(initial,0)
    for (const frames of [entering,leaving]) {
      // A software compositor may skip frames even with extended duration.
      // The next test checks >2 exact intermediate positions for both flows
      // on the actual native clock. Keep all order/alignment/no-overlap
      // assertions on these real-time frames, including the final handoff.
      expect(frames.every(f=>f.panelTop===null||f.bottom<=f.panelTop+1)).toBe(true)
      expect(frames.every(f=>Math.abs(f.x-baseline.x)<=1&&Math.abs(f.width-baseline.width)<=1)).toBe(true)
      const positions=frames.flatMap(f=>f.panelTop===null?[]:[f.panelTop])
      const noticePositions=frames.map(f=>f.y)
      if(frames===entering) {
        expectBoundedEntry(positions)
        expectBoundedEntry(noticePositions)
      } else {
        const monotonic=(values:number[])=>values.flatMap((y,i)=>i===0||y>=values[i-1]!-1
          ?[]:[{before:values[i-1],after:y,frame:i}])
        expect(monotonic(positions)).toEqual([])
        expect(monotonic(noticePositions)).toEqual([])
      }
    }
  })

  test('real managed player hands off its final frame without resetting position and can reopen or reduce motion',async({page})=>{
    await fixture(page)
    await page.goto('/podcasts/1')
    const banner=page.locator('.cookie-banner')
    await expect(banner).toHaveCSS('opacity','1')
    const initial=(await banner.boundingBox())!.y
    const open=page.getByRole('button',{name:'Слушать последний выпуск: Проверочный подкаст'})
    const player=page.locator('.mini-player--managed')
    // Drive the actual owned native animation through its end and watch
    // rendered geometry after releasing fill, not just planned keyframes.
    const entry=await open.evaluate(async button=>{
      ;(button as HTMLButtonElement).click()
      await Promise.resolve()
      const element=document.querySelector<HTMLElement>('.mini-player--managed')!
      const a=[...(element.closest('.floating-panel-root')?.getAnimations()??[]),...element.getAnimations()].find(a=>a.effect instanceof KeyframeEffect&&a.effect.getKeyframes().some(k=>'--player-reveal-progress' in k||k.transform))!
      const duration=Number(a.effect!.getTiming().duration)
      a.pause()
      await a.ready
      const waitFrame=()=>new Promise<void>(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)))
      const frames=[]
      const keyframes=(a.effect as KeyframeEffect).getKeyframes()
      const crest=keyframes.reduce((peak,k)=>Number(k['--player-reveal-progress'])>Number(peak['--player-reveal-progress'])?k:peak).computedOffset
      const fractions=[...new Set([...Array.from({length:21},(_,i)=>i/20),crest])].sort((a,b)=>a-b)
      for(const fraction of fractions) {
        a.currentTime=duration*fraction
        const direct=element.getBoundingClientRect(), directNotice=document.querySelector('.cookie-banner')!.getBoundingClientRect()
        frames.push({fraction,top:direct.top,bannerY:directNotice.y,bannerBottom:directNotice.bottom,opacity:Number(getComputedStyle(element).opacity)})
        await waitFrame()
        const box=element.getBoundingClientRect()
        const notice=document.querySelector('.cookie-banner')!.getBoundingClientRect()
        frames.push({fraction,top:box.top,bannerY:notice.y,bannerBottom:notice.bottom,opacity:Number(getComputedStyle(element).opacity)})
      }
      a.finish()
      for(let i=0;i<5;i++) {
        await waitFrame()
        const box=element.getBoundingClientRect()
        const notice=document.querySelector('.cookie-banner')!.getBoundingClientRect()
        frames.push({fraction:1,top:box.top,bannerY:notice.y,bannerBottom:notice.bottom,opacity:Number(getComputedStyle(element).opacity)})
      }
      return {duration,frames,transform:getComputedStyle(element).transform,opacity:getComputedStyle(element).opacity}
    })
    expect(entry.duration).toBeGreaterThan(320)
    expect(entry.duration).toBeLessThan(1000)
    expect(entry.transform).toBe('none')
    expect(entry.opacity).toBe('1')
    expectBoundedEntry(entry.frames.map(f=>f.top),true)
    expect(Math.abs(entry.frames.find(f=>f.fraction===.9)!.top-entry.frames.at(-1)!.top)).toBeLessThan(.8)
    expectBoundedEntry(entry.frames.map(f=>f.bannerY),true)
    expect(entry.frames.every((f,i)=>f.opacity>=0&&f.opacity<=1&&(!i||f.opacity>=entry.frames[i-1]!.opacity-.01))).toBe(true)
    expect(entry.frames.every(f=>f.bannerBottom<=f.top+1)).toBe(true)
    await expect(player).not.toHaveAttribute('data-player-motion','enter')
    await expect(player).toHaveCSS('opacity','1')
    const settled=(await banner.boundingBox())!.y
    const intermediate=(ys:number[])=>new Set(ys.filter(y=>y>settled+1&&y<initial-1).map(y=>Math.round(y))).size
    expect(intermediate(entry.frames.map(f=>f.bannerY))).toBeGreaterThan(2)

    // Seek the real outgoing player counterpart, then let its own finished
    // hook remove it. Exact sample positions are independent of software RAF
    // cadence, without weakening the original intermediate-position contract.
    const exit=await player.getByRole('button',{name:'Закрыть плеер'}).evaluate(async button=>{
      const element=button.closest<HTMLElement>('.mini-player--managed')!
      ;(button as HTMLButtonElement).click()
      await Promise.resolve()
      const a=[...(element.closest('.floating-panel-root')?.getAnimations()??[]),...element.getAnimations()].find(a=>a.effect instanceof KeyframeEffect&&a.effect.getKeyframes().some(k=>'--player-reveal-progress' in k||k.transform))!
      const duration=Number(a.effect!.getTiming().duration)
      a.pause()
      await a.ready
      const waitFrame=()=>new Promise<void>(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)))
      const frames:{top:number|null;bannerY:number;bannerBottom:number}[]=[]
      const sample=()=>{
        const notice=document.querySelector('.cookie-banner')!.getBoundingClientRect()
        const top=element.isConnected&&Number(getComputedStyle(element).opacity)>.01?element.getBoundingClientRect().top:null
        frames.push({top,bannerY:notice.y,bannerBottom:notice.bottom})
      }
      for(let i=0;i<10;i++) {
        a.currentTime=duration*i/10
        sample()
        await waitFrame()
        sample()
      }
      a.finish()
      for(let i=0;i<5;i++) {await waitFrame();sample()}
      return {duration,frames}
    })
    expect(exit.duration).toBe(320)
    expect(intermediate(exit.frames.map(f=>f.bannerY))).toBeGreaterThan(2)
    const painted=exit.frames.flatMap(f=>f.top===null?[]:[f.top])
    expect(painted.every((y,i)=>i===0||y>=painted[i-1]! - 1)).toBe(true)
    expect(exit.frames.every((f,i)=>i===0||f.bannerY>=exit.frames[i-1]!.bannerY-1)).toBe(true)
    expect(exit.frames.every(f=>f.top===null||f.bannerBottom<=f.top+1)).toBe(true)
    await expect(player).toHaveCount(0)
    await expect.poll(async()=>Math.abs((await banner.boundingBox())!.y-initial)).toBeLessThanOrEqual(1)
    await open.click()
    await expect(player).not.toHaveAttribute('data-player-motion','enter')
    await expect(player).toHaveCSS('transform','none')

    // Close and reopen while the departing node still owns an unfinished
    // exit. An old callback may not remove the new player or its clearance.
    await player.getByRole('button',{name:'Закрыть плеер'}).evaluate(async button=>{
      ;(button as HTMLButtonElement).click()
      await Promise.resolve()
      const old=document.querySelector<HTMLElement>('.mini-player--managed')!
      const exit=[...(old.closest('.floating-panel-root')?.getAnimations()??[]),...old.getAnimations()].find(a=>a.effect instanceof KeyframeEffect&&a.effect.getKeyframes().some(k=>'--player-reveal-progress' in k||k.transform))!
      exit.pause()
      await exit.ready
      exit.currentTime=Number(exit.effect!.getTiming().duration)/2
      const opener=[...document.querySelectorAll<HTMLButtonElement>('button')].find(el=>el.getAttribute('aria-label')==='Слушать последний выпуск: Проверочный подкаст')!
      opener.click()
    })
    await expect(player).toHaveCount(1)
    await expect(player).not.toHaveAttribute('data-player-motion','enter')
    await expect(player).toHaveCSS('transform','none')
    await expect.poll(async()=>Math.abs((await banner.boundingBox())!.y-settled)).toBeLessThanOrEqual(1)

    // Preference changes mid-flight settle both geometry owners instantly.
    await player.getByRole('button',{name:'Закрыть плеер'}).evaluate(el=>(el as HTMLButtonElement).click())
    await page.emulateMedia({reducedMotion:'reduce'})
    await expect(player).toHaveCount(0)
    await open.click()
    await expect(player).toHaveCSS('transform','none')
    await expect(player).not.toHaveAttribute('data-player-motion','enter')
    await expect.poll(async()=>Math.abs((await banner.boundingBox())!.y-settled)).toBeLessThanOrEqual(1)
    await player.getByRole('button',{name:'Закрыть плеер'}).click()
    await expect(player).toHaveCount(0)
    await page.emulateMedia({reducedMotion:'no-preference'})
    // WebKit's media emulation can expose the new query before the
    // computed CSS tokens have caught up. Require both the query and the
    // restored duration before starting a normal-motion entrance.
    // The separate delayed-event test still exercises stale JS notifications.
    await expect.poll(()=>page.locator('.floating-panel-root').evaluate(el=>({
      reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
      duration:getComputedStyle(el).getPropertyValue('--motion-surface-reveal-visual-duration').trim(),
    }))).toEqual({reduced:false,duration:'320ms'})
    const interrupted=await open.evaluate(async button=>{
      const root=document.querySelector<HTMLElement>('.floating-panel-root')!
      // Observe the actual owner before clicking, rather than assuming
      // Vue's mounted transition and WAAPI are ready after one microtask.
      const a=await new Promise<Animation>((resolve,reject)=>{
        const find=()=>{
          const element=root.querySelector<HTMLElement>('.mini-player--managed')
          const animation=[...root.getAnimations(),...(element?.getAnimations()??[])].find(a=>a.effect instanceof KeyframeEffect&&a.effect.getKeyframes().some(k=>'--player-reveal-progress' in k||k.transform))
          if(!animation)return
          observer.disconnect()
          clearTimeout(timer)
          animation.pause()
          resolve(animation)
        }
        const observer=new MutationObserver(find)
        observer.observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:['data-player-motion','data-player-reveal-motion']})
        const timer=window.setTimeout(()=>{
          observer.disconnect()
          reject(new Error('Expected real native player entrance after restoring normal motion'))
        },2000)
        ;(button as HTMLButtonElement).click()
        find()
      })
      await a.ready
      const duration=Number(a.effect!.getTiming().duration)
      a.currentTime=duration/4
      const element=root.querySelector<HTMLElement>('.mini-player--managed')!
      return {duration,owner:element.getAttribute('data-player-motion'),transform:getComputedStyle(element).transform}
    })
    expect(interrupted.duration).toBeGreaterThan(320)
    expect(interrupted.duration).toBeLessThan(1000)
    expect(interrupted.owner).toBe('enter')
    expect(interrupted.transform).not.toBe('none')
    await page.emulateMedia({reducedMotion:'reduce'})
    await expect(player).toHaveCSS('transform','none')
    await expect(player).not.toHaveAttribute('data-player-motion','enter')
    await expect.poll(async()=>Math.abs((await banner.boundingBox())!.y-settled)).toBeLessThanOrEqual(1)
    await player.getByRole('button',{name:'Закрыть плеер'}).click()
    await expect(player).toHaveCount(0)
  })

  test('managed player reads the live motion preference before a delayed media-query change callback', async ({page}) => {
    await page.emulateMedia({reducedMotion:'reduce'})
    // WebKit can update the CSS/media query before dispatching its change event.
    // Hold that notification, but leave the actual browser preference and
    // production animation untouched, to reproduce the observed CI race.
    await page.addInitScript(() => {
      const state=window as Window & { heldMotionChanges?: (()=>void)[]; releaseMotionChanges?: ()=>void }
      const queued: (()=>void)[]=[]
      state.heldMotionChanges=queued
      let holding=true
      const add=MediaQueryList.prototype.addEventListener
      MediaQueryList.prototype.addEventListener=function(type,listener,options) {
        if(type!=='change'||!this.media.includes('prefers-reduced-motion')||!listener) {
          return add.call(this,type,listener,options)
        }
        const wrapped=(event:Event)=>{
          const call=()=>typeof listener==='function'?listener.call(this,event):listener.handleEvent(event)
          if(holding) queued.push(call)
          else call()
        }
        return add.call(this,type,wrapped,options)
      }
      state.releaseMotionChanges=()=>{holding=false;queued.splice(0).forEach(call=>call())}
    })
    await fixture(page)
    await page.goto('/podcasts/1')
    const open=page.getByRole('button',{name:'Слушать последний выпуск: Проверочный подкаст'})
    const player=page.locator('.mini-player--managed')
    await expect(open).toBeVisible()
    await page.emulateMedia({reducedMotion:'no-preference'})
    await expect.poll(()=>page.evaluate(()=>{
      const state=window as Window & {heldMotionChanges?: (()=>void)[]}
      return {reduced:matchMedia('(prefers-reduced-motion: reduce)').matches, held:Boolean(state.heldMotionChanges?.length)}
    })).toEqual({reduced:false,held:true})
    const animation=await open.evaluate(async button=>{
      ;(button as HTMLButtonElement).click()
      await Promise.resolve()
      const el=document.querySelector<HTMLElement>('.mini-player--managed')!
      const a=[...(el.closest('.floating-panel-root')?.getAnimations()??[]),...el.getAnimations()].find(a=>a.effect instanceof KeyframeEffect&&a.effect.getKeyframes().some(k=>'--player-reveal-progress' in k||k.transform))
      if(!a)return null
      a.pause()
      await a.ready
      a.currentTime=Number(a.effect!.getTiming().duration)/4
      return {duration:Number(a.effect!.getTiming().duration),owner:el.getAttribute('data-player-motion')}
    })
    expect(animation?.owner).toBe('enter')
    expect(animation?.duration).toBeGreaterThan(320)
    expect(animation?.duration).toBeLessThan(1000)
    await page.evaluate(()=> (window as Window & {releaseMotionChanges?:()=>void}).releaseMotionChanges!())
    await page.emulateMedia({reducedMotion:'reduce'})
    await expect(player).toHaveCSS('transform','none')
    await expect(player).not.toHaveAttribute('data-player-motion','enter')
    await expect(player).toHaveCSS('opacity','1')
    await player.getByRole('button',{name:'Закрыть плеер'}).click()
    await expect(player).toHaveCount(0)
  })

  test('reader reveal crosses and returns on the native clock, with synchronized notice and calm fullscreen handoff',async({page})=>{
    await page.setViewportSize({width:page.viewportSize()!.width,height:420})
    await fixture(page)
    await page.goto('/paper-materials/newspaper/1')
    const stack=page.locator('.floating-panel-stack')
    const root=page.locator('.floating-panel-root')
    const host=page.locator('#pdf-hotbar-host')
    const banner=page.locator('.cookie-banner')
    await expect(page.getByRole('group',{name:'Режим просмотра'})).toBeVisible()
    await expect(banner).toHaveCSS('opacity','1')
    await page.evaluate(()=>window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'}))
    await expect(stack).not.toHaveClass(/floating-panel-stack--reader-visible/)
    await expect(host).toHaveCSS('opacity','0')
    await expect(root).not.toHaveAttribute('data-reader-reveal-motion','')
    const noticeBaseline=await banner.evaluate(el=>{
      const rect=el.getBoundingClientRect()
      const gap=parseFloat(getComputedStyle(el).getPropertyValue('--space-2'))
      return {top:rect.top,height:rect.height,gap}
    })
    const entry=await page.evaluate(async()=>{
      const root=document.querySelector<HTMLElement>('.floating-panel-root')!
      const el=document.querySelector<HTMLElement>('#pdf-hotbar-host')!
      const notice=document.querySelector<HTMLElement>('.cookie-banner')!
      const find=()=>root.getAnimations().find(a=>a.effect instanceof KeyframeEffect&&a.effect.getKeyframes().some(k=>'--reader-reveal-progress' in k))
      const animation=await new Promise<Animation>(resolve=>{
        const observer=new MutationObserver(()=>{const a=find();if(a){observer.disconnect();a.pause();resolve(a)}})
        observer.observe(root,{attributes:true,attributeFilter:['data-reader-reveal-motion']})
        document.querySelector('[data-pdf-page="1"]')!.scrollIntoView({block:'center',behavior:'instant'})
      })
      await animation.ready
      const duration=Number(animation.effect!.getTiming().duration)
      const keyframes=(animation.effect as KeyframeEffect).getKeyframes()
      const turn=keyframes.reduce((peak,k)=>Number(k['--reader-reveal-progress'])>Number(peak['--reader-reveal-progress'])?k:peak).computedOffset
      const snapshot=()=>{const rect=notice.getBoundingClientRect();return {top:el.getBoundingClientRect().top,y:rect.y,bottom:rect.bottom,opacity:Number(getComputedStyle(el).opacity)}}
      const frame=()=>new Promise<void>(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)))
      const samples=[]
      for(const ratio of [...new Set([...Array.from({length:20},(_,i)=>i/20),turn])].sort((a,b)=>a-b)) {
        animation.currentTime=ratio*duration
        const direct=snapshot()
        await frame()
        samples.push({ratio,direct,painted:snapshot()})
      }
      animation.finish()
      for(let i=0;i<5;i++)await frame()
      return {duration,samples,settled:snapshot(),transform:getComputedStyle(el).transform}
    })
    expect(entry.duration).toBeGreaterThan(320)
    expect(entry.duration).toBeLessThan(1000)
    expect(entry.transform).toBe('none')
    const frames=entry.samples.flatMap(f=>[f.direct,f.painted])
    const final=entry.settled.top
    expect(Math.abs(entry.samples.find(f=>f.ratio===.9)!.direct.top-final)).toBeLessThan(.8)
    const peak=final-Math.min(...frames.map(f=>f.top))
    expect(peak).toBeGreaterThan(2)
    expect(peak).toBeLessThanOrEqual(4.1)
    // The aligned 56px mobile bar can already fit below the menu-safe
    // notice baseline, including its 4px crest. In that case the notice
    // must not move needlessly; otherwise follow the actual clearance floor.
    const expectedNoticeCrest=Math.min(noticeBaseline.top,
      Math.min(...frames.map(f=>f.top))-noticeBaseline.gap-noticeBaseline.height)
    expect(Math.abs(Math.min(...frames.map(f=>f.y))-expectedNoticeCrest)).toBeLessThanOrEqual(1)
    expect(entry.settled.y-Math.min(...frames.map(f=>f.y))).toBeLessThanOrEqual(4.1)
    expect(frames.every((f,i)=>f.opacity>=0&&f.opacity<=1&&(!i||f.opacity>=frames[i-1]!.opacity-.01))).toBe(true)
    expect(frames.every(f=>f.opacity===0||f.bottom<=f.top+1)).toBe(true)
    expect(entry.samples.every(f=>Math.abs(f.direct.top-f.painted.top)<=1&&Math.abs(f.direct.y-f.painted.y)<=1)).toBe(true)
    await expect(root).not.toHaveAttribute('data-reader-reveal-motion','')
    await expect(host).toHaveCSS('opacity','1')

    await page.getByRole('button',{name:'На весь экран'}).click()
    await expect(stack).toHaveClass(/floating-panel-stack--fullscreen/)
    await page.evaluate(()=>{
      const root=document.querySelector('.floating-panel-root')!
      const state={entries:0,observer:new MutationObserver(()=>{if(root.hasAttribute('data-reader-reveal-motion'))state.entries++})}
      state.observer.observe(root,{attributes:true,attributeFilter:['data-reader-reveal-motion']})
      Object.assign(window,{readerFullscreenProbe:state})
    })
    await page.getByRole('button',{name:'Выйти из полноэкранного режима'}).click()
    await expect(stack).not.toHaveClass(/floating-panel-stack--fullscreen/)
    await expect(stack).toHaveClass(/floating-panel-stack--reader-visible/)
    await expect(host).toHaveCSS('transform','none')
    await expect(page.locator('.pdf-fullscreen-veil,.pdf-fullscreen-bar-snapshot')).toHaveCount(0)
    expect(await page.evaluate(()=>{const state=(window as unknown as {readerFullscreenProbe:{entries:number;observer:MutationObserver}}).readerFullscreenProbe;state.observer.disconnect();return state.entries})).toBe(0)
  })

  test('reader reveal retargets from the actual crest on rapid viewport reversal',async({page})=>{
    await page.setViewportSize({width:page.viewportSize()!.width,height:420})
    await fixture(page)
    await page.goto('/paper-materials/newspaper/1')
    const stack=page.locator('.floating-panel-stack')
    const root=page.locator('.floating-panel-root')
    const host=page.locator('#pdf-hotbar-host')
    await expect(page.getByRole('group',{name:'Режим просмотра'})).toBeVisible()
    await page.evaluate(()=>window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'}))
    await expect(stack).not.toHaveClass(/floating-panel-stack--reader-visible/)
    await expect(host).toHaveCSS('opacity','0')
    await expect(root).not.toHaveAttribute('data-reader-reveal-motion','')
    const trace=await page.evaluate(async()=>{
      const root=document.querySelector<HTMLElement>('.floating-panel-root')!
      const el=document.querySelector<HTMLElement>('#pdf-hotbar-host')!
      const notice=document.querySelector<HTMLElement>('.cookie-banner')!
      const find=()=>root.getAnimations().find(a=>a.effect instanceof KeyframeEffect&&a.effect.getKeyframes().some(k=>'--reader-reveal-progress' in k))
      const enter=()=>document.querySelector('[data-pdf-page="1"]')!.scrollIntoView({block:'center',behavior:'instant'})
      const leave=()=>window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'})
      const next=async(action:()=>void,previous?:Animation)=>{
        const animation=await new Promise<Animation>(resolve=>{
          const observer=new MutationObserver(()=>{const a=find();if(a&&a!==previous){observer.disconnect();a.pause();resolve(a)}})
          observer.observe(root,{attributes:true,attributeFilter:['data-reader-reveal-motion']})
          action()
        })
        await animation.ready
        return animation
      }
      const top=()=>el.getBoundingClientRect().top
      const first=await next(enter)
      const keyframes=(first.effect as KeyframeEffect).getKeyframes()
      const crestOffset=keyframes.reduce((peak,k)=>Number(k['--reader-reveal-progress'])>Number(peak['--reader-reveal-progress'])?k:peak).computedOffset
      first.currentTime=Number(first.effect!.getTiming().duration)*crestOffset
      const crest=top()
      const exit=await next(leave,first)
      exit.currentTime=0
      const exitStart=top()
      exit.currentTime=Number(exit.effect!.getTiming().duration)/2
      const half=top()
      const reopen=await next(enter,exit)
      reopen.currentTime=0
      const reopenStart=top()
      const clear=notice.getBoundingClientRect().bottom<=top()+1
      reopen.finish()
      return {crest,exitStart,half,reopenStart,clear}
    })
    expect(Math.abs(trace.exitStart-trace.crest)).toBeLessThanOrEqual(1)
    expect(Math.abs(trace.reopenStart-trace.half)).toBeLessThanOrEqual(1)
    expect(trace.clear).toBe(true)
    await expect(host).toHaveCSS('transform','none')
    await expect(host).toHaveCSS('opacity','1')
    await expect(root).not.toHaveAttribute('data-reader-reveal-motion','')
  })

  test('notice clears both actually painted panels while the reader joins and leaves a playing podcast',async({page})=>{
    await page.setViewportSize({width:page.viewportSize()!.width,height:420})
    await fixture(page)
    await page.goto('/podcasts/1')
    await page.getByRole('button',{name:'Слушать последний выпуск: Проверочный подкаст'}).click()
    const stack=page.locator('.floating-panel-stack')
    const root=page.locator('.floating-panel-root')
    const host=page.locator('#pdf-hotbar-host')
    await expect(root).not.toHaveAttribute('data-player-reveal-motion','')
    await navigate(page,'На бумаге')
    await page.getByRole('link',{name:/Проверочный выпуск/}).click()
    await expect(page.getByRole('group',{name:'Режим просмотра'})).toBeVisible()
    await page.evaluate(()=>window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'}))
    await expect(stack).not.toHaveClass(/floating-panel-stack--reader-visible/)
    await expect(host).toHaveCSS('opacity','0')
    await expect(root).not.toHaveAttribute('data-reader-reveal-motion','')
    const frames=await page.evaluate(async()=>{
      const root=document.querySelector<HTMLElement>('.floating-panel-root')!
      const el=document.querySelector<HTMLElement>('#pdf-hotbar-host')!
      const player=document.querySelector<HTMLElement>('.mini-player--managed')!
      const notice=document.querySelector<HTMLElement>('.cookie-banner')!
      const state=document.querySelector<HTMLElement>('.floating-panel-stack')!
      const snapshot=()=>{const rect=notice.getBoundingClientRect();return {
        bottom:rect.bottom,player:player.getBoundingClientRect().top,
        reader:Number(getComputedStyle(el).opacity)>.01?el.getBoundingClientRect().top:null,
        opacity:Number(getComputedStyle(el).opacity),
      }}
      const frame=()=>new Promise<void>(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)))
      async function record(entering:boolean) {
        const samples=[]
        if(entering)document.querySelector('[data-pdf-page="1"]')!.scrollIntoView({block:'center',behavior:'instant'})
        else window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'})
        const start=performance.now()
        let stable=0
        while(performance.now()-start<5000) {
          await frame()
          const value=snapshot()
          samples.push(value)
          const complete=state.classList.contains('floating-panel-stack--reader-visible')===entering&&!root.hasAttribute('data-reader-reveal-motion')&&value.opacity===(entering?1:0)
          stable=complete?stable+1:0
          if(stable>=5)break
        }
        return {samples,complete:stable>=5}
      }
      return {entry:await record(true),exit:await record(false)}
    })
    for(const result of [frames.entry,frames.exit]){
      expect(result.complete).toBe(true)
      expect(result.samples.filter(f=>f.bottom>f.player+1||(f.reader!==null&&f.bottom>f.reader+1))).toEqual([])
    }
  })

  test('two native reveal clocks share the notice floor when both panels enter together',async({page})=>{
    await fixture(page)
    await page.goto('/podcasts/1')
    const root=page.locator('.floating-panel-root')
    const open=page.getByRole('button',{name:'Слушать последний выпуск: Проверочный подкаст'})
    await open.evaluate(async button=>{
      ;(button as HTMLButtonElement).click()
      await Promise.resolve()
      const root=document.querySelector<HTMLElement>('.floating-panel-root')!
      const player=root.getAnimations().find(a=>a.effect instanceof KeyframeEffect&&a.effect.getKeyframes().some(k=>'--player-reveal-progress' in k))!
      player.pause()
      await player.ready
      player.currentTime=0
      const observer=new MutationObserver(()=>{
        const reader=root.getAnimations().find(a=>a.effect instanceof KeyframeEffect&&a.effect.getKeyframes().some(k=>'--reader-reveal-progress' in k))
        if(reader){reader.pause();observer.disconnect()}
      })
      observer.observe(root,{attributes:true,attributeFilter:['data-reader-reveal-motion']})
    })
    await navigate(page,'На бумаге')
    await page.getByRole('link',{name:/Проверочный выпуск/}).click()
    await expect(page.getByRole('group',{name:'Режим просмотра'})).toBeVisible()
    await page.locator('.pdf-reader__toolbar').scrollIntoViewIfNeeded()
    await expect(root).toHaveAttribute('data-reader-reveal-motion','')
    await expect(root).toHaveAttribute('data-player-reveal-motion','')
    const settled=await page.evaluate(async()=>{
      const root=document.querySelector<HTMLElement>('.floating-panel-root')!
      const player=root.querySelector<HTMLElement>('.mini-player--managed')!
      const reader=root.querySelector<HTMLElement>('#pdf-hotbar-host')!
      const notice=root.querySelector<HTMLElement>('.cookie-banner')!
      const find=(prop:string)=>root.getAnimations().find(a=>a.effect instanceof KeyframeEffect&&a.effect.getKeyframes().some(k=>prop in k))!
      const clocks=[find('--player-reveal-progress'),find('--reader-reveal-progress')]
      await Promise.all(clocks.map(a=>a.ready))
      const stack=root.querySelector<HTMLElement>('.floating-panel-stack')!
      const frame=()=>new Promise<void>(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)))
      const start=performance.now()
      while(stack.getAnimations({subtree:true}).some(a=>a.playState==='running')&&performance.now()-start<2000)await frame()
      const snapshot=()=>{const bottom=notice.getBoundingClientRect().bottom
        return {bottom,player:player.getBoundingClientRect().top,reader:reader.getBoundingClientRect().top}
      }
      const samples=[]
      const keyframes=(clocks[0]!.effect as KeyframeEffect).getKeyframes()
      const crest=keyframes.reduce((peak,k)=>Number(k['--player-reveal-progress'])>Number(peak['--player-reveal-progress'])?k:peak).computedOffset
      for(const ratio of [...new Set([0,.15,.3,.5,.7,crest,.9,1])].sort((a,b)=>a-b)) {
        for(const clock of clocks)clock.currentTime=Number(clock.effect!.getTiming().duration)*ratio
        const direct=snapshot()
        await frame()
        samples.push(direct,snapshot())
      }
      clocks.forEach(a=>a.finish())
      for(let i=0;i<5;i++)await frame()
      return {samples,final:snapshot()}
    })
    expect(settled.samples.every(f=>f.bottom<=Math.min(f.player,f.reader)+1)).toBe(true)
    expect(settled.samples.some(f=>f.player<settled.final.player-2)).toBe(true)
    await expect(root).not.toHaveAttribute('data-reader-reveal-motion','')
    await expect(root).not.toHaveAttribute('data-player-reveal-motion','')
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
      const reader=stack.querySelector('#pdf-hotbar-host')!.getBoundingClientRect()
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

test('stack hover, hover reversal and exchange have restrained real spring crests',async({page},testInfo)=>{
    test.skip(testInfo.project.name!=='desktop','Touch exchange is exercised by the native tap test.')
    await page.addInitScript(()=>localStorage.removeItem('megabyte-cookie-notice-v1'))
    await fixture(page)
    await page.goto('/podcasts/1')
    await page.getByRole('button',{name:'Слушать последний выпуск: Проверочный подкаст'}).click()
    await navigate(page,'На бумаге')
    await page.getByRole('link',{name:/Проверочный выпуск/}).click()
    await expect(page.getByRole('group',{name:'Режим просмотра'})).toBeVisible()
    await page.locator('.pdf-reader__toolbar').scrollIntoViewIfNeeded()
    const shell=page.locator('.floating-panel-stack')
    await expect(shell).toHaveClass(/floating-panel-stack--shared/)
    await expect.poll(()=>shell.evaluate(el=>el.getAnimations({subtree:true}).filter(a=>a.playState==='running').length)).toBe(0)
    await expect(page.locator('.cookie-banner')).toHaveCSS('opacity','1')
    const painted=await shell.evaluate(async host=>{
      const button=host.querySelector<HTMLButtonElement>('.floating-panel-stack__switch')!
      const player=host.querySelector<HTMLElement>('.mini-player--managed')!
      const reader=host.querySelector<HTMLElement>('#pdf-hotbar-host')!
      const notice=document.querySelector<HTMLElement>('.cookie-banner')!
      const frame=()=>new Promise<void>(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)))
      const violations:number[]=[]
      async function record(action:()=>void) {
        action()
        const start=performance.now()
        let stable=0
        while(performance.now()-start<3000){
          await frame()
          const bottom=notice.getBoundingClientRect().bottom
          const top=Math.min(player.getBoundingClientRect().top,reader.getBoundingClientRect().top)
          if(bottom>top+1)violations.push(bottom-top)
          const moving=host.getAnimations({subtree:true}).some(a=>a.playState==='running')
          stable=moving?0:stable+1
          if(stable>=3)break
        }
      }
      await record(()=>button.dispatchEvent(new PointerEvent('pointerenter',{pointerType:'mouse'})))
      await record(()=>button.dispatchEvent(new PointerEvent('pointerleave',{pointerType:'mouse'})))
      await record(()=>button.click())
      await record(()=>button.click())
      return violations
    })
    expect(painted).toEqual([])
    const trace=await shell.evaluate(async host=>{
      const card=host.querySelector<HTMLElement>('.floating-panel-stack__player')!
      const button=host.querySelector<HTMLButtonElement>('.floating-panel-stack__switch')!
      const shift=()=>new DOMMatrixReadOnly(getComputedStyle(card).transform).m42
      const scale=()=>new DOMMatrixReadOnly(getComputedStyle(card).transform).m11
      const frame=()=>new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()))
      const find=()=>card.getAnimations().find(a=>(a as CSSTransition).transitionProperty==='transform')
      async function start(action:()=>void,previous?:Animation){
        const before=shift()
        action()
        let next:Animation|undefined
        for(let i=0;i<25;i++){
          await Promise.resolve()
          void getComputedStyle(card).transform
          const a=find()
          if(a&&a!==previous){next=a;break}
          await frame()
        }
        if(!next)throw new Error('No native stack transform transition')
        next.pause();await next.ready
        next.currentTime=0
        return {before,animation:next,first:shift()}
      }
      function sample(a:Animation) {
        const duration=Number(a.effect!.getTiming().duration)
        const ys:number[]=[],scales:number[]=[]
        for(let i=0;i<=40;i++) {
          a.currentTime=duration*i/40
          ys.push(shift());scales.push(scale())
        }
        return {duration,ys,scales,width:card.offsetWidth,height:card.offsetHeight}
      }
      const hover=await start(()=>button.dispatchEvent(new PointerEvent('pointerenter',{pointerType:'mouse'})))
      const entry=sample(hover.animation)
      // Reverse from the moving crest, not a fully landed card. A native
      // transition's first frame must equal the interrupted painted matrix.
      const crest=entry.ys.indexOf(Math.min(...entry.ys))
      hover.animation.currentTime=entry.duration*crest/40
      const exit=await start(()=>button.dispatchEvent(new PointerEvent('pointerleave',{pointerType:'mouse'})),hover.animation)
      const leave=sample(exit.animation)
      exit.animation.finish();await frame()
      const swap=await start(()=>button.click(),exit.animation)
      const exchange=sample(swap.animation)
      swap.animation.finish();await frame()
      return {entry,leave,exchange,interruption:{before:exit.before,first:exit.first},settled:shift(),front:host.getAttribute('data-front')}
    })
    for(const [name,value,direction] of [['hover',trace.entry,-1],['leave',trace.leave,1],['exchange',trace.exchange,1]] as const) {
      const settled=value.ys.at(-1)!
      const shiftCrest=direction===-1?settled-Math.min(...value.ys):Math.max(...value.ys)-settled
      // Exchange changes scale much more than translation; measure the
      // actual far edge's excursion, not only the matrix's y component.
      const scaleCrest=name==='exchange'?(value.scales.at(-1)!-Math.min(...value.scales))*value.width/2:0
      const crest=Math.max(shiftCrest,scaleCrest)
      expect(crest,name).toBeGreaterThan(.35)
      expect(crest,name).toBeLessThanOrEqual(4.1)
      expect(Math.abs(value.ys.at(-4)!-settled),name).toBeLessThan(.5)
    }
    expect(Math.abs(trace.interruption.before-trace.interruption.first)).toBeLessThanOrEqual(1)
    expect(trace.front).toBe('reader')
    expect(trace.settled).toBeCloseTo(0,1)
})
