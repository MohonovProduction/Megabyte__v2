import {expect, test} from '@playwright/test'

// Lossless synthetic red/green 16×16 JPEG 2000 codestream generated with OpenJPEG.
// All PDF byte offsets are calculated from the actual buffers.
const jpx = Buffer.from('/0//UQAvAAAAAAAQAAAAEAAAAAAAAAAAAAAAEAAAABAAAAAAAAAAAAADBwEBBwEBBwEB/1IADAAAAAEABAQEAAH/XAAQQEBISFBISFBISFBISFD/ZAAlAAFDcmVhdGVkIGJ5IE9wZW5KUEVHIHZlcnNpb24gMi41LjT/kAAKAAAAAABvAAH/k8+0CASfx9QECZ/PtAgIH8/ACAh5z8AIAZ+Ax9oKAAI4TnYAx9oKAAjwYnRbgMfaEgAX17Y+M1xEUD/H2g4AFyu0PcotyYDH2hIAIhoJoeBI/snzx9oSACFuB6HgSP7J84D/2Q==', 'base64')
function jpxPdf() {
  const commands = 'q 300 0 0 300 0 0 cm /Im0 Do Q\n'
  const objects = [
    Buffer.from('<< /Type /Catalog /Pages 2 0 R >>'),
    Buffer.from('<< /Type /Pages /Kids [3 0 R] /Count 1 >>'),
    Buffer.from('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 300] /Resources << /XObject << /Im0 5 0 R >> >> /Contents 4 0 R >>'),
    Buffer.from(`<< /Length ${commands.length} >>\nstream\n${commands}endstream`),
    Buffer.concat([Buffer.from(`<< /Type /XObject /Subtype /Image /Width 16 /Height 16 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /JPXDecode /Length ${jpx.length} >>\nstream\n`),jpx,Buffer.from('\nendstream')]),
  ]
  const parts=[Buffer.from('%PDF-1.4\n')], offsets=[0]
  let length=parts[0].length
  for (const [i, body] of objects.entries()) {
    offsets.push(length)
    const object=Buffer.concat([Buffer.from(`${i+1} 0 obj\n`),body,Buffer.from('\nendobj\n')])
    length+=object.length
    parts.push(object)
  }
  parts.push(Buffer.from(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`+offsets.slice(1).map(offset=>String(offset).padStart(10,'0')+' 00000 n \n').join('')+
    `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${length}\n%%EOF\n`))
  return Buffer.concat(parts)
}

test('PDF.js reads the local JPEG 2000 decoder and paints actual image pixels', async ({page}) => {
  const pdf='https://mbradio.ru/jpx-test.pdf'
  await page.route('https://mbradio.ru/api/papers/1',route=>route.fulfill({json:{id:1,title:'JPEG 2000',type:'newton',pdf},headers:{'Access-Control-Allow-Origin':'*'}}))
  await page.route(pdf,route=>route.fulfill({body:jpxPdf(),contentType:'application/pdf',headers:{'Access-Control-Allow-Origin':'*'}}))
  const decoder=page.waitForResponse(response=>response.url().endsWith('/pdfjs/wasm/openjpeg.wasm'))
  await page.goto('/paper-materials/newtone/1')
  const response=await decoder
  expect(response.status()).toBe(200)
  expect(response.headers()['content-type']).toContain('application/wasm')
  const sheet=page.locator('[data-pdf-page="1"]')
  await expect(sheet).toHaveAttribute('aria-busy','false',{timeout:15_000})
  const colors=await sheet.locator('canvas').evaluate((canvas:HTMLCanvasElement)=>{
    const ctx=canvas.getContext('2d')!
    return [0.25,0.75].map(x=>[...ctx.getImageData(Math.floor(canvas.width*x),Math.floor(canvas.height/2),1,1).data])
  })
  expect(colors[0][0]).toBeGreaterThan(200)
  expect(colors[0][1]).toBeLessThan(80)
  expect(colors[1][1]).toBeGreaterThan(200)
  expect(colors[1][0]).toBeLessThan(80)
})
