import {expect, test, type Locator, type Page} from '@playwright/test'

const older = 'Гуманитарно! Очень длинное название проверочного выпуска, позволяющее проверять переполнение карточки'
const newer = 'Гуманитарно! Следующий выпуск'
const seriesTitle = 'Гуманитарно! Длинное название серии, проверяющее переполнение'
const firstAudio = 'https://mbradio.ru/fixture-player-layout-one.wav'
const secondAudio = 'https://mbradio.ru/fixture-player-layout-two.wav'

// Deterministic local silence, loaded by the actual HTMLAudioElement.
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

async function setup(page: Page) {
  const series = {id: 1, title: seriesTitle, description: 'Проверка', episodes_count: 2, series: [
    {id: 2, title: newer, releaseDate: '2026-12-02', source: secondAudio},
    {id: 1, title: older, releaseDate: '2026-12-01', source: firstAudio},
  ]}
  await page.route('https://mbradio.ru/api/**', route => {
    const path = new URL(route.request().url()).pathname
    return route.fulfill({json: path === '/api/podcasts/1' ? series : {count:0, results:[], next:null},
      headers: {'Access-Control-Allow-Origin': '*'}})
  })
  let releaseFirst!: () => void
  const delayedFirst = new Promise<void>(resolve => {releaseFirst=resolve})
  let failSecond = true
  const audio = silentAudio()
  await page.route(firstAudio, async route => {
    await delayedFirst
    return route.fulfill({body:audio,contentType:'audio/wav',headers:{'Access-Control-Allow-Origin':'*'}})
  })
  await page.route(secondAudio, route => failSecond ? route.abort() :
    route.fulfill({body:audio,contentType:'audio/wav',headers:{'Access-Control-Allow-Origin':'*'}}))
  await page.goto('/podcasts/1')
  return {releaseFirst, allowSecond:()=>{failSecond=false}}
}

async function settled(player: Locator) {
  await expect(player).toHaveCSS('transform','none')
  await expect(player).toHaveCSS('opacity','1')
  await expect(player).not.toHaveAttribute('data-player-motion','enter')
}

async function geometry(player: Locator) {
  return player.evaluate(el => {
    const panel=el.getBoundingClientRect(), style=getComputedStyle(el)
    const selectors=['.mini-player__toggle','.mini-player__next','.mini-player__timeline','.mini-player__close']
    const rects=selectors.map(selector=>{
      const r=el.querySelector(selector)!.getBoundingClientRect()
      return {x:r.x-panel.x,y:r.y-panel.y,width:r.width,height:r.height}
    })
    const copy=el.querySelector('.mini-player__copy')!.getBoundingClientRect()
    const shell=el.closest('.site-shell')!
    return {width:panel.width,height:panel.height,rects,
      copyMid:copy.top+copy.height/2-panel.top,
      paddingX:parseFloat(style.paddingInlineStart),paddingY:parseFloat(style.paddingBlockStart),
      gapX:parseFloat(style.columnGap),gapY:parseFloat(style.rowGap),
      reserved:parseFloat(getComputedStyle(shell).paddingBlockEnd),
      needed:innerHeight-panel.top+parseFloat(style.getPropertyValue('--space-2')),
      horizontalOverflow:document.documentElement.scrollWidth>document.documentElement.clientWidth+1}
  })
}
type Geometry=Awaited<ReturnType<typeof geometry>>

function sameGeometry(before:Geometry,after:Geometry) {
  expect(after.width).toBeCloseTo(before.width,0)
  expect(after.height).toBeCloseTo(before.height,0)
  for(const [i,rect] of before.rects.entries()){
    for(const key of ['x','y','width','height'] as const)expect(after.rects[i]![key]).toBeCloseTo(rect[key],0)
  }
}

async function resize(page: Page, width:number) {
  await page.setViewportSize({width,height:900})
  await expect.poll(()=>page.locator('.floating-panel-stack').evaluate(el=>el.getAnimations().some(a=>a.playState==='running'))).toBe(false)
}

