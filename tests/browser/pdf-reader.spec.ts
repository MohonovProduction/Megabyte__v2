import { expect, test, type Page } from '@playwright/test'

// Original six-page fixture: ASCII offsets are also exact byte offsets.
function fixturePdf(count = 6) {
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Kids [${Array.from({ length: count }, (_, i) => `${3 + i * 2} 0 R`).join(' ')}] /Count ${count} >>`,
  ]
  for (let i = 0; i < count; i++) {
    const page = 3 + i * 2
    const stream = `0.9 0.9 0.9 rg 0 0 300 420 re f\n0.${i + 1} 0.3 0.7 rg 24 ${30 + 40 * i} 252 54 re f\n`
    objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 420] /Contents ${page + 1} 0 R >>`,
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

async function openIssue(page: Page, type: 'newspaper' | 'newton') {
  await page.route('https://mbradio.ru/api/papers/1', route => route.fulfill({
    json: { id: 1, title: 'Проверочный выпуск', date: '2026-12-01', type, pdf: 'https://mbradio.ru/fixture-reader.pdf' },
    headers: { 'Access-Control-Allow-Origin': '*' },
  }))
  await page.route('https://mbradio.ru/fixture-reader.pdf', route => route.fulfill({
    body: fixturePdf(), contentType: 'application/pdf', headers: { 'Access-Control-Allow-Origin': '*' },
  }))
  await page.goto('/newspapers/1')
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
    await page.getByRole('button', { name: 'Одна страница' }).click()
    await expect(counter).toContainText('Страница 2 из 6')
    await page.getByRole('button', { name: 'Две страницы' }).click()
    await expect(counter).toContainText('2–3 из 6')
    await page.setViewportSize({ width: 390, height: 844 })
    await expect(page.locator('.pdf-reader__pages')).not.toHaveClass(/--spread/)
    await expect(counter).toContainText('Страница 2 из 6')
    await expect(page.getByText('На узком экране страницы показаны по одной.', { exact: false })).toBeVisible()
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)).toBe(true)
  })
}
