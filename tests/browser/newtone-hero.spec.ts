import {expect, test, type Page} from '@playwright/test'
import {readFileSync} from 'node:fs'

const image = readFileSync(new URL('../../public/favicon-96x96.png', import.meta.url))
const cors = {'Access-Control-Allow-Origin': '*'}
const modelRequests = (requests: string[]) => requests.filter(value => {
  const url = new URL(value)
  return url.pathname.endsWith('.glb') && !url.searchParams.has('import')
})
const cover = (id: number) => `https://storage.yandexcloud.net/megabyte-media/pdf_covers/test-newtone-${id}.png`
const issues = Array.from({length: 36}, (_, i) => ({
  id: 100 - i, title: `NewTone ${100 - i}`, date:'2025-01-01', cover: cover(100 - i), type:'newton',
}))
const future = {...issues[0], id: 101, title: 'Future issue', date:'2099-01-01', cover:cover(101)}

async function fixture(page: Page, options: {failOriginal?: boolean; delay?: number} = {}) {
  const requests: string[] = []
  page.on('request', request => requests.push(request.url()))
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (url.hostname === '127.0.0.1') return route.continue()
    if (url.pathname === '/_next/image') return route.fulfill({contentType:'image/svg+xml',
      body:'<svg xmlns="http://www.w3.org/2000/svg" width="430" height="540" viewBox="0 0 430 540"><rect width="430" height="540" fill="#ddd"/></svg>'})
    if (url.hostname === 'storage.yandexcloud.net') {
      if (options.failOriginal) return route.fulfill({status:403})
      return route.fulfill({body:image,contentType:'image/png',headers:cors})
    }
    let json: unknown = {count:0,results:[],next:null}
    if (url.pathname === '/api/papers/newton/') {
      if (options.delay) await new Promise(resolve => setTimeout(resolve, options.delay))
      const results = [future,...issues]
      const offset=Number(url.searchParams.get('offset')) || 0
      // Server page limit may be less than the requested 100.
      const limit=Math.min(13, Number(url.searchParams.get('limit')) || 13)
      json={count:results.length,results:results.slice(offset,offset+limit),
        next:offset+limit<results.length ? `http://mbradio.ru/api/papers/newton/?offset=${offset+limit}`:null}
    } else if (url.pathname.startsWith('/api/papers/')) {
      const match = issues.find(issue => url.pathname === '/api/papers/' + issue.id)
      if (match) json = match
    }
    if (url.pathname.startsWith('/api/')) return route.fulfill({json,headers:cors})
    return route.abort()
  })
  return requests
}

async function disableWebGL(page: Page) {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    // @ts-expect-error Forward the other overloaded signatures unchanged.
    HTMLCanvasElement.prototype.getContext = function(type: string, ...args: unknown[]) {
      if (type === 'webgl2' || type === 'webgl' || type === 'experimental-webgl') return null
      return Reflect.apply(original, this, [type,...args])
    }
  })
}

