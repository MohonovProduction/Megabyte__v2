import {expect, test} from '@playwright/test'
import {makeDemoPdf} from '../../src/showcase/pdfFixture'

test('issue header uses the shared back button and responsive PDF download placement', async ({page}) => {
  const blob = makeDemoPdf()
  const pdf = Buffer.from(await (await fetch(blob)).arrayBuffer())
  URL.revokeObjectURL(blob)
  const issue = {id: 283, title: 'Научно-популярный журнал NewTone 58 — очень длинное название', date: '2026-06-15', type: 'newton', pdf: 'https://mbradio.ru/test-paper.pdf'}
  await page.route('https://mbradio.ru/api/**', route => route.fulfill({ json: new URL(route.request().url()).pathname.endsWith('/283') ? issue : {count:0,results:[],next:null}, headers: {'Access-Control-Allow-Origin': '*'} }))
  await page.route(issue.pdf, route => route.fulfill({body: pdf, contentType: 'application/pdf', headers: {'Access-Control-Allow-Origin':'*'}}))
  await page.goto('/paper-materials/newtone/283')
  const heading = page.getByRole('heading', {name: issue.title})
  const download = page.getByRole('button', {name: 'Скачать PDF'})
  const back = page.getByRole('link', {name: 'К архиву'})
  await expect(heading).toBeVisible()
  await expect(download).toBeVisible()
  await expect(page.locator('.reader-heading').getByRole('button', {name: 'Скачать PDF'})).toHaveCount(1)
  await expect(page.locator('.reader-heading time')).toHaveAttribute('datetime', issue.date)
  await expect(back).toHaveClass(/ds-button--secondary/)
  await expect(back.locator('.app-icon')).toHaveText('chevron_left')
  await expect(back).toHaveAttribute('href','/paper-materials/newtone')
  // The skeleton shares the toolbar class; wait for its replacement before measuring.
  await expect(page.getByRole('group', {name:'Режим просмотра'})).toBeVisible()
  await expect(page.locator('[data-pdf-toolbar-skeleton]')).toHaveCount(0)
  for (const width of [390,768,1440,1920]) {
    await page.setViewportSize({width,height:900})
    const titleBox = (await heading.boundingBox())!
    const buttonBox = (await download.boundingBox())!
    const backBox = (await back.boundingBox())!
    const rowBox = (await page.locator('.reader-heading').boundingBox())!
    const issueBox = (await page.locator('.issue').boundingBox())!
    const toolbarBox = (await page.locator('.pdf-reader__toolbar').boundingBox())!
    expect(Math.abs(backBox.x - issueBox.x)).toBeLessThan(2)
    expect(Math.abs(rowBox.x - issueBox.x)).toBeLessThan(2)
    expect(Math.abs(rowBox.width - issueBox.width)).toBeLessThan(2)
    expect(Math.abs(toolbarBox.x - issueBox.x)).toBeLessThan(2)
    expect(Math.abs(toolbarBox.width - issueBox.width)).toBeLessThan(2)
    if (width >= 1440) {
      expect(issueBox.width).toBe(960)
      expect(Math.abs(issueBox.x - (width - 960)/2)).toBeLessThan(2)
    }
    if (width >= 768) {
      expect(buttonBox.x).toBeGreaterThanOrEqual(titleBox.x + titleBox.width)
      expect(Math.abs(buttonBox.y-titleBox.y)).toBeLessThan(2)
    } else {
      expect(buttonBox.y).toBeGreaterThan(titleBox.y + titleBox.height)
    }
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)).toBe(true)
  }
  const downloadEvent = page.waitForEvent('download')
  await download.click()
  expect((await downloadEvent).suggestedFilename()).toMatch(/\.pdf$/)
  await back.click()
  await expect(page).toHaveURL(/\/paper-materials\/newtone$/)
})

