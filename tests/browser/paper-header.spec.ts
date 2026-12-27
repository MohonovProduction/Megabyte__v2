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
  for (const width of [390,768,1440]) {
    await page.setViewportSize({width,height:900})
    const titleBox = (await heading.boundingBox())!
    const buttonBox = (await download.boundingBox())!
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