test('NewTone latest issue remains independent of the exact 5/4/2 archive grid', async ({page}) => {
  await disableWebGL(page)
  const requests = await fixture(page)
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.setViewportSize({width:1440,height:900})
  await page.goto('/')
  const section=page.locator('#magazine')
  const model=section.locator('.newtone-model')
  const link=model.getByRole('link',{name:'Читать выпуск — NewTone 100'})
  await expect(link).toHaveAttribute('href','/paper-materials/newtone/100')
  await expect(section.getByRole('link',{name:'Все выпуски'})).toHaveAttribute('href','/paper-materials/newtone')
  await expect(section.getByRole('heading',{name:'NEWTONE',exact:true})).toHaveCSS('font-size','64px')
  expect(modelRequests(requests)).toEqual([])
  expect(requests).not.toContain(cover(100))
  const grid=section.locator('#newtone-home-archive-list')
  const cards=grid.locator('.editorial-card')
  const pager=section.getByRole('navigation',{name:'Пагинация — Другие выпуски NewTone'})
  for (const [width, count] of [[1440,5],[1200,5],[1199,4],[768,4],[767,2],[390,2],[320,2]] as const) {
    await page.setViewportSize({width,height:900})
    await expect(cards).toHaveCount(count)
    await expect.poll(() => grid.evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(count)
    await expect(cards.first()).toHaveAttribute('href','/paper-materials/newtone/99')
    await expect(cards.last()).toHaveAttribute('href','/paper-materials/newtone/'+(100-count))
    await expect(cards.first().locator('.editorial-meta')).toContainText('2025')
    await grid.scrollIntoViewIfNeeded()
    await expect(cards.first().locator('img')).toHaveClass(/decoded-image--ready/)
    // A previous desktop caption measurement must not set an implicit min
    // track and make a portrait cover overflow after resizing down to phone.
    await expect.poll(() => cards.evaluateAll(elements => Math.max(...elements.map(el => {
      const card=el.getBoundingClientRect()
      const img=el.querySelector('img')!.getBoundingClientRect()
      const copy=el.querySelector('.editorial-card__copy')!.getBoundingClientRect()
      return Math.max(img.right-card.right, card.left-img.left, Math.abs(copy.left-img.left),Math.abs(copy.width-img.width))
    })))).toBeLessThan(1.1)
    await expect(link).toBeAttached()
    const layout = await section.evaluate(el => {
      const row = el.firstElementChild!
      const copy = row.firstElementChild!.getBoundingClientRect()
      const art = row.lastElementChild!.getBoundingClientRect()
      const bounds = row.getBoundingClientRect()
      const gap = parseFloat(getComputedStyle(row).columnGap)
      const home = el.closest('.editorial-home--front')!
      const print = el.closest('.print-grid')!
      return {copyLeft: copy.left - bounds.left, artRight: bounds.right - art.right,
        trackPlusGap: (bounds.width + gap) / 12,
        copyTop:copy.top, copyBottom:copy.bottom, artTop:art.top, artBottom:art.bottom,
        sectionGap: parseFloat(getComputedStyle(home).rowGap),
        headingGap: parseFloat(getComputedStyle(home).getPropertyValue('--heading-gap')),
        printGap: parseFloat(getComputedStyle(print).rowGap)}
    })
    if (width >= 1200) {
      expect(layout.copyLeft).toBeCloseTo(layout.trackPlusGap, 0)
      expect(layout.artRight).toBeCloseTo(layout.trackPlusGap, 0)
    } else {
      expect(layout.copyLeft).toBeCloseTo(0, 0)
      expect(layout.artRight).toBeCloseTo(0, 0)
    }
    if (width < 768) expect(layout.artBottom).toBeLessThan(layout.copyTop)
    else expect(layout.artTop).toBeLessThan(layout.copyBottom)
    const center = await section.evaluate(el => {
      const button = [...el.querySelectorAll('a')].find(link=>link.textContent?.trim()==='Все выпуски')!
      const a = el.getBoundingClientRect(), b = button.getBoundingClientRect()
      return Math.abs(a.left+a.width/2-b.left-b.width/2)
    })
    expect(center).toBeLessThan(1)
    expect(layout.sectionGap).toBeGreaterThan(layout.headingGap * 2)
    expect(layout.printGap).toBe(layout.sectionGap)
    const rows = await cards.evaluateAll(elements => elements.map(el => el.getBoundingClientRect().top))
    expect(new Set(rows.map(Math.round)).size).toBe(1)
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  }
  await page.setViewportSize({width:1440,height:900})
  await expect(cards).toHaveCount(5)
  await expect(pager.getByRole('button',{name:'Страница 3'})).toBeVisible()
  await expect(pager.getByRole('button',{name:'Страница 7'})).toBeVisible()
  const original=await model.elementHandle()
  await pager.getByRole('button',{name:'Страница 2'}).click()
  await expect(cards.first()).toHaveAttribute('href','/paper-materials/newtone/94')
  await expect(cards.last()).toHaveAttribute('href','/paper-materials/newtone/90')
  expect(await original!.evaluate(el => el===document.querySelector('.newtone-model'))).toBe(true)
  await expect(link).toHaveAttribute('href','/paper-materials/newtone/100')
  expect(requests.filter(url=>url.includes('/api/papers/newton/')).length).toBe(3)
  expect(requests.filter(url=>url.includes('.pdf'))).toEqual([])
  await pager.getByRole('button',{name:'Страница 7'}).click()
  await expect(cards).toHaveCount(5)
  await expect(cards.last()).toHaveAttribute('href','/paper-materials/newtone/65')
  await cards.last().click()
  await expect(page).toHaveURL(/\/paper-materials\/newtone\/65$/)
})

test('unsupported WebGL keeps an optimized, clickable cover and never downloads the original model texture', async ({page}) => {
  await disableWebGL(page)
  const requests=await fixture(page)
  await page.goto('/')
  const model=page.locator('.newtone-model')
  await model.scrollIntoViewIfNeeded()
  await expect(model).toHaveAttribute('data-model-state','fallback')
  const fallback=model.locator('img')
  await expect(fallback).toHaveAttribute('srcset',/256w.*828w/)
  await expect.poll(()=>fallback.evaluate((el:HTMLImageElement)=>el.naturalWidth)).toBeGreaterThan(0)
  expect(requests).not.toContain(cover(100))
  expect(modelRequests(requests)).toEqual([])
  await model.getByRole('link').click()
  await expect(page).toHaveURL(/\/paper-materials\/newtone\/100$/)
})

test('actual GLB draws, rotates without navigation, restores angle, and survives pagination', async ({page,browserName}, info) => {
  test.setTimeout(60_000)
  // Read only the actual rendered framebuffer, excluding shell/header and
  // fractional page-scroll screenshot differences. This test-only context
  // option does not change model geometry, materials or pointer handling.
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    // @ts-expect-error Forward the other overloaded signatures unchanged.
    HTMLCanvasElement.prototype.getContext = function(type: string, attrs?: Record<string, unknown>) {
      return Reflect.apply(original, this, [type, type === 'webgl2' ? {...attrs, preserveDrawingBuffer:true} : attrs])
    }
  })
  await page.addInitScript(() => {
    const proto=WebGL2RenderingContext.prototype
    const location=proto.getUniformLocation
    const uniform=proto.uniformMatrix4fv
    const names=new WeakMap<WebGLUniformLocation,string>()
    const captured:Record<string,number[]>={}
    Object.defineProperty(window,'__newtoneMatrices',{value:captured})
    proto.getUniformLocation=function(program,name) {
      const result=Reflect.apply(location,this,[program,name]) as WebGLUniformLocation|null
      if(result) names.set(result,name)
      return result
    }
    // @ts-expect-error Forward the other overloaded signatures unchanged.
    proto.uniformMatrix4fv=function(loc:WebGLUniformLocation|null,transpose:boolean,data:Float32List,...rest:unknown[]) {
      const name=loc && names.get(loc)
      if(name && ['projectionMatrix','modelViewMatrix','viewMatrix'].includes(name)) captured[name]=Array.from(data).slice(0,16)
      return Reflect.apply(uniform,this,[loc,transpose,data,...rest])
    }
  })
  const requests=await fixture(page)
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('/')
  const model=page.locator('.newtone-model')
  await expect(model).toHaveAttribute('data-model-state','waiting')
  await model.scrollIntoViewIfNeeded()
  const supported = await page.evaluate(() => {
    const gl=document.createElement('canvas').getContext('webgl2')
    const result=!!gl
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return result
  })
  if (!supported && browserName==='webkit') {
    // Linux WebKit may lack an accelerated WebGL2 context; the real fallback
    // remains functional in that engine. Chromium must exercise the mesh.
    await expect(model).toHaveAttribute('data-model-state','fallback')
    await expect(model.locator('img')).toBeVisible()
    return
  }
  await expect(model).toHaveAttribute('data-model-state','ready',{timeout:30_000})
  const canvas=model.locator('canvas')
  const link=model.getByRole('link')
  await expect(link).toHaveCSS('touch-action','pan-y pinch-zoom')
  const pixels=()=>canvas.evaluate((el:HTMLCanvasElement)=>el.toDataURL())
  const initial=await pixels()
  const bounds = () => canvas.evaluate((el:HTMLCanvasElement) => {
    const gl = el.getContext('webgl2')!
    const width=gl.drawingBufferWidth, height=gl.drawingBufferHeight
    const rgba=new Uint8Array(width*height*4)
    gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,rgba)
    let minX=width,maxX=0,minY=height,maxY=0
    for(let y=0;y<height;y++) for(let x=0;x<width;x++) {
      if(rgba[(y*width+x)*4+3]<128)continue
      minX=Math.min(minX,x); maxX=Math.max(maxX,x)
      minY=Math.min(minY,y); maxY=Math.max(maxY,y)
    }
    const box=el.getBoundingClientRect()
    const scaleX=box.width/width, scaleY=box.height/height
    return {left:minX*scaleX,right:(width-1-maxX)*scaleX,
      bottom:minY*scaleY,top:(height-1-maxY)*scaleY,
      width:(maxX-minX+1)*scaleX,height:(maxY-minY+1)*scaleY,
      stageWidth:box.width,stageHeight:box.height}
  })
  // Check real opaque WebGL pixels, not the transparent canvas dimensions.
  // The fixed desktop lens preserves the enlarged neutral silhouette and
  // a slightly wider rotation envelope; the focal scale never changes.
  if (page.viewportSize()!.width>=1200) {
    const b=await bounds()
    expect(b.stageWidth).toBeCloseTo(512,0)
    expect(b.stageHeight).toBeCloseTo(576,0)
    expect(b.width).toBeGreaterThan(300)
    expect(b.height).toBeGreaterThan(380)
    expect(b.left).toBeLessThan(72)
    const gap=await model.evaluate(el=>el.getBoundingClientRect().left-el.closest('#magazine')!.querySelector('h2')!.parentElement!.getBoundingClientRect().right)
    expect(gap+b.left).toBeLessThan(100)
    await link.focus()
    // Sweeping through extreme pitch and yaw must keep the actual mesh
    // within the canvas. No CSS cropping or overlapping the copy.
    for(const key of ['ArrowUp','ArrowUp','ArrowUp','ArrowUp','ArrowLeft','ArrowLeft','ArrowLeft','ArrowDown','ArrowDown','ArrowDown','ArrowRight','ArrowRight']) {
      await page.keyboard.press(key)
      const pose=await bounds()
      expect(Math.min(pose.left,pose.right,pose.top,pose.bottom)).toBeGreaterThan(2)
    }
    await page.keyboard.press('Home')
    expect(await pixels()).toBe(initial)
    const matrices=()=>page.evaluate(()=>(window as unknown as {__newtoneMatrices:Record<string,number[]>}).__newtoneMatrices)
    const neutral=await matrices()
    expect(neutral.projectionMatrix).toHaveLength(16)
    expect(neutral.modelViewMatrix).toHaveLength(16)
    const sameLens=(m:Record<string,number[]>)=>{
      expect(m.projectionMatrix[0]).toBeCloseTo(neutral.projectionMatrix[0],6)
      expect(m.projectionMatrix[5]).toBeCloseTo(neutral.projectionMatrix[5],6)
      // Supplied GLB mesh origin is exactly centered, so the model-view Z
      // translation is the camera distance and must remain fixed.
      expect(m.modelViewMatrix[14]).toBeCloseTo(neutral.modelViewMatrix[14],6)
    }
    // Relative world-space X rotation between consecutive model-view matrices.
    // The local glTF node transform cancels in R_after * transpose(R_before).
    const relativePitch=(before:number[],after:number[])=>{
      const r21=after[2]*before[1]+after[6]*before[5]+after[10]*before[9]
      const r11=after[1]*before[1]+after[5]*before[5]+after[9]*before[9]
      return Math.atan2(r21,r11)
    }
    await page.keyboard.press('ArrowDown')
    const front=await matrices()
    sameLens(front)
    const frontPitch=relativePitch(neutral.modelViewMatrix,front.modelViewMatrix)
    expect(frontPitch).toBeCloseTo(Math.PI/12,4)
    for(let i=0;i<12;i++){
      await page.keyboard.press('ArrowRight')
      sameLens(await matrices())
    }
    const rear=await matrices()
    await page.keyboard.press('ArrowDown')
    const rearDown=await matrices()
    sameLens(rearDown)
    expect(relativePitch(rear.modelViewMatrix,rearDown.modelViewMatrix)).toBeCloseTo(frontPitch,4)
    for(let i=0;i<7;i++){
      await page.keyboard.press('ArrowUp')
      sameLens(await matrices())
      const pose=await bounds()
      expect(Math.min(pose.left,pose.right,pose.top,pose.bottom)).toBeGreaterThan(2)
    }
    await page.keyboard.press('Home')
    expect(await pixels()).toBe(initial)
  }
  await link.focus()
  await page.keyboard.press('ArrowRight')
  const rotated=await pixels()
  expect(rotated).not.toBe(initial)
  await page.keyboard.press('Home')
  expect(await pixels()).toBe(initial)
  // Actual drag must rotate the one model, not switch releases or follow a link.
  const box=(await canvas.boundingBox())!
  await page.mouse.move(box.x+box.width*.5,box.y+box.height*.5)
  await page.mouse.down()
  await page.mouse.move(box.x+box.width*.75,box.y+box.height*.5,{steps:5})
  await page.mouse.up()
  expect(await pixels()).not.toBe(initial)
  await expect(page).toHaveURL(/\/$/)
  const afterDrag=await pixels()
  const pager=page.getByRole('navigation',{name:'Пагинация — Другие выпуски NewTone'})
  await pager.getByRole('button',{name:'Следующая страница'}).click()
  await expect(pager.locator('[aria-current=page]')).toHaveText('2')
  await canvas.scrollIntoViewIfNeeded()
  expect(await pixels()).toBe(afterDrag)
  expect(modelRequests(requests).length).toBe(1)
  expect(requests.filter(url=>url===cover(100)).length).toBe(1)
  expect(requests.filter(url=>url.includes('.pdf'))).toEqual([])
  if (browserName === 'chromium' && info.project.name === 'mobile') {
    // Native mobile horizontal drag rotates; vertical drag must scroll the
    // document, and the next genuine tap opens exactly the featured issue.
    await canvas.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
    const session=await page.context().newCDPSession(page)
    async function gesture(dx: number, dy: number) {
      const area=(await canvas.boundingBox())!
      const start={x:area.x+area.width/2,y:area.y+area.height/2}
      await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...start,id:1}]})
      for(let i=1;i<=5;i++) await session.send('Input.dispatchTouchEvent',{type:'touchMove',
        touchPoints:[{x:start.x+dx*i/5,y:start.y+dy*i/5,id:1}]})
      await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    }
    try {
      const before=await pixels()
      await gesture(90,0)
      expect(await pixels()).not.toBe(before)
      await expect(page).toHaveURL(/\/$/)
      await page.emulateMedia({reducedMotion:'no-preference'})
      await gesture(-90,0)
      const releaseFrame=await pixels()
      await expect.poll(pixels).not.toBe(releaseFrame)
      await page.emulateMedia({reducedMotion:'reduce'})
      const y=await page.evaluate(()=>scrollY)
      await gesture(0,-110)
      await expect.poll(()=>page.evaluate(()=>scrollY)).toBeGreaterThan(y+12)
    } finally {await session.detach()}
    await canvas.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
    await page.waitForTimeout(600)
    await link.tap()
  } else {
    await link.click()
  }
  await expect(page).toHaveURL(/\/paper-materials\/newtone\/100$/)
})