for (const [type, routeName] of [['newspaper', 'newspaper'], ['newton', 'newtone']] as const) {
  test(`paper issue ${routeName}: API and async reader loading reserve the same header and toolbar grid`, async ({page}) => {
    const blob = makeDemoPdf()
    const pdf = Buffer.from(await (await fetch(blob)).arrayBuffer())
    URL.revokeObjectURL(blob)
    const issue = {id: 283, title: 'Выпуск 58', date: '2026-06-15', type, pdf: 'https://mbradio.ru/test-paper.pdf'}
    let releaseApi!: () => void, releaseChunk!: () => void
    const apiGate = new Promise<void>(resolve => { releaseApi = resolve })
    const chunkGate = new Promise<void>(resolve => { releaseChunk = resolve })
    await page.route('https://mbradio.ru/api/**', async route => {
      if (new URL(route.request().url()).pathname.endsWith('/283')) {
        await apiGate
        return route.fulfill({ json: issue, headers: {'Access-Control-Allow-Origin': '*'} })
      }
      return route.fulfill({ json: {count:0,results:[],next:null}, headers: {'Access-Control-Allow-Origin': '*'} })
    })
    await page.route('**/src/components/molecules/PdfReader.vue*', async route => {
      await chunkGate
      await route.continue()
    })
    await page.route(issue.pdf, route => route.fulfill({body: pdf, contentType: 'application/pdf', headers: {'Access-Control-Allow-Origin':'*'}}))
    const skeleton = page.locator('[data-pdf-toolbar-skeleton]')
    const readyHeading = page.getByRole('heading', {name: issue.title})
    const toolbar = page.locator('.pdf-reader__toolbar')
    const preview = page.locator('.pdf-sheet--preview')
    try {
      await page.goto(`/paper-materials/${routeName}/283`, {waitUntil:'domcontentloaded'})
      await expect(skeleton).toBeVisible()
      await page.evaluate(() => document.fonts.ready.then(() => undefined))
      const apiToolbarBox = (await skeleton.boundingBox())!
      const apiHeadingBox = (await page.locator('.reader-heading').boundingBox())!
      const apiPreviewBox = (await preview.boundingBox())!
      expect(apiToolbarBox.height).toBe(68)
      expect(Math.abs(apiPreviewBox.y - apiToolbarBox.y - apiToolbarBox.height - 12)).toBeLessThan(1)
      expect(await preview.evaluate(el => getComputedStyle(el).aspectRatio)).toBe(type === 'newton' ? '3 / 4' : '1 / 1.414')
      releaseApi()
      await expect(readyHeading).toBeVisible()
      await expect(skeleton).toHaveCount(1)
      const chunkToolbarBox = (await skeleton.boundingBox())!
      const chunkHeadingBox = (await page.locator('.reader-heading').boundingBox())!
      const chunkPreviewBox = (await preview.boundingBox())!
      for (const key of ['x','y','width','height'] as const) {
        expect(Math.abs(chunkToolbarBox[key] - apiToolbarBox[key]), key).toBeLessThan(2)
        expect(Math.abs(chunkHeadingBox[key] - apiHeadingBox[key]), key).toBeLessThan(2)
        expect(Math.abs(chunkPreviewBox[key] - apiPreviewBox[key]), key).toBeLessThan(2)
      }
      releaseChunk()
      await expect(page.locator('.pdf-sheet canvas').first()).toBeVisible()
      await expect(skeleton).toHaveCount(0)
      await expect(toolbar).toHaveCount(1)
      const readyToolbarBox = (await toolbar.boundingBox())!
      for (const key of ['x','y','width','height'] as const) {
        expect(Math.abs(readyToolbarBox[key] - apiToolbarBox[key]), key).toBeLessThan(2)
      }
    } finally {
      releaseApi()
      releaseChunk()
    }
  })
}

test('failed reader module leaves a useful error instead of a permanent toolbar skeleton', async ({page}) => {
  const blob = makeDemoPdf()
  const pdf = Buffer.from(await (await fetch(blob)).arrayBuffer())
  URL.revokeObjectURL(blob)
  const issue = {id: 283, title: 'Выпуск 58', date: '2026-06-15', type: 'newton', pdf: 'https://mbradio.ru/test-paper.pdf'}
  await page.route('https://mbradio.ru/api/**', route => route.fulfill({ json: new URL(route.request().url()).pathname.endsWith('/283') ? issue : {count:0,results:[],next:null}, headers: {'Access-Control-Allow-Origin': '*'} }))
  await page.route(issue.pdf, route => route.fulfill({body: pdf, contentType: 'application/pdf', headers: {'Access-Control-Allow-Origin':'*'}}))
  let fail = true
  await page.route('**/src/components/molecules/PdfReader.vue*', route => fail ? route.abort('failed') : route.continue())
  await page.goto('/paper-materials/newtone/283')
  await expect(page.getByRole('alert')).toHaveText('Не удалось загрузить просмотр выпуска.')
  await expect(page.locator('[data-pdf-toolbar-skeleton]')).toHaveCount(0)
  await expect(page.getByRole('link',{name:'Открыть PDF'})).toHaveAttribute('href', issue.pdf)
  await expect(page.locator('.paper-reader-page')).toHaveAttribute('aria-busy','false')
  fail = false
  await page.getByRole('button',{name:'Попробовать ещё раз'}).click()
  await expect(page.locator('.pdf-sheet canvas').first()).toBeVisible({timeout:10_000})
})

test('PDF metadata pending retains toolbar skeleton with the ready toolbar bounds', async ({page}) => {
  const blob=makeDemoPdf(6)
  const pdf=Buffer.from(await (await fetch(blob)).arrayBuffer())
  URL.revokeObjectURL(blob)
  const issue={id:291,title:'Выпуск 392',date:'2026-11-30',type:'newspaper',pdf:'https://mbradio.ru/delayed-metadata.pdf'}
  await page.route('https://mbradio.ru/api/**',route=>route.fulfill({json:new URL(route.request().url()).pathname.endsWith('/291')?issue:{count:0,results:[],next:null},headers:{'Access-Control-Allow-Origin':'*'}}))
  let release!:()=>void
  const gate=new Promise<void>(resolve=>{release=resolve})
  await page.route(issue.pdf,async route=>{await gate;return route.fulfill({body:pdf,contentType:'application/pdf',headers:{'Access-Control-Allow-Origin':'*'}})})
  try {
    await page.goto('/paper-materials/newspaper/291',{waitUntil:'domcontentloaded'})
    // Wait specifically for the async reader to have mounted and begun PDF loading.
    await expect(page.getByText('Загружаем страницы выпуска')).toBeAttached()
    const skeleton=page.locator('[data-pdf-toolbar-skeleton]')
    await expect(skeleton).toHaveCount(1)
    await expect(skeleton).toBeVisible()
    const before=(await skeleton.boundingBox())!
    expect(before.height).toBe(68)
    release()
    await expect(page.getByRole('group',{name:'Режим просмотра'})).toBeVisible()
    await expect(skeleton).toHaveCount(0)
    const after=(await page.locator('.pdf-reader__toolbar').boundingBox())!
    for(const key of ['x','y','width','height'] as const) expect(Math.abs(after[key]-before[key]),key).toBeLessThan(2)
  } finally {release()}
})