test('player follows the provided panel geometry with stable title, error and playback states',async({page})=>{
  const audio=await setup(page)
  const opener=page.getByRole('button',{name:'Воспроизвести: '+older,exact:true})
  const player=page.locator('.mini-player--managed')
  const toggle=player.locator('.mini-player__toggle')
  const next=player.getByRole('button',{name:'Следующий выпуск',exact:true})
  const close=player.getByRole('button',{name:'Закрыть плеер'})
  const copy=player.locator('.mini-player__copy')
  await opener.focus()
  await opener.press('Enter')
  await expect(toggle).toHaveAttribute('aria-label','Отменить загрузку: '+older)
  await settled(player)
  await page.evaluate(()=>document.fonts.ready)
  await expect(copy.locator('.mini-player__title')).toHaveText(older)
  await expect(copy.locator('.mini-player__meta')).toHaveText(seriesTitle)
  await expect(copy.locator('.mini-player__status')).toHaveCount(0)
  await expect(player.locator('.mini-player__status')).toHaveClass(/sr-only/)
  await expect(player.locator('.mini-player__status')).toHaveText('Загрузка…')
  const loading=await geometry(player)
  audio.releaseFirst()
  await expect(toggle).toHaveAttribute('aria-label','Пауза: '+older,{timeout:15000})
  await expect(player.locator('.mini-player__status')).toBeEmpty()
  sameGeometry(loading,await geometry(player))
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-label','Воспроизвести: '+older)
  sameGeometry(loading,await geometry(player))
  await expect(next).toBeEnabled()
  await page.mouse.move(0,0)

  await expect.poll(()=>player.evaluate(el=>{
    const probe=document.createElement('span')
    el.append(probe)
    const token=(name:string)=>{probe.style.backgroundColor='var('+name+')';return getComputedStyle(probe).backgroundColor}
    const expected=[token('--surface-accent'),token('--surface-control'),token('--surface-control'),token('--color-surface')]
    probe.remove()
    const actual=[
      getComputedStyle(el.querySelector('.mini-player__toggle')!,'::before').backgroundColor,
      getComputedStyle(el.querySelector('.mini-player__next')!,'::before').backgroundColor,
      getComputedStyle(el.querySelector('.mini-player__close')!,'::before').backgroundColor,
      getComputedStyle(el).backgroundColor,
    ]
    return actual.every((value,i)=>value===expected[i])
  })).toBe(true)


  const normal=new Map<number,Geometry>()
  for(const width of [320,390,1440]) {
    await resize(page,width)
    const g=await geometry(player)
    normal.set(width,g)
    expect(g.paddingX).toBeGreaterThan(g.gapX)
    expect(g.paddingY).toBeGreaterThan(g.gapY)
    expect(g.horizontalOverflow).toBe(false)
    await expect.poll(async()=>{const layout=await geometry(player);return layout.reserved>=layout.needed-1}).toBe(true)
    const [play,skip,timeline,dismiss]=g.rects
    for(const button of [play!,skip!,dismiss!]) {
      expect(button.width).toBeGreaterThanOrEqual(44)
      expect(button.height).toBeGreaterThanOrEqual(44)
      expect(button.width).toBeCloseTo(button.height,0)
      expect(button.y+button.height/2).toBeCloseTo(g.copyMid,0)
    }
    if(width<=800){
      expect(timeline!.y).toBeGreaterThan(play!.y+play!.height)
      expect(timeline!.x).toBeCloseTo(g.paddingX,0)
      expect(timeline!.width).toBeCloseTo(g.width-2*g.paddingX,0)
    }else{
      expect(timeline!.y+timeline!.height/2).toBeCloseTo(g.copyMid,0)
      expect(g.width).toBeCloseTo(800,0)
      expect(play!.width).toBeCloseTo(48,0)
    }
  }

  await next.click()
  await expect(toggle).toHaveAttribute('aria-label','Повторить воспроизведение: '+newer,{timeout:15000})
  await expect(copy).toHaveText('Нет аудио')
  await expect(copy.locator('.mini-player__title, .mini-player__meta')).toHaveCount(0)
  await expect(copy.locator('.mini-player__error')).toBeVisible()
  await expect(next).toBeDisabled()
  await expect(player.locator('.mini-player__status')).toHaveText('Нет аудио')
  await expect(player.locator('.mini-player__loading-surface')).toHaveCSS('opacity','0')
  for(const width of [320,390,1440]) {
    await resize(page,width)
    const error=await geometry(player)
    sameGeometry(normal.get(width)!,error)
    expect(error.copyMid).toBeCloseTo(error.rects[0]!.y+error.rects[0]!.height/2,0)
  }
  audio.allowSecond()
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-label','Пауза: '+newer,{timeout:15000})
  await expect(copy.locator('.mini-player__title')).toHaveText(newer)
  await expect(copy.locator('.mini-player__meta')).toHaveText(seriesTitle)
  await expect(copy.locator('.mini-player__error')).toHaveCount(0)
  await expect(player.locator('.mini-player__loading-surface')).toHaveCSS('opacity','0')
  sameGeometry(normal.get(1440)!,await geometry(player))
  await test.info().attach('mini-player-ready',{body:await player.screenshot(),contentType:'image/png'})
  await close.focus()
  await close.press('Enter')
  await expect(player).toHaveCount(0)
  await expect(opener).toBeFocused()
})

type FadeResult={duration:number;start:number;middle:number;after:number[]}

/** Observe the actual opacity transition at the loading class handoff. The
 * browser clock can be sparse in software WebKit, so seek its real CSS
 * transition instead of relying on observing an arbitrary wall-clock frame. */