test('original texture failure falls back to the optimizer without losing the latest issue', async ({page}) => {
  await fixture(page,{failOriginal:true})
  await page.goto('/')
  const model=page.locator('.newtone-model')
  await model.scrollIntoViewIfNeeded()
  await expect(model).toHaveAttribute('data-model-state','fallback',{timeout:25_000})
  await expect(model.getByRole('link')).toHaveAttribute('href','/paper-materials/newtone/100')
  await expect.poll(()=>model.locator('img').evaluate((el:HTMLImageElement)=>el.naturalWidth)).toBeGreaterThan(0)
})

test('NewTone reserves the archive row and right model slot during metadata loading', async ({page}) => {
  await disableWebGL(page)
  await fixture(page,{delay:500})
  await page.goto('/')
  const root=page.locator('#magazine')
  const grid=root.locator('#newtone-home-archive-list')
  const skeleton=grid.locator('.editorial-skeleton')
  const width=page.viewportSize()!.width
  const count=width>=1200?5:width>=768?4:2
  await expect(skeleton).toHaveCount(count)
  const placeholder=root.locator('.newtone-hero__placeholder')
  const before=await placeholder.boundingBox()
  await expect(root.locator('.newtone-model')).toBeAttached()
  const after=await root.locator('.newtone-model').boundingBox()
  expect(after!.width).toBeCloseTo(before!.width,0)
  expect(after!.height).toBeCloseTo(before!.height,0)
  await expect(grid.locator('.editorial-card')).toHaveCount(count)
})

test('NewTone rocks, coasts and returns after inactivity, respecting reduced motion', async ({page,browserName}, info) => {
  test.setTimeout(60_000)
  test.skip(info.project.name !== 'desktop', 'The native mobile coast is tested in the gesture regression.')
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    // @ts-expect-error Forward the other overloaded signatures unchanged.
    HTMLCanvasElement.prototype.getContext = function(type: string, attrs?: Record<string, unknown>) {
      return Reflect.apply(original, this, [type, type === 'webgl2' ? {...attrs, preserveDrawingBuffer:true} : attrs])
    }
  })
  await page.addInitScript(() => {
    // Capture actual renderer matrices, without a synchronous GPU readback.
    // A CI runner can finish the entire weighted response before Playwright
    // returns from mouse.move() plus a PNG export. Start the sampling at the
    // native pointer event instead, retaining distinct rendered frame poses.
    const proto=WebGL2RenderingContext.prototype
    const location=proto.getUniformLocation
    const uniform=proto.uniformMatrix4fv
    const names=new WeakMap<WebGLUniformLocation,string>()
    const trace={enabled:false, generation:0, pose:'', frames:[] as string[]}
    Object.defineProperty(window,'__newtoneDragTrace',{value:trace})
    proto.getUniformLocation=function(program,name) {
      const result=Reflect.apply(location,this,[program,name]) as WebGLUniformLocation|null
      if(result) names.set(result,name)
      return result
    }
    // @ts-expect-error Forward the other overloaded signatures unchanged.
    proto.uniformMatrix4fv=function(loc:WebGLUniformLocation|null,transpose:boolean,data:Float32List,...rest:unknown[]) {
      if(loc && names.get(loc)==='modelViewMatrix') trace.pose=Array.from(data).slice(0,16).join(',')
      return Reflect.apply(uniform,this,[loc,transpose,data,...rest])
    }
    document.addEventListener('pointermove',event=>{
      if(!trace.enabled || event.buttons!==1 || !(event.target instanceof Element) ||
        !event.target.closest('.newtone-model')) return
      const generation=++trace.generation
      trace.frames=[trace.pose]
      let ticks=0
      function sample() {
        if(!trace.enabled || generation!==trace.generation || ++ticks>240) return
        if(trace.pose && trace.pose!==trace.frames.at(-1)) trace.frames.push(trace.pose)
        requestAnimationFrame(sample)
      }
      requestAnimationFrame(sample)
    },{capture:true})
  })
  await fixture(page)
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.goto('/')
  const model=page.locator('.newtone-model')
  await model.scrollIntoViewIfNeeded()
  const supported = await page.evaluate(() => {
    const gl=document.createElement('canvas').getContext('webgl2')
    const result=!!gl
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return result
  })
  if (!supported && browserName==='webkit') {
    await expect(model).toHaveAttribute('data-model-state','fallback')
    return
  }
  await expect(model).toHaveAttribute('data-model-state','ready',{timeout:30_000})
  const canvas=model.locator('canvas')
  const pixels=()=>canvas.evaluate((el:HTMLCanvasElement)=>el.toDataURL())
  const first=await pixels()
  await expect.poll(pixels).not.toBe(first)
  await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}))
  await expect.poll(()=>model.evaluate(el=>el.getBoundingClientRect().top)).toBeGreaterThan(page.viewportSize()!.height)
  await page.waitForTimeout(300)
  const hidden=await pixels()
  await page.waitForTimeout(350)
  expect(await pixels()).toBe(hidden)
  await model.scrollIntoViewIfNeeded()
  await expect.poll(pixels).not.toBe(hidden)

  // A preference change while rocking halts the motion without disabling interaction.
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.waitForTimeout(250)
  const reduced=await pixels()
  await page.waitForTimeout(300)
  expect(await pixels()).toBe(reduced)
  await page.emulateMedia({reducedMotion:'no-preference'})
  await expect.poll(pixels).not.toBe(reduced)

  const box=(await canvas.boundingBox())!
  await page.mouse.move(box.x+box.width*.3,box.y+box.height*.5)
  await page.mouse.down()
  const traceFrames=()=>page.evaluate(()=>(window as unknown as {__newtoneDragTrace:{frames:string[]}}).__newtoneDragTrace.frames)
  await page.evaluate(()=>(window as unknown as {__newtoneDragTrace:{enabled:boolean}}).__newtoneDragTrace.enabled=true)
  await page.mouse.move(box.x+box.width*.45,box.y+box.height*.5,{steps:4})
  // Before the last input, then at least two distinct rendered poses after
  // that same event: a single deferred snap is not a weighted response.
  await expect.poll(async()=>new Set(await traceFrames()).size).toBeGreaterThanOrEqual(3)
  expect((await traceFrames())[0]).not.toBe('')
  await page.evaluate(()=>(window as unknown as {__newtoneDragTrace:{enabled:boolean}}).__newtoneDragTrace.enabled=false)
  await page.waitForTimeout(600)
  const held=await pixels()
  await page.waitForTimeout(3200)
  expect(await pixels()).toBe(held) // No return while the pointer is held.
  // Sample the frame at the actual release event. Exporting a full WebGL
  // framebuffer between mousemove and mouseup can itself exceed the
  // stationary-release threshold in software rendering.
  await canvas.evaluate(el => document.addEventListener('pointerup', () => {
    (el as HTMLCanvasElement).dataset.releaseFrame = (el as HTMLCanvasElement).toDataURL()
  }, {capture:true,once:true}))
  await page.mouse.move(box.x+box.width*.6,box.y+box.height*.5,{steps:2})
  await page.mouse.up()
  const beforeRelease=await canvas.getAttribute('data-release-frame')
  expect(beforeRelease).toBeTruthy()
  // A weighted response may not paint the last input before pointerup,
  // especially on WebKit. It must continue moving after release and land
  // at a pose distinct from both the held frame and the release frame.
  await expect.poll(pixels).not.toBe(beforeRelease)
  await page.waitForTimeout(2200)
  const landed=await pixels()
  expect(landed).not.toBe(held)
  expect(landed).not.toBe(beforeRelease)
  await page.waitForTimeout(350)
  expect(await pixels()).toBe(landed)
  await expect(page).toHaveURL(/\/$/)

  // Compare rendered frames, not a test-only scene angle. At the end of
  // the delayed return, the appearance must be close to the exact neutral
  // pose recorded with reduced motion, then smoothly resume the idle hint.
  const neutralDistance=()=>canvas.evaluate(async (el:HTMLCanvasElement,reference)=>{
    const sample=document.createElement('canvas')
    sample.width=sample.height=96
    const ctx=sample.getContext('2d',{willReadFrequently:true})!
    const img=new Image()
    img.src=reference
    await img.decode()
    ctx.drawImage(img,0,0,96,96)
    const expected=ctx.getImageData(0,0,96,96).data
    ctx.clearRect(0,0,96,96)
    ctx.drawImage(el,0,0,96,96)
    const actual=ctx.getImageData(0,0,96,96).data
    let diff=0
    for(let i=0;i<actual.length;i++) diff+=Math.abs(actual[i]-expected[i])
    return diff/actual.length
  },reduced)
  const rotatedDistance=await neutralDistance()
  expect(rotatedDistance).toBeGreaterThan(2)
  await expect.poll(neutralDistance,{timeout:8500}).toBeLessThan(rotatedDistance*.25)
  const returned=await pixels()
  await expect.poll(pixels).not.toBe(returned)

  // Direct gesture/keyboard still work in reduced motion, but no coasting
  // or delayed automatic reset.
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.mouse.move(box.x+box.width*.3,box.y+box.height*.5)
  await page.mouse.down()
  await page.mouse.move(box.x+box.width*.65,box.y+box.height*.5,{steps:3})
  const direct=await pixels()
  await page.mouse.up()
  await page.waitForTimeout(3500)
  expect(await pixels()).toBe(direct)
})