async function armFade(player:Locator,page:Page) {
  await player.evaluate(element=>{
    const surface=element.querySelector<HTMLElement>('.mini-player__loading-surface')!
    const state=window as Window & {playerFade?:Promise<FadeResult>}
    state.playerFade=new Promise((resolve,reject)=>{
      const observer=new MutationObserver(async()=>{
        if(element.classList.contains('mini-player--loading'))return
        clearTimeout(timeout)
        observer.disconnect()
        try {
          void getComputedStyle(surface).opacity
          const a=surface.getAnimations().find(a=>(a as CSSTransition).transitionProperty==='opacity')
          if(!a)throw new Error('No background opacity transition')
          a.pause()
          await a.ready
          const duration=Number(a.effect!.getTiming().duration)
          a.currentTime=0
          const start=Number(getComputedStyle(surface).opacity)
          a.currentTime=duration/2
          const middle=Number(getComputedStyle(surface).opacity)
          a.finish()
          const after=[]
          for(let i=0;i<5;i++){
            await new Promise<void>(r=>requestAnimationFrame(()=>r()))
            after.push(Number(getComputedStyle(surface).opacity))
          }
          resolve({duration,start,middle,after})
        } catch(error) {reject(error)}
      })
      const timeout=setTimeout(()=>{observer.disconnect();reject(new Error('Loading did not settle'))},10000)
      observer.observe(element,{attributes:true,attributeFilter:['class']})
    })
  })
  return ()=>page.evaluate(()=>{
    const state=window as Window & {playerFade?:Promise<FadeResult>}
    const result=state.playerFade!
    delete state.playerFade
    return result
  })
}

function assertFade(result:FadeResult) {
  expect(result.duration).toBe(180)
  expect(result.start).toBeCloseTo(1,1)
  expect(result.middle).toBeGreaterThan(0)
  expect(result.middle).toBeLessThan(1)
  expect(result.after.every(value=>value===0)).toBe(true)
}

test('real delayed media paints a whole-panel shimmer and settles on cancel, retry and reduced motion',async({page})=>{
  const audio=await setup(page)
  const opener=page.getByRole('button',{name:'Воспроизвести: '+older,exact:true})
  const player=page.locator('.mini-player--managed')
  const toggle=player.locator('.mini-player__toggle')
  const surface=player.locator('.mini-player__loading-surface')
  try {
    await opener.click()
    await expect(toggle).toHaveAttribute('aria-label','Отменить загрузку: '+older)
    await settled(player)
    await expect(surface).toHaveCSS('opacity','1')
    await expect(surface).toHaveAttribute('aria-hidden','true')
    await expect(player.locator('.mini-player__status')).toHaveText('Загрузка…')
    await expect(player.locator('.mini-player__copy')).not.toContainText('Загрузка')
    await expect.poll(()=>surface.evaluate(el=>getComputedStyle(el,'::before').animationPlayState)).toBe('running')
    const paint=await surface.evaluate(el=>{
      const r=el.getBoundingClientRect(),p=el.parentElement!.getBoundingClientRect()
      const pseudo=getComputedStyle(el,'::before')
      return {delta:[r.x-p.x,r.y-p.y,r.width-p.width,r.height-p.height],gradient:pseudo.backgroundImage,
        duration:pseudo.animationDuration,name:pseudo.animationName,pointer:getComputedStyle(el).pointerEvents}
    })
    expect(paint.delta.every(value=>Math.abs(value)<1)).toBe(true)
    expect(paint.gradient).toContain('linear-gradient')
    expect(paint.duration).toBe('1.5s')
    expect(paint.name).toBe('editorial-shimmer')
    expect(paint.pointer).toBe('none')
    await test.info().attach('mini-player-loading',{body:await player.screenshot(),contentType:'image/png'})
    const loading=await geometry(player)

    const canceled=await armFade(player,page)
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-label','Воспроизвести: '+older)
    assertFade(await canceled())
    await expect(surface).toHaveCSS('opacity','0')
    await expect.poll(()=>surface.evaluate(el=>getComputedStyle(el,'::before').animationPlayState)).toBe('paused')
    await expect(player.locator('.mini-player__status')).toBeEmpty()
    sameGeometry(loading,await geometry(player))

    // Repeat the same real audio request before releasing its response.
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-label','Отменить загрузку: '+older)
    await expect(surface).toHaveCSS('opacity','1')
    await page.emulateMedia({reducedMotion:'reduce'})
    await expect(surface).toHaveCSS('opacity','1')
    await expect.poll(()=>surface.evaluate(el=>getComputedStyle(el,'::before').animationName)).toBe('none')
    await expect(surface).toHaveCSS('transition-duration','0s')
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-label','Воспроизвести: '+older)
    await expect(surface).toHaveCSS('opacity','0')
    sameGeometry(loading,await geometry(player))

    await page.emulateMedia({reducedMotion:'no-preference'})
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-label','Отменить загрузку: '+older)
    await expect(surface).toHaveCSS('opacity','1')
    const succeeded=await armFade(player,page)
    audio.releaseFirst()
    await expect(toggle).toHaveAttribute('aria-label','Пауза: '+older,{timeout:15000})
    assertFade(await succeeded())
    await expect(surface).toHaveCSS('opacity','0')
    await expect.poll(()=>surface.evaluate(el=>getComputedStyle(el,'::before').animationPlayState)).toBe('paused')
    await expect(player.locator('.mini-player__status')).toBeEmpty()
    sameGeometry(loading,await geometry(player))
  } finally {
    audio.releaseFirst()
  }
})
